# ORBITAL

ORBITAL is a single-page, interactive 3D solar system explorer: a Sun, eight planets, the Moon and a
5000-star background, drawn in real time in the browser. Three.js `0.170.0` is loaded from the jsDelivr CDN
through an import map, and that is the only network request the page makes. Every visual is procedural —
planet surfaces, Saturn's rings, the Sun's glow, the star dots and the favicon are generated with canvas 2D
at startup, so there are no images, fonts or models to download.

## Run

    python3 -m http.server 8080

Then open `http://localhost:8080` in a modern desktop or mobile browser. The page needs internet access on
first load to fetch Three.js from the CDN; the browser caches it afterwards.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll | Zoom in and out |
| Click a planet | Fly to it and open its info panel |
| `1`–`9` | Focus a body, Sun through Neptune |
| `R` | Reset view |
| `Space` | Play / pause |
| `H` | Toggle the help overlay |
| `Esc` | Back to overview (closes the help overlay first) |

## Files

- `index.html` — import map, canvas mount, HUD markup, inline SVG favicon.
- `style.css` — all styling.
- `main.js` — scene setup, procedural textures, time and camera logic, HUD behaviour.
- `README.md` — this file.

## Notes

Body sizes and orbit radii are artistic and not to scale, with each other or with reality. Orbital periods
and rotations are compressed to seconds so the motion stays watchable; the info panel shows the real values.
Planet data comes from the NASA fact sheets, October 2025, with moon counts per 2025 confirmations.
