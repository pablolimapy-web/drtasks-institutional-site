#!/usr/bin/env python3
"""Verify the delivered episode MP3s, or explicitly regenerate from the SITE12 audio.
Regeneration requires ffmpeg and ffprobe; normal verification/build does not.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/v82-1222/vid/podcast-temporada-1.mp3"
OUT = ROOT / "public/site18/podcast"
MANIFEST = ROOT / "src/lib/site18/clips.json"
EPISODES = json.loads((ROOT / "src/lib/site12/editorial.json").read_text())["episodes"]
ASSET = json.loads((ROOT / "scripts/site12-assets.json").read_text())["assets"]["vid/podcast-temporada-1.mp3"]


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def expected():
    if SOURCE.stat().st_size != ASSET["bytes"] or digest(SOURCE) != ASSET["sha256"]:
        raise SystemExit("Áudio original SITE12 inválido; restaure pelo importador SITE12.")
    return {e["slug"]: e for e in EPISODES}


def verify():
    eps = expected()
    manifest = json.loads(MANIFEST.read_text())
    if set(manifest) != set(eps):
        raise SystemExit("Catálogo de áudio incompleto.")
    for slug, e in eps.items():
        clip = OUT / (slug + ".mp3")
        meta = manifest[slug]
        if meta["bytes"] != clip.stat().st_size or meta["sha256"] != digest(clip):
            raise SystemExit("Arquivo inválido: " + str(clip))
        duration = e["endSeconds"] - e["startSeconds"]
        if abs(meta["durationSeconds"] - duration) > .12:
            raise SystemExit("Duração incompatível: " + slug)
    print("SITE18: os 10 arquivos e o áudio original foram verificados.")


def generate():
    eps = expected()
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise SystemExit("Para regenerar os clipes, instale ffmpeg e ffprobe.")
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    with tempfile.TemporaryDirectory(dir=OUT) as temp:
        for slug, e in eps.items():
            clip = Path(temp) / (slug + ".mp3")
            duration = e["endSeconds"] - e["startSeconds"]
            # Preserve the supplied MP3 frames; each segment is physically independent.
            subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y",
                            "-ss", str(e["startSeconds"]), "-i", str(SOURCE),
                            "-t", f"{duration:.3f}", "-map", "0:a:0",
                            "-c:a", "copy", "-map_metadata", "-1",
                            "-id3v2_version", "0", "-fflags", "+bitexact", str(clip)], check=True)
            actual = float(subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration",
                 "-of", "default=nw=1:nk=1", str(clip)], text=True).strip())
            if abs(actual - duration) > .12:
                raise SystemExit("Corte fora da tolerância: " + slug)
            manifest[slug] = {"durationSeconds": actual, "bytes": clip.stat().st_size, "sha256": digest(clip)}
        for slug in eps:
            (Path(temp) / (slug + ".mp3")).replace(OUT / (slug + ".mp3"))
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    verify()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--regenerate", action="store_true", help="Regenera e substitui todos os arquivos e hashes.")
    args = parser.parse_args()
    generate() if args.regenerate else verify()
