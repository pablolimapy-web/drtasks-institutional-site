#!/usr/bin/env python3
"""Import the exact v82 media from the original ZIP into public/v82 (no HTML/scripts)."""
import hashlib
import json
from pathlib import Path
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = json.loads((ROOT / 'scripts/site-v82-assets.json').read_text())
if len(sys.argv) != 2:
    sys.exit('Uso: python3 scripts/import-site-v82.py "/caminho/Dr Tasks Site v82.zip"')
with ZipFile(sys.argv[1]) as source:
    # Verify every expected byte before changing files. No extractall/path traversal.
    for name, digest in MANIFEST.items():
        if hashlib.sha256(source.read(name)).hexdigest() != digest:
            sys.exit(f'Arquivo divergente no ZIP: {name}. Nenhuma mídia importada.')
    destination = ROOT / 'public/v82'
    if not destination.resolve().is_relative_to(ROOT / 'public'):
        sys.exit('Destino public/v82 fora do projeto.')
    for name in MANIFEST:
        target = destination / name
        if not target.resolve().is_relative_to(destination.resolve()):
            sys.exit(f'Destino inválido: {name}')
        if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest() != MANIFEST[name]:
            sys.exit(f'Mídia local divergente: {target}. Nenhuma mídia importada.')
    for name in MANIFEST:
        target = ROOT / 'public/v82' / name
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            target.write_bytes(source.read(name))
print(f'v82: {len(MANIFEST)} mídias e fontes verificadas em public/v82.')
