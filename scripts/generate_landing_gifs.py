from __future__ import annotations

import subprocess
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
CAPTURE_DIR = Path("/tmp/applynote-gif-capture")
CHROME = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
BASE_URL = "http://127.0.0.1:3001"
WINDOW_SIZE = (1440, 960)
OUTPUT_SIZE = (1120, 720)

# Crop the centered 1280px capture frame into the landing asset aspect ratio.
CROP_BOX = (80, 80, 1360, 903)

SEQUENCES: dict[str, list[tuple[str, int]]] = {
    "hero-demo.gif": [
        ("/landing-capture/applications", 1200),
        ("/landing-capture/dashboard", 1200),
        ("/landing-capture/calendar", 1200),
        ("/landing-capture/materials-viewer", 1400),
    ],
    "flow-01-url-input.gif": [
        ("/landing-capture/create-url", 1400),
        ("/landing-capture/create-preview", 1400),
        ("/landing-capture/create-direct", 1600),
    ],
    "flow-02-dashboard.gif": [
        ("/landing-capture/dashboard", 1400),
        ("/landing-capture/calendar", 1400),
        ("/landing-capture/dashboard", 1200),
    ],
    "flow-03-materials.gif": [
        ("/landing-capture/materials", 1400),
        ("/landing-capture/materials-viewer", 1800),
        ("/landing-capture/materials", 1200),
    ],
}


def capture(route: str, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        str(CHROME),
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        f"--window-size={WINDOW_SIZE[0]},{WINDOW_SIZE[1]}",
        "--virtual-time-budget=5000",
        f"--screenshot={output_path}",
        f"{BASE_URL}{route}",
    ]
    subprocess.run(cmd, check=True)


def prepare_frame(image_path: Path) -> Image.Image:
    image = Image.open(image_path).convert("P", palette=Image.Palette.ADAPTIVE)
    cropped = image.crop(CROP_BOX)
    return cropped.resize(OUTPUT_SIZE, Image.Resampling.LANCZOS)


def build_gif(name: str, steps: list[tuple[str, int]]) -> None:
    frames: list[Image.Image] = []
    durations: list[int] = []

    for index, (route, duration) in enumerate(steps):
        png_path = CAPTURE_DIR / f"{name}-{index}.png"
        capture(route, png_path)
        frames.append(prepare_frame(png_path))
        durations.append(duration)

    output_path = ROOT / "public" / "landing" / name
    frames[0].save(
        output_path,
        save_all=True,
        append_images=frames[1:],
        duration=durations,
        loop=0,
        optimize=True,
        disposal=2,
    )


def main() -> None:
    CAPTURE_DIR.mkdir(parents=True, exist_ok=True)
    for name, steps in SEQUENCES.items():
        build_gif(name, steps)
        print(f"updated {name}")


if __name__ == "__main__":
    main()
