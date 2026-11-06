"""Build Tracker's bundled in-app RepDB catalog. Never runs inside the app.

Requires Python 3 and Pillow. Uses a pinned source and explicit per-ID tracking
mode mapping; it does not infer tracking behavior from exercise names at runtime.
"""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import time
import urllib.request

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "src/features/exercises/catalog"
ASSETS = ROOT / "assets/exercises"
REVISION = "3a4741335f8de5bcd88290bef62ccac10339445e"
BASE = f"https://huggingface.co/datasets/RepDB/exercise-dataset/resolve/{REVISION}/"
MODES = {"weight_reps", "bodyweight_reps", "weighted_bodyweight", "assisted_bodyweight", "duration", "weight_duration", "distance_duration", "weight_distance"}


def read_remote(path):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(BASE + path, timeout=60) as response:
                return response.read()
        except Exception:
            if attempt == 3:
                raise
            time.sleep(attempt + 1)


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def image_asset(item):
    key, path = item
    destination = ASSETS / f"{key}.webp"
    if not destination.exists():
        destination.write_bytes(read_remote(path))
    # Re-encoding is licensed; don't use the artwork as input to a generative model.
    with Image.open(destination) as image:
        if getattr(image, "n_frames", 1) != 1:
            raise ValueError(f"Animated asset not allowed: {key}")
        image.thumbnail((104, 104))
        image.convert("RGB").save(ASSETS / "thumbs" / f"{key}.webp", "WEBP", quality=80)
    return key, hashlib.sha256(destination.read_bytes()).hexdigest()


def main():
    CATALOG.mkdir(parents=True, exist_ok=True)
    (ASSETS / "thumbs").mkdir(parents=True, exist_ok=True)
    raw = read_remote("exercises.json")
    source = json.loads(raw)
    modes = json.loads((CATALOG / "tracking-modes.json").read_text(encoding="utf-8"))
    exercises, images, excluded = [], [], []
    for entry in source["exercises"]:
        primary = entry.get("primary_muscles", [])
        if not primary:
            excluded.append({"id": entry["id"], "reason": "No source primary muscle"})
            continue
        key = entry["id"]
        if modes.get(key) not in MODES:
            raise ValueError(f"Missing/invalid explicit tracking mode: {key}")
        flat = entry.get("images", {}).get("flat", {})
        image = flat.get("main") or flat.get("peak") or flat.get("start")
        if not image or not entry.get("instructions_en"):
            raise ValueError(f"Incomplete record: {key}")
        secondary = list(dict.fromkeys(primary[1:] + entry.get("secondary_muscles", [])))
        secondary = [muscle for muscle in secondary if muscle != primary[0]]
        exercises.append({
            "id": "repdb:" + key, "name": entry["name_en"],
            "equipment": entry.get("equipment") or "bodyweight", "mode": modes[key],
            "primaryMuscle": primary[0], "secondaryMuscles": secondary,
            "instructions": entry["instructions_en"], "assetKey": key,
            "isUnilateral": bool(entry.get("is_unilateral")),
        })
        images.append((key, image))
    if len(exercises) < 400 or len(modes) != len(exercises):
        raise ValueError("Catalog/mode-map completeness failed")
    write_json(CATALOG / "exercises.json", exercises)
    print(f"Validated {len(exercises)} exercises; acquiring static images", flush=True)
    hashes = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        for index, (key, checksum) in enumerate(pool.map(image_asset, images), 1):
            hashes[key] = checksum
            if index % 100 == 0:
                print(f"Images: {index}/{len(images)}", flush=True)
    imports = "// Generated static Metro asset references; no remote URLs at runtime.\n"
    for name, prefix in [("exerciseAssets", ""), ("exerciseThumbnails", "thumbs/")]:
        imports += f"export const {name}: Record<string, number> = {{\n"
        imports += "\n".join(f"  '{key}': require('../../../../assets/exercises/{prefix}{key}.webp')," for key, _ in images)
        imports += "\n};\n\n"
    (CATALOG / "assets.ts").write_text(imports, encoding="utf-8")
    manifest = {
        "source": "RepDB/exercise-dataset", "revision": REVISION,
        "catalogVersion": 1, "sourceCount": source["count"], "includedCount": len(exercises),
        "sourceSha256": hashlib.sha256(raw).hexdigest(), "excluded": excluded,
        "normalization": "First source primary retained; remaining primaries appended before secondary list; duplicates removed.",
        "images": dict(sorted(hashes.items())),
    }
    write_json(CATALOG / "manifest.json", manifest)
    for filename in ["LICENSE.md", "ATTRIBUTION.md"]:
        (ASSETS / filename).write_bytes(read_remote(filename))
    print(f"Complete: {len(exercises)} local definitions, illustrations, and thumbnails.", flush=True)


if __name__ == "__main__":
    main()
