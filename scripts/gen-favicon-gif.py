#!/usr/bin/env python3
"""Generate the animated favicon — same stop-motion wiggle as .crayon-wiggle."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 32
BG = (250, 250, 250, 255)
INK = (10, 10, 10, 255)
PINK = (255, 45, 146, 255)

# crayonWiggle @ 0.6s steps(2) → 300ms per frame
FRAMES = [
    (-2.5, 0),
    (2.0, -1),
]


def draw_mark(size: int = 24) -> Image.Image:
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    cx, base_y = size / 2, size - 4
    gap = 4
    bars = [(3, 7, True), (3, 11, True), (3, 17, False)]
    total_w = sum(b[0] for b in bars) + gap * 2
    x = cx - total_w / 2
    for w, h, filled in bars:
        y0, y1 = base_y - h, base_y
        if filled:
            draw.rectangle([x, y0, x + w, y1], fill=INK)
        else:
            draw.rectangle([x, y0, x + w, y1], outline=INK, width=1)
        x += w + gap
    draw.line([cx - 10, base_y + 1, cx + 10, base_y - 13], fill=PINK, width=2)
    return layer


def frame(angle: float, dy: float) -> Image.Image:
    mark = draw_mark(24)
    mark = mark.rotate(angle, resample=Image.Resampling.BICUBIC, expand=False)
    canvas = Image.new("RGBA", (SIZE, SIZE), BG)
    ox = (SIZE - mark.width) // 2
    oy = (SIZE - mark.height) // 2 + int(dy)
    canvas.alpha_composite(mark, (ox, oy))
    return canvas.convert("P", palette=Image.ADAPTIVE, colors=16)


def main() -> None:
    out = Path(__file__).resolve().parents[1] / "public" / "favicon.gif"
    out.parent.mkdir(parents=True, exist_ok=True)
    frames = [frame(a, dy) for a, dy in FRAMES]
    frames[0].save(
        out,
        save_all=True,
        append_images=frames[1:],
        duration=300,
        loop=0,
        disposal=2,
    )
    print(f"wrote {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
