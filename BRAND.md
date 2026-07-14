# offline ✶ brand style

The one law: **quiet paper chrome, loud poster ink.** The app is a warm sheet
of paper; the posters are the only thing allowed to shout. That contrast IS the
brand — if a screen feels flat, make the poster/artwork louder, never the chrome.

Tokens live in `src/app/globals.css` (`@theme`). Poster-only inks live in
`src/lib/design-spec.ts` (`FRESH_INKS`, `PALETTES`). This file is the taste;
those files are the values.

## color

**Chrome (every screen, non-negotiable):**

| token | hex | job |
|---|---|---|
| `paper` | `#faf8f2` | every background — warm, never pure white |
| `ink` / `night` | `#211d17` | text, 2px borders, hard shadows |
| `smoke` | `#7a756c` | secondary text, mono micro-labels |
| `butter` | `#f6e39c` | THE brand accent surface — highlights, active chips |
| `powder` | `#ddebf8` | cool secondary surface — soft stats, maybes |
| `flash` | `#4a8bc2` | the one loud chrome ink — links, hovers, counters |
| `hairline` | `#e8e4da` | faint rules only |

**Posters only:** any pair from `FRESH_INKS` (hot pink, tangerine, acid green,
cobalt, grape…). These NEVER leak into chrome — no hot-pink buttons, no grape
nav. A guest's `personalInk(name)` color is the one sanctioned crossover
(names in chat, crowd chips).

## type

| role | token | rules |
|---|---|---|
| display | `--font-display` (Bricolage Grotesque) | extrabold, **always lowercase**, tracking-tight |
| body | `--font-sans` (Inter) | plain, readable, no tricks |
| labels/meta | `--font-mono` (JetBrains Mono) | tiny (9–12px), tracked wide: `tracking-[0.2em]`–`[0.3em]` |
| asides | `--font-quote` (Playfair italic) | the host's voice, fine print, empty states |
| handwriting | `--font-hand` / `--font-polaroid` | polaroid captions only |

Poster title fonts (Dela, Bungee Shade, Shrikhand…) are poster-only, like the inks.

## shape & surface

- Borders: `border-2 border-ink`. Emphasis = `border-4`, host-only trays =
  `border-dashed border-ink/40`. Never 1px gray borders.
- Shadows: hard offset ink, no blur — `shadow-[5px_5px_0_var(--color-ink)]`.
  Modals may swap the ink for butter.
- Corners: square. Rounding is reserved for stamps, polaroid pips, and scallops.
- Depth comes from paper: grain, washes of butter/powder, slight rotations
  (`-0.02rad`-ish), crayon strokes — never gradients-on-buttons or glass blur.

## voice & ornament

- All copy lowercase, dry, a little funny: "nobody yet. be first."
- `✶` is the only ornament. One per label. No emoji in chrome (posters/chat can).
- Numbers are tabular (`tnum`) and zero-padded where they're a motif (`№ 007`).
- Buttons state actions in the product's voice: "rip poster ↓", "keep it",
  "call it off" — never "Submit", "Cancel", "Download".

## motion

- Springs only: `{ type: "spring", stiffness: 300, damping: 20 }`.
- One signature animated moment per screen (ticket stamp, poster shuffle,
  reveal develop). Everything else is instant.
- Every animation respects `prefers-reduced-motion`.

## self-check before shipping a screen

1. Is the background paper and the text ink? (not white/black)
2. Is every accent butter, powder, or flash — with fresh inks only on posters?
3. Is display type lowercase, labels mono-tracked-wide?
4. Are borders 2px ink with hard shadows, corners square?
5. Is there exactly one ✶-style flourish and one animated moment?
