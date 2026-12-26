"""Convert a-little-universe-birthday-surprise.webm into an MP4.

Requirements: FFmpeg installed and available on PATH.
Usage: python convert_to_mp4.py birthday-surprise.webm
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert a WEBM birthday video into an MP4.")
    parser.add_argument("input", nargs="?", default="a-little-universe-birthday-surprise.webm", help="Input WEBM file")
    parser.add_argument("-o", "--output", default=None, help="Output MP4 path")
    args = parser.parse_args()

    source = Path(args.input).expanduser().resolve()
    if not source.is_file():
        print(f"Input file not found: {source}", file=sys.stderr)
        return 1
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        print("FFmpeg was not found. Install FFmpeg and add its bin folder to PATH, then try again.", file=sys.stderr)
        return 2

    destination = Path(args.output).expanduser().resolve() if args.output else source.with_suffix(".mp4")
    command = [
        ffmpeg, "-y", "-i", str(source),
        "-c:v", "libx264", "-preset", "medium", "-crf", "19",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-c:a", "aac", "-b:a", "192k",
        str(destination),
    ]
    print(f"Converting:\n  {source}\n  -> {destination}")
    result = subprocess.run(command, check=False)
    if result.returncode != 0:
        print("FFmpeg conversion failed. Check that the input file plays correctly.", file=sys.stderr)
        return result.returncode
    print(f"Done: {destination}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
