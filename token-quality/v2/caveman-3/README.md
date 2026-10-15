# ORBITAL

ORBITAL is a single-page interactive 3D solar system explorer. It loads Three.js 0.170.0 from jsDelivr through an
import map and renders the Sun, the eight planets, Saturn's rings, the Moon, and a 5000-star background. Every
texture is generated procedurally in the browser with seeded value noise; no images, fonts, or models are fetched.

## Run

```
python3 -m http.server 8080
```

Open `http://localhost:8080` in a modern browser. Internet access is needed on first load, because Three.js comes
from the CDN.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll | Zoom in and out |
| Click a body | Fly to it and open its info panel |
| `1`–`9` | Focus a body, Sun through Neptune |
| `R` | Reset view |
| `Space` | Play / pause |
| `H` | Toggle this help |
| `Esc` | Back to overview |

## Files

- `index.html` — import map, canvas mount, HUD markup, inline SVG favicon.
- `style.css` — all styling.
- `main.js` — textures, scene, simulation, camera, controls, HUD logic.
- `README.md` — this file.

## Notes

Sizes and orbits are artistic, not to scale: the Sun is small enough to sit beside the planets, and Neptune orbits
108 scene units from the Sun. Orbital periods are compressed, so a full Neptune orbit takes about 105 seconds.
Real values are shown in the info panel. Planet data comes from NASA fact sheets, October 2025.
