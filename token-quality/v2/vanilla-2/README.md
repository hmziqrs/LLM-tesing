# ORBITAL

ORBITAL is a single-page interactive 3D solar system explorer that runs in a modern desktop or mobile
browser. Nine bodies plus the Moon are drawn with Three.js 0.170.0, loaded from the jsDelivr CDN through an
import map. Everything on screen is generated at runtime: planet and ring textures come from seeded value
noise painted into canvases, and the star field and the Sun's glow are built from generated sprites. There
are no external images, fonts, or models, and no build step.

## Run

    python3 -m http.server 8080

Then open http://localhost:8080 in a browser. An internet connection is needed on first load, because
Three.js is fetched from the CDN.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera |
| Scroll | Zoom in and out |
| Click | Focus a body; clicking empty space returns to the overview |
| `1`–`9` | Focus a body, Sun through Neptune |
| `R` | Reset the view to the overview |
| `Space` | Play or pause the simulation |
| `H` | Show or hide the shortcuts overlay |
| `Esc` | Close the shortcuts overlay, or return to the overview |

## Files

- `index.html` — import map, canvas mount, HUD markup, inline SVG favicon.
- `style.css` — all styling, including the bottom-sheet layout below 700 px.
- `main.js` — renderer, scene graph, simulation loop, camera flights, input and HUD wiring.
- `data.js` — body constants, orbital elements, and the information panel table.
- `textures.js` — seeded noise, palettes, and canvas texture generation.
- `README.md` — this file.

## Notes

The scene is artistic and not to scale: body radii are enlarged so the planets stay visible at overview
distances, and orbital periods are compressed into seconds. Real values are shown in the information
panel. Diameters, distances, periods, day lengths, moon counts, and facts come from the NASA planetary
fact sheets (October 2025), with moon counts per 2025 confirmations.
