"""Build regional proximity ZIPs without changing the original archives."""
import codecs
import csv
import hashlib
import io
import json
import pathlib
import tempfile
import unicodedata
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
REGIONS = [
    "Abruzzo", "Basilicata", "Calabria", "Campania", "Emilia-Romagna",
    "Friuli-Venezia Giulia", "Lazio", "Liguria", "Lombardia", "Marche",
    "Molise", "Piemonte", "Puglia", "Sardegna", "Sicilia", "Toscana",
    "Trentino-Alto Adige", "Umbria", "Valle d’Aosta", "Veneto",
]


def slug(value):
    value = unicodedata.normalize("NFD", value.upper())
    value = "".join(c for c in value if not unicodedata.combining(c))
    import re
    return re.sub(r"[^A-Z0-9]+", "-", value).strip("-").lower()


def encoding(archive, name):
    decoder = codecs.getincrementaldecoder("utf-8-sig")("strict")
    try:
        with archive.open(name) as stream:
            while chunk := stream.read(1024 * 1024):
                decoder.decode(chunk)
            decoder.decode(b"", final=True)
        return "utf-8-sig"
    except UnicodeDecodeError:
        return "cp1252"


def main():
    versions = json.loads((ROOT / "data/manifest.json").read_text())["datasets"]
    output = ROOT / "data/regional-v1"
    output.mkdir(exist_ok=True)
    manifest = {"formatVersion": 1, "datasets": {}}
    for key, folder in [
        ("proximity2025", "proximity-2025"),
        ("privateProximity2025", "private-proximity-2025"),
    ]:
        source = ROOT / "data" / folder / "Italia.zip"
        counts = {}
        destination = output / key
        destination.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory() as temp, zipfile.ZipFile(source) as archive:
            temp = pathlib.Path(temp)
            for entry in archive.infolist():
                if entry.is_dir() or not entry.filename.lower().endswith((".csv", ".txt")):
                    continue
                with archive.open(entry) as binary:
                    with io.TextIOWrapper(binary, encoding=encoding(archive, entry), newline="") as stream:
                        first = stream.readline()
                        delimiter = ";" if ";" in first else "," if "," in first else "\t"
                        stream.seek(0)
                        reader = csv.reader(stream, delimiter=delimiter)
                        headers = next(reader)
                        region_index = [h.strip().lower().lstrip("\ufeff") for h in headers].index("regione")
                        writers = {}
                        handles = []
                        try:
                            for row in reader:
                                if not row:
                                    continue
                                region = slug(row[region_index])
                                if region not in {slug(r) for r in REGIONS}:
                                    raise ValueError(f"Regione sconosciuta: {region}")
                                if region not in writers:
                                    folder_path = temp / region
                                    folder_path.mkdir(exist_ok=True)
                                    handle = (folder_path / pathlib.Path(entry.filename).name).open("w", encoding="utf-8", newline="")
                                    handles.append(handle)
                                    writer = csv.writer(handle, delimiter=delimiter)
                                    writer.writerow(headers)
                                    writers[region] = writer
                                writers[region].writerow(row)
                                counts[region] = counts.get(region, 0) + 1
                        finally:
                            for handle in handles:
                                handle.close()
            files = {}
            for region, count in sorted(counts.items()):
                target = destination / (region + ".zip")
                with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as out:
                    for part in sorted((temp / region).iterdir()):
                        out.write(part, part.name)
                files[region] = {"path": target.relative_to(ROOT).as_posix(), "rows": count}
        manifest["datasets"][key] = {
            "dataVersion": versions[key]["dataVersion"],
            "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "regions": files,
        }
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
