# ORBITAL

An interactive 3D solar system explorer. One page, static files, no build step.

## Run it

```
python3 -m http.server 8080
```

Then open <http://localhost:8080/>. A local server is required: the page uses ES
modules, so opening `index.html` from the file system (`file://`) will not work.

Three.js 0.170.0 is loaded from jsDelivr through an import map, so the first load
needs internet access. Nothing else is fetched at runtime: all planet surfaces,
the starfield sprite, the sun glow and the ring texture are painted into 2D
canvases while the page loads, and the favicon is an inline SVG data URI.

## Controls

| Input | Action |
|---|---|
| Drag | Rotate the camera around the current target |
| Scroll / pinch | Zoom in and out (the minimum distance follows the focused body) |
| Click a body | Fly to it, follow it, open the info panel |
| Click empty space | Return to the overview |
| Esc | Close the help overlay, then the info panel / return to overview |
| `1` – `9` | Focus a body, Sun to Neptune |
| `R` | Reset to the overview |
| `Space` | Play or pause |
| `H` | Show or hide the keyboard help overlay |
| Play / Pause | Freeze and resume time; the speed setting is kept |
| Speed slider | 0× to 5×, scales orbital motion, axial rotation and star drift |

## Files

| File | Contents |
|---|---|
| `index.html` | Import map, canvas mount point, HUD markup, inline favicon |
| `style.css` | HUD layout, panels, responsive rules, reduced-motion rules |
| `main.js` | Configuration, procedural textures, body data, scene, motion, interaction, HUD wiring |
| `README.md` | This file |

## Architecture

`main.js` is a single ES module in numbered sections:

1. **Configuration and math helpers** — one `CONFIG` object holds camera,
   zoom, star, motion, flight and lighting constants. Small helpers cover
   clamping, mixing, easing and a seeded PRNG.
2. **Procedural textures** — a value-noise/fBm pair feeds per-body painters that
   fill a 2D canvas pixel by pixel. Gas giants get latitude bands warped by
   noise, rocky bodies get mottling plus drawn craters, Earth gets oceans,
   continents, ice caps and a separate cloud shell with alpha, Saturn gets a
   radial ring strip with gaps. Textures are uploaded once as `CanvasTexture`
   and never replaced.
3. **Body data** — `SUN`, `PLANETS` and `EARTH_MOON` carry every fact, size,
   colour, tilt, inclination and spin value. The render code reads from these
   tables; scene radii are artistic while diameters, distances, periods, day
   lengths and moon counts are real values.
4. **Renderer, scene, camera, controls, lights** — one `WebGLRenderer`, one
   scene, one `PerspectiveCamera`, one `OrbitControls` with damping, one warm
   `PointLight` at the Sun with zero decay, one dim ambient fill.
5. **Scene construction** — 5,220 stars in three `THREE.Points` layers with
   varied sizes and three tints, the sun with two additive glow sprites, the
   eight planets with tilted spin groups, Saturn's rings, Earth's moon, one
   faint orbit line per planet, and invisible pick proxies for hover and click.
6. **Time, motion, camera** — a `THREE.Clock` delta drives everything, so speed
   is frame-rate independent. Angular speed follows `1 / period^0.45`, which
   keeps the real ordering (Mercury fastest) while the outer planets still move
   visibly. Focus flights interpolate the camera toward a moving destination and
   then follow the body by adding its per-frame displacement to both the camera
   position and the orbit-controls target, so manual orbiting keeps working
   while following.
7. **Interaction** — a raycaster against the pick proxies handles hover
   (highlight, pointer cursor, floating name label) and clicks (drag is
   distinguished from click by pointer travel and time).
8. **HUD wiring** — quick-nav buttons, play/pause, the speed slider, the orbit
   line toggle, the info panel, the help overlay and keyboard shortcuts.
9. **Resize, reduced motion, loop** — `devicePixelRatio` is capped at 2, star
   point sizes are rescaled on resize, and `prefers-reduced-motion` disables the
   star drift and shortens camera and CSS transitions.

## Notes

- At 0× every animation freezes, including the slow star drift.
- The info panel becomes a bottom sheet below 700 px width and sits above the
  bottom control rows, so nothing overlaps down to 375 px.
- Saturn's moon count (274) and Uranus's (28) reflect the counts confirmed in
  2025.
