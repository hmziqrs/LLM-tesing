# ORBITAL

ORBITAL is a single-page interactive 3D solar system explorer. It runs in any modern desktop or mobile
browser with no build step: static HTML, CSS and ES modules served as files. Three.js 0.170.0 is loaded
from the jsDelivr CDN through an import map and is the only network dependency. Every visual — planet
surfaces, Saturn's rings, the Sun's glow, the star field — is generated procedurally in code at startup.

## Run

    python3 -m http.server 8080

Then open `http://localhost:8080` in a browser. Internet access is needed on first load so the CDN can
deliver Three.js.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera |
| Scroll | Zoom in and out |
| Click | Focus a body and open its info panel |
| `1`–`9` | Focus Sun through Neptune |
| `R` | Reset view to the overview |
| `Space` | Play / pause |
| `H` | Toggle this help |
| `Esc` | Back to overview |

## Files

- `index.html` — page shell, import map, canvas mount, HUD markup, inline SVG favicon.
- `style.css` — all HUD styling and responsive layout.
- `main.js` — procedural textures, scene graph, time contract, camera and interaction.
- `README.md` — this file.

## Notes

Body radii and orbit radii are artistic: they are compressed so that every planet, the Moon and all
orbits are visible at once. Orbital periods and spins are compressed to seconds as well; the real values
are shown in the info panel. Facts and figures come from the NASA planetary fact sheets, October 2025;
moon counts are per 2025 confirmations.
