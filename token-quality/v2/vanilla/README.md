# ORBITAL

ORBITAL is a single-page interactive 3D solar system explorer. It draws the Sun, the eight planets and the Moon
with Three.js `0.170.0`, pinned and loaded from the jsDelivr CDN through an import map. Every texture, the star
field and the Sun's glow are generated procedurally in the browser at startup; there are no images, fonts or
models to download, no build step and no other runtime dependency.

## Run

```
python3 -m http.server 8080
```

Open http://localhost:8080 in a browser. Internet access is needed on the first load so the browser can fetch
Three.js from the CDN.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll | Zoom |
| Click a planet | Focus it and open the info panel |
| `1`–`9` | Focus a body, Sun to Neptune |
| `R` | Reset view |
| `Space` | Play / pause |
| `H` | Toggle the shortcuts overlay |
| `Esc` | Back to overview |

## Files

- `index.html` — page shell, import map, HUD markup and inline SVG favicon.
- `style.css` — all styling.
- `main.js` — scene, bodies, camera behaviour, HUD wiring.
- `textures.js` — procedural texture generation.
- `README.md` — this file.

## Notes

- Sizes and distances are artistic, not to scale: orbits and body radii are compressed so the whole system fits
  in one view.
- Orbital periods are compressed into seconds; the real values are shown in the info panel.
- Planet data: NASA fact sheets, October 2025.
