# ORBITAL

An interactive 3D solar system explorer. Eight planets orbit the Sun with
individual speeds and axial tilts, Saturn carries a tilted ring system, Earth
has a moon, and every body can be selected from the scene or from the HUD.

Everything on screen is generated at runtime: surfaces, rings, clouds and the
starfield are procedural canvas textures and shaders. There are no image files,
no fonts, no models and no build step. The only network requests are the files
of the pinned Three.js package.

## Running it

Serve the folder over HTTP (ES modules do not load from `file://`):

```
python3 -m http.server 8080
```

Then open <http://localhost:8080>. Any static file server works.

Three.js `0.170.0` is loaded from jsDelivr through the import map in
`index.html`, so an internet connection is required on the first load. After
the browser has cached it, the page works offline.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera around the current target |
| Scroll / pinch | Zoom (distance clamped to 2.2 – 620 units) |
| Click a body | Fly to it, follow it, open its info panel |
| Click empty space | Return to the overview |
| `1` – `9` | Focus the Sun, then Mercury through Neptune |
| `R` | Return to the overview |
| `Space` | Play / pause time |
| `H` | Show or hide the shortcut panel |
| `Esc` | Close the help panel, or return to the overview |
| Quick-nav buttons | Same as clicking the body in the scene |
| Play / pause button | Freeze or resume time (`Space`) |
| Speed slider | 0× – 5× time scale, applied to orbits and spins |
| Orbits toggle | Show or hide the orbit lines |

## Files

| File | Contents |
| --- | --- |
| `index.html` | Import map, canvas mount, HUD markup, inline SVG favicon |
| `style.css` | All HUD styling, responsive layout, focus and reduced-motion rules |
| `main.js` | Entry point: renderer, camera, controls, wiring, animation loop |
| `js/data.js` | Single data table for facts, colours, sizes, orbits and spin rates |
| `js/textures.js` | Noise, canvas texture generators for every surface, rings, glow |
| `js/scene.js` | Renderer settings, lights, starfield, rim-glow shader |
| `js/solar.js` | Builds the Sun, planets, rings, moon and orbit lines; drives motion |
| `js/focus.js` | Eased camera flights and the follow mode |
| `js/interaction.js` | Raycast hover, click-vs-drag detection, touch taps |
| `js/hud.js` | Quick-nav, time controls, info panel, help overlay, shortcuts |
| `README.md` | This file |

## Architecture

`main.js` owns the renderer, scene, camera and the single `setAnimationLoop`
tick; every other module receives what it needs and returns a small API.
`js/data.js` holds the body table (`BODIES`): type, facts, palette, radius,
orbit radius, orbital period, spin period, inclination and axial tilt. Render
code reads those values and contains no per-planet constants.

Time is accumulated from `THREE.Clock` deltas scaled by the current speed
factor (`simTime += delta * speed`). Orbital angle and axial rotation are
computed from `simTime`, so motion is framerate independent, pausing is a no-op
on the clock, and the 0× setting freezes the system without disturbing the
stored speed. Orbital periods are not real seconds; they use Kepler's period
relation `T ∝ a^1.5` over the artistic orbit radii, which preserves the real
speed ordering (Mercury fastest, Neptune slowest) while keeping the outer
planets visibly in motion. Displayed facts are the real values.

Camera work lives in `js/focus.js`: focusing a body eases the camera along a
straight path over roughly one second (0.28 s with reduced motion) to a
vantage point offset from the body, then each frame translates the camera and
`controls.target` by the body's own displacement, so the body stays framed
while the user keeps full orbit and zoom control.

## Notes

- All surface detail is drawn into `<canvas>` elements and uploaded as
  `THREE.CanvasTexture`; the starfield is a `THREE.Points` cloud of 6000 stars
  with per-star size and colour. The drift stops whenever time is frozen
  (paused or 0×) and under reduced motion.
- One renderer, one scene, one animation loop. Nothing is rebuilt at runtime,
  so there is no geometry or material churn to dispose.
- `prefers-reduced-motion: reduce` disables the starfield drift, shortens the
  camera flights and caps UI transitions at 0.15 s.
- Below 700 px wide the info panel becomes a bottom sheet and the bottom HUD
  rows move up by the sheet's height.
