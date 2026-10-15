# ORBITAL

ORBITAL is a single-page, interactive 3D solar system explorer. It renders the Sun, the eight planets and Earth's Moon with Three.js `0.170.0`, loaded from the jsDelivr CDN through an import map. Every visual is procedural: planet surfaces, Saturn's rings, the star field and the Sun's glow are generated at startup from seeded value noise and canvas painting. There are no image, font or model files beyond the Three.js module.

## Run

Serve the folder over HTTP, since ES modules do not load from `file://`:

```
python3 -m http.server 8080
```

Then open `http://localhost:8080`. Internet access is required on the first load because Three.js is fetched from the CDN.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll | Zoom in and out |
| Click | Focus a body; click empty space to return to the overview |
| `1`–`9` | Focus a body (Sun through Neptune) |
| `R` | Reset the view |
| `Space` | Play / pause |
| `H` | Toggle the shortcuts overlay |
| `Esc` | Close the shortcuts overlay, or return to the overview |

## Files

- `index.html` — markup, import map and inline SVG favicon.
- `style.css` — all styling.
- `main.js` — scene, simulation loop, camera and HUD logic.
- `data.js` — body constants and the information-panel table.
- `textures.js` — seeded noise and procedural texture painters.
- `README.md` — this file.

## Notes

- Sizes and distances are artistic: planets are enlarged and orbits are compressed so everything fits on screen. The scene is not to scale.
- Orbital periods are compressed to seconds; real values are shown in the information panel.
- Physical data comes from NASA fact sheets, October 2025.
