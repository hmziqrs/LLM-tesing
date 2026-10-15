# ORBITAL

Interactive 3D solar system explorer that runs in any modern desktop or mobile browser. It renders the Sun, the
eight planets and the Moon with Three.js `0.170.0`, loaded from a pinned CDN import map. Everything visible is
generated procedurally at startup: body textures, Saturn's rings, the star field and the Sun's glow are built on
canvases or in shaders. There are no external images, fonts or models.

## Run

    python3 -m http.server 8080

Then open http://localhost:8080/ in a browser. An internet connection is needed on the first load, because
Three.js comes from the CDN; after that only the local files are used.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll | Zoom |
| Click a planet | Fly to it and open its info panel |
| `1`–`9` | Focus a body (Sun → Neptune) |
| `R` | Reset view |
| `Space` | Play / pause |
| `H` | Toggle help overlay |
| `Esc` | Back to overview |

## Files

- `index.html` — import map, canvas mount, HUD markup, inline SVG favicon.
- `style.css` — all styling.
- `main.js` — scene, procedural textures, interaction and HUD logic.
- `README.md` — this file.

## Notes

Scale is artistic, not physical: planet radii and orbit radii are compressed so the system fits in one view, and
orbital periods are shortened to seconds. Real values are shown in the info panel. Data source: NASA fact sheets,
October 2025; moon counts per 2025 confirmations.
