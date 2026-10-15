# ORBITAL

ORBITAL is a single-page interactive 3D solar system explorer for modern desktop and mobile browsers. It
renders the Sun, the eight planets, the Moon, and Saturn's rings with Three.js 0.170.0, loaded from a pinned
CDN URL. Every visual is procedural: planet surfaces, rings, the star field, and the Sun's glow are generated
in code at startup from seeded value noise. No images, fonts, or models are fetched.

## Run

    python3 -m http.server 8080

Then open http://localhost:8080. The first load needs internet access, because Three.js is fetched from
cdn.jsdelivr.net.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera around the current target |
| Scroll | Zoom in and out |
| Click a planet | Fly to the body and open its info panel |
| `1`–`9` | Focus a body, Sun through Neptune |
| `R` | Reset view |
| `Space` | Play / pause |
| `H` | Toggle the shortcuts help |
| `Esc` | Back to overview |

## Files

- `index.html` — import map, canvas mount, HUD markup, inline SVG favicon.
- `style.css` — all styling.
- `main.js` — scene setup, controls, HUD wiring, animation loop.
- `data.js` — body constants and the info panel table.
- `textures.js` — seeded value noise and canvas texture generation.
- `README.md` — this file.

## Notes

The scene uses artistic scale, not real scale: radii and orbits are compressed so the whole system fits in
one view. Orbital periods are compressed to seconds; the real values are in the info panel. Data source:
NASA fact sheets, October 2025.
