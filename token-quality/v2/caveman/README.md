# ORBITAL

ORBITAL is a single-page, interactive 3D solar system. It loads Three.js 0.170.0 from the jsDelivr CDN
through an import map and renders the Sun, the eight planets, and Earth's Moon with procedural motion.
Every visual is generated at runtime: planet, ring, star, and glow textures are painted into canvases with
seeded value-noise fBm, so there are no images, fonts, or models to download.

## Run

```
python3 -m http.server 8080
```

Open `http://localhost:8080` in a modern desktop or mobile browser. An internet connection is needed on
first load, because Three.js is fetched from the CDN.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll | Zoom in and out |
| Click a body | Fly to it, open its information panel |
| Click empty space | Back to the overview |
| `1`–`9` | Focus a body (Sun through Neptune) |
| `R` | Reset view |
| `Space` | Play / pause |
| `H` | Toggle this help |
| `Esc` | Close help, otherwise back to the overview |

## Files

- `index.html` — import map, canvas mount, HUD markup, inline SVG favicon.
- `style.css` — all styling, including the bottom-sheet layout below 700 px.
- `main.js` — textures, scene, simulation loop, camera flights, and HUD wiring.
- `README.md` — this file.

## Notes

The scene uses artistic scale: planet radii and orbit radii are compressed and not to scale with each
other. Orbital periods are compressed too, so a full orbit takes seconds instead of years; the real values
are shown in the information panel. Planet data comes from the NASA fact sheets, October 2025.
