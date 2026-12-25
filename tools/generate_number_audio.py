"""Regenerate Hebrew number clips using Alefbet Kingdom's voice and pace.

Install edge-tts with pip, then run python tools/generate_number_audio.py.
Pass --force to replace existing clips.
"""

import argparse
import asyncio
import json
from pathlib import Path

import edge_tts


ROOT = Path(__file__).resolve().parents[1]


async def generate(force):
    source = (ROOT / "translations.js").read_text(encoding="utf-8")
    data = json.loads(source.removeprefix("const translations = ").strip().removesuffix(";"))
    words = data["he"]["words"]
    if len(words) != 11 or not all(words):
        raise ValueError("Expected the eleven Hebrew number names from 0 to 10")
    # Hila adds a syllable to the pointed spelling of two. Keep the display
    # pointed, but use the ordinary unpointed spelling for the recording.
    words[2] = "שתיים"
    folder = ROOT / "sounds"
    folder.mkdir(exist_ok=True)
    for number, word in enumerate(words):
        target = folder / f"he-{number}.mp3"
        if not force and target.exists() and target.stat().st_size >= 1024:
            continue
        temp = target.with_suffix(".part")
        try:
            speech = edge_tts.Communicate(word, "he-IL-HilaNeural", rate="-15%")
            await speech.save(str(temp))
            if temp.stat().st_size < 1024:
                raise RuntimeError(f"Incomplete recording for {number}")
            temp.replace(target)
            print(target.name, target.stat().st_size, flush=True)
        finally:
            temp.unlink(missing_ok=True)
        await asyncio.sleep(0.3)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true")
    asyncio.run(generate(parser.parse_args().force))
