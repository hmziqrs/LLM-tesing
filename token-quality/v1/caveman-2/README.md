# ORBITAL

An interactive 3D solar system explorer that runs entirely in the browser. No build
step, no dependencies to install, no tracking. Three.js is the only network request,
pinned to `0.170.0` from jsDelivr, and every texture is drawn procedurally at load
time on `<canvas>` elements.

## Running it

Serve the folder with any static file server and open the URL:

```sh
python3 -m http.server 8080
```

Then visit <http://localhost:8080/>. Chromium, Firefox, Safari and current mobile
browsers are all supported.

The page needs internet access on first load to fetch Three.js from jsDelivr.
Everything else — geometry, textures, the starfield — is generated locally, so after
that the browser cache makes reloads instant.

Opening `index.html` directly from the filesystem does not work: ES modules and the
import map require an HTTP origin.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera around the current focus |
| Scroll / pinch | Zoom in and out |
| Hover a body | Highlight it and show a floating name label |
| Click a body | Fly to it, follow it, and open its data panel |
| Click empty space | Return to the overview |
| `Esc` | Close the help overlay, else return to the overview |
| `1`–`9` | Focus the Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune |
| `R` | Reset to the overview |
| `Space` | Play / pause the simulation |
| `H` | Toggle the keyboard help overlay |

## HUD

- **Title** (top left): product name and a hint line that reflects the current state.
- **Quick nav** (top right): one button per body, including the Moon. The focused
  body is marked. Clicking a button is the same as clicking the body in 3D.
- **Time controls** (bottom left): play/pause and a speed slider from 0× to 5× with a
  live readout. The slider defaults to 1×; 0× freezes the simulation, and resuming
  returns to the previous speed. Pause is independent of the slider.
- **View options** (bottom right): orbit line visibility and a help button.
- **Info panel**: name, type, diameter, distance from the Sun, orbital period, day
  length, moon count and one fact. It slides in from the right on desktop and becomes
  a bottom sheet below 760 px.
- **Loading overlay**: fades out after the first rendered frame.

## File overview

```
index.html          entry point: import map, canvas, HUD markup, inline SVG favicon
style.css           all HUD styling, responsive layout, reduced-motion handling
js/main.js          renderer, scene graph, camera travel, input, HUD wiring, loop
js/data.js          the single data table: radii, distances, periods, palettes, facts
js/textures.js      seeded-noise canvas texture painters for every body
README.md           this file
```

This variant ships `main.js` split as three ES modules (`data.js`, `textures.js`,
`main.js`) for readability. Keeping the data table separate also means the art
direction and the real orbital values live in one place, and the render code only
reads them.

## How it works

- **Scene.** One renderer, one scene, one animation loop. The starfield alone holds
  4200 points; the Sun is an emissive sphere with layered back-face corona shells and
  additive halo sprites, lit by a warm point light at the origin.
- **Textures.** Every surface is generated at load from a seeded value-noise and fBm
  implementation in `js/textures.js`. Rocky planets get cratered mottling, the gas
  giants get warped latitude bands with storm spots, Earth gets continents, oceans,
  ice caps and cloud wisps, Saturn gets a radial ring gradient. No image is ever
  fetched.
- **Motion.** Orbital angles advance by `delta × speed`, with rates derived from the
  bodies' real periods, so inner planets are visibly faster and relative periods
  follow the real ordering. Each planet also spins on its own axis. Axial tilts are
  in the data table; every orbit has a small independent inclination (up to 7°) and
  the orbit lines match it.
- **Camera.** `OrbitControls` with damping. Selecting a body starts a 1.1 s eased
  flight that reaches for the lit hemisphere and then keeps following the body as it
  moves. Dragging still orbits around the focused body; clicking empty space or
  pressing `Esc` flies back to the overview.
- **Picking.** A raycaster drives hover feedback and clicks. Clicks are distinguished
  from drags by pointer travel and duration, so touch works without extra code.
- **Performance and accessibility.** `devicePixelRatio` is capped at 2, temporary
  vectors are reused in the loop, buttons are real `<button>` elements with
  `aria-label`s, the info panel announces politely, focus rings are visible, and
  `prefers-reduced-motion` disables the idle star drift and shortens transitions.

## Data accuracy

Diameters, distances, periods and moon counts are rounded real values. Object sizes
and orbital distances are artistic — the real solar system is far too empty and
lopsided to read at one scale — but the size ordering, period ordering and the
distinct palettes match the real planets.
