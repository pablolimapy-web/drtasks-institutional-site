#!/usr/bin/env python3
"""Install only verified media from the 22/12/2026 reference, without importing HTML or JS."""
import argparse
import base64
import binascii
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path, PurePosixPath
import re
import sys
import tempfile
from zipfile import ZipFile, BadZipFile

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "scripts/site12-assets.json"
PREFIXES = ("v82/", "v82-1222/")
IMAGE_PREFIX = "data:image/webp;base64,"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def file_digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def target_path(public, value):
    path = PurePosixPath(value)
    if not value.startswith(PREFIXES) or path.is_absolute() or ".." in path.parts or "\\" in value:
        raise ValueError(f"Destino não permitido: {value}")
    target = public.joinpath(*path.parts)
    if not target.resolve().is_relative_to(public.resolve()):
        raise ValueError(f"Destino fora de public: {value}")
    # Never follow symlinks, even if they point inside public.
    for parent in (target, *target.parents):
        if parent == public:
            break
        if parent.is_symlink():
            raise ValueError(f"Destino simbólico não permitido: {value}")
    return target


def check_existing(path, entry):
    return (path.is_file() and path.stat().st_size == entry["bytes"]
            and file_digest(path) == entry["sha256"])


class PodcastImage(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.uri = None

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "img" and values.get("id") == "scene-original":
            self.uri = values.get("src")

    handle_startendtag = handle_starttag


def embedded_maps(archive):
    # Parse inert strings, never execute the reference's JavaScript or mount its iframe.
    central = archive.read("materiais-gratuitos.html").decode("utf-8")
    match = re.search(r"const CAPAS\s*=\s*(\{.*?\});", central, re.S)
    if not match:
        raise ValueError("Mapa de capas da Central não encontrado")
    covers = json.loads(match.group(1))
    podcast = archive.read("podcast.html").decode("utf-8")
    parser = PodcastImage()
    parser.feed(podcast)
    match = re.search(r"const assets\s*=\s*\{(.*?)\};", podcast, re.S)
    if not match or not parser.uri:
        raise ValueError("Mapa de capas do podcast não encontrado")
    art = {"rdo": parser.uri}
    art.update(dict(re.findall(r'(\w+):"(data:image/webp;base64,[A-Za-z0-9+/=]+)"', match.group(1))))
    return {"central-cover": covers, "podcast-cover": art}


def asset_bytes(archive, source, embedded):
    kind = source["kind"]
    if kind == "zip":
        return archive.read(source["member"])
    if kind not in embedded:
        raise ValueError(f"Origem não permitida: {kind}")
    uri = embedded[kind][source["key"]]
    if not uri.startswith(IMAGE_PREFIX):
        raise ValueError(f"Formato de capa não permitido: {source['key']}")
    return base64.b64decode(uri[len(IMAGE_PREFIX):], validate=True)


def install(zip_path, *, check=False, dry_run=False):
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    public = ROOT / "public"
    if public.is_symlink():
        raise ValueError("public não pode ser link simbólico")
    entries = manifest["assets"]
    missing = []
    for key, entry in entries.items():
        target = target_path(public, entry["target"])
        if target.exists():
            if not check_existing(target, entry):
                raise ValueError(f"Mídia local divergente: {entry['target']}. Nenhum arquivo sobrescrito.")
        elif entry["target"].startswith("v82/"):
            raise ValueError(f"Mídia da base ausente: {entry['target']}. Restaure SITE01 antes de importar.")
        else:
            missing.append((key, entry, target))
    if check:
        if missing:
            raise ValueError(f"{len(missing)} mídias SITE12 ainda não importadas. Execute com o ZIP original.")
        print(f"SITE12: {len(entries)} mídias confirmadas (incluindo reutilizadas).")
        return
    if not zip_path or not zip_path.is_file():
        raise ValueError("Informe o caminho do ZIP original de 22/12/2026.")
    if file_digest(zip_path) != manifest["archive"]["sha256"]:
        raise ValueError("ZIP diferente da referência de 22/12/2026. Nenhum arquivo importado.")
    with ZipFile(zip_path) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)):
            raise ValueError("ZIP contém entradas duplicadas")
        embedded = embedded_maps(archive)
        with tempfile.TemporaryDirectory(prefix=".site12-stage-", dir=public) as tmp:
            staged = {}
            for key, entry, target in missing:
                data = asset_bytes(archive, entry["source"], embedded)
                if len(data) != entry["bytes"] or digest(data) != entry["sha256"]:
                    raise ValueError(f"Mídia de origem divergente: {key}")
                if target not in staged:
                    stage = Path(tmp) / str(len(staged))
                    stage.write_bytes(data)
                    staged[target] = stage
            if dry_run:
                print(f"SITE12: ZIP e {len(staged)} mídias novas/revisadas validados; nenhuma mídia instalada.")
                return
            installed = []
            try:
                for target, stage in staged.items():
                    target_path(public, str(target.relative_to(public)))
                    target.parent.mkdir(parents=True, exist_ok=True)
                    # Atomic no-overwrite; source and destination are on the same filesystem.
                    os.link(stage, target)
                    installed.append(target)
            except (OSError, ValueError):
                for target in installed:
                    if target.is_file() and os.path.samefile(target, staged[target]):
                        target.unlink()
                raise
            print(f"SITE12: {len(installed)} mídias instaladas, {len(entries)-len(missing)} já verificadas. Nenhuma mídia antiga sobrescrita.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", nargs="?", type=Path, help="ZIP original da referência")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="verificar mídias já instaladas")
    mode.add_argument("--dry-run", action="store_true", help="validar sem instalar")
    args = parser.parse_args()
    if args.check and args.zip:
        parser.error("--check não recebe o ZIP")
    try:
        install(args.zip, check=args.check, dry_run=args.dry_run)
    except (OSError, ValueError, KeyError, BadZipFile, binascii.Error) as error:
        print(f"SITE12: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
