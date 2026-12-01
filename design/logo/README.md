# Tracker logo kit

![Kit overview](kit-overview.png)

## The idea
A lowercase **t** whose tail turns into a rising trend line and ends on a data point. The stem drops (weight and waist going down). The tail climbs (strength going up). The dot is today's entry.

The wordmark `tracker` uses the same monoline round stroke, so the symbol and the wordmark read as one system.

## Files (`final/`)
| File | Use |
|---|---|
| `tracker-symbol.svg` | Black master symbol, 256 × 256 |
| `tracker-symbol-small.svg` | Heavier cut for 16–32 px (favicon, tab icons) |
| `tracker-symbol-on-dark.svg` / `-on-light.svg` | Colour symbol |
| `tracker-symbol-amber.svg` | One-colour amber |
| `tracker-horizontal*.svg` | Symbol + wordmark side by side (default lockup) |
| `tracker-stacked*.svg` | Symbol above wordmark (square spaces, splash, about screen) |
| `tracker-wordmark.svg` | Wordmark only |
| `favicon.ico`, `favicon.svg`, `icon-*.png`, `site.webmanifest`, `head-snippet.html` | Web icon set |
| `export/expo/*.png` | Drop-in replacements for `assets/images/` (same names and sizes) |

All SVGs are filled outlines: no strokes, no live text, no fonts needed.
To change the geometry, edit `build_logo.py` and run `python build_logo.py`.

## Colour
| Name | Hex | Role |
|---|---|---|
| Ink | `#0D1113` | Dark background; logo and text on light |
| Paper | `#F2F5F4` | Logo and text on dark |
| Amber | `#FFB547` | Brand accent: the logo dot (on dark), buttons and actions, personal records and highlights, second chart line |
| Deep amber | `#D97706` | The logo dot on light backgrounds (`#FFB547` is too pale on white) |
| Mint | `#5EEAD4` | Chart data: the main line (e.g. weight). Not in the logo |
| Signal green | `#34D399` | Goal hit / progress state only. Not in the logo |

The logo uses two colours at most: the letter in Ink or Paper, and the dot in Amber or Deep amber. A one-colour version (all black, all white, or all amber) is always allowed.

Buttons: amber fill with Ink text, in both themes (about 11:1 contrast). Never put amber text on white.

Note: amber marks both actions and personal records. To keep records special, show them with an icon or badge as well as the colour.

## Rules
- **Clear space:**keep empty space around the logo at least as wide as the dot.
- **Minimum size:** symbol 16 px. Use `tracker-symbol-small.svg` at 32 px and below. Horizontal lockup at least 96 px wide.
- **Backgrounds:** Ink, white, or Paper. On photos, use the one-colour white or black version.

**Don't:**
- Recolour the letter amber, or put the `#FFB547` dot on white.
- Stretch, rotate, outline, add shadows, or add gradients.
- Move the dot or change its gap.
- Retype `tracker` in a font. Use the wordmark file.

## Notes
- No trademark search has been done. Run one before any public launch.
- The iOS icon still uses `assets/expo.icon` (Icon Composer format, Expo symbol). Replace its layer SVG with `final/tracker-symbol-on-dark.svg` and set the fill to Ink, or point `ios.icon` in `app.json` at `./assets/images/icon.png`.
