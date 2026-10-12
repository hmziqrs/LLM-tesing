# ORBITAL

A single-page 3D solar system explorer. Eight planets orbit a glowing Sun with
Saturn's rings, Earth's moon, a 6,000-star starfield and orbit lines you can
switch off. Every surface is generated procedurally in a canvas at load time —
there are no image files. Planet facts in the info panel are real values.

## Run it

Serve the folder with any static file server, then open the URL:

```sh
python3 -m http.server 8080
# then open http://localhost:8080
```

Opening `index.html` straight from the filesystem does not work: ES modules and
import maps need an HTTP origin.

The only network dependency is Three.js `0.170.0`, loaded from jsDelivr through
the import map in `index.html`. An internet connection is required on first
load; browsers cache it afterwards. Nothing else is fetched at runtime.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera around the current target |
| Scroll / pinch | Zoom (clamped between 4.5 and 300 units) |
| Click a body | Fly the camera to it, follow it, open its info panel |
| Click empty space | Return to the overview and close the panel |
| Hover a body | Highlight it and show its name next to the cursor |
| `1` – `9` | Focus Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune |
| `R` | Reset to the overview |
| `Space` | Play / pause time |
| `H` | Show or hide the keyboard-shortcut overlay |
| `Esc` | Close the help overlay, the panel, or the current focus |

The play button and speed slider (0× to 5×, default 1×) sit bottom-left; the
slider readout shows the current multiplier. At 0× everything stops; the pause
button remembers the speed you left behind. Orbit lines toggle bottom-right.

## Files

| File | Contents |
| --- | --- |
| `index.html` | Entry point: import map, HUD markup, inline SVG favicon |
| `style.css` | All HUD, panel, overlay and responsive styling |
| `main.js` | Scene setup, body construction, time engine, interaction, HUD wiring |
| `data.js` | Single data table: facts, palettes, sizes, orbit and rotation speeds |
| `textures.js` | Procedural canvas textures (noise, bands, craters, rings, sprites) |
| `README.md` | This file |

## How it works

- **Data** (`data.js`). One table holds every number: palette, artistic radius,
  distance in AU, orbit and rotation periods, inclination, axial tilt, and the
  facts shown in the panel. Speeds follow the real period ordering — Mercury
  finishes an orbit in ~12 s at 1×, Neptune takes ~140 s. Scene distances are the
  true AU value raised to a mild power plus a fixed offset, and scene radii come
  from the square root of the real radii: that keeps the real size ordering, every
  orbit clear of the next body, and the whole system inside a single overview
  frame. Values shown in the panel are always the real ones.
- **Textures** (`textures.js`). A small wrap-aware value-noise field paints each
  body into an offscreen canvas: Earth gets oceans, continents, ice caps and
  cloud cover; the giants get banded turbulence plus Jupiter's red spot; rocky
  bodies get mottling and shaded craters. These canvases are reused as bump maps.
  The star sprite, Sun glow and ring banding are drawn the same way.
- **Application** (`main.js`). One renderer, one scene, one `THREE.Clock`-driven
  animation loop. Orbital motion, spin and the starfield drift all scale with
  elapsed delta time, so speed is framerate-independent. Focus flights lerp the
  camera and the control target along an eased cubic over ~0.9 s. Once a flight
  ends the camera keeps its offset from the body and rotates that offset with the
  body's travel around the Sun, so the planet stays framed on its sunlit side
  while it orbits, and dragging or zooming at any time re-aims the same offset.
  Dropping and re-creating bodies is never needed, so nothing leaks per selection.
- **Post-processing**: a low-strength `UnrealBloomPass` plus `OutputPass` for
  tone mapping, tuned so the Sun blooms without washing out the HUD.

## Accessibility and motion

All controls are real `<button>` and `<input>` elements with `aria-label`s and
visible focus rings. The info panel is `aria-live="polite"`, so selection
changes are announced. Under 700 px wide the panel becomes a bottom sheet and
the bottom controls move out of its way. `prefers-reduced-motion: reduce`
disables the starfield drift and the eased camera flights, and shortens UI
transitions to 120 ms.

## Notes

- Artistic scale: diameters and distances are not to scale with each other.
  The real size ordering and all displayed facts are preserved.
- Tested in current Chrome, Safari and Firefox with a discrete or integrated
  GPU; `devicePixelRatio` is capped at 2 for performance.
