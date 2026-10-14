# ORBITAL

A single-page 3D solar system explorer built with Three.js. It shows the Sun, the
eight planets, Saturn's rings and Earth's moon. Every surface texture is generated
in the browser on a `<canvas>` at load time; there are no images, fonts or 3D
models to fetch.

## Run it

```
cd ponytail-2
python3 -m http.server 8080
```

Then open <http://localhost:8080/>. Any static file server works; the folder has no
build step and no dependencies to install.

Three.js 0.170.0 is loaded from jsDelivr through the import map in `index.html`,
so the page needs internet access the first time (and whenever the browser cache
is cold). After that, nothing else is fetched at runtime.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera around the current target |
| Scroll / pinch | Zoom in and out (3 to 340 units from the target) |
| Click / tap a body | Fly to it, follow it, open the info panel |
| Click / tap empty space | Return to the overview |
| `1` – `9` | Focus the Sun, then Mercury through Neptune |
| `R` | Reset to the overview |
| `Space` | Play / pause |
| `H` | Show or hide the keyboard help |
| `Esc` | Close the help, or return to the overview |

The play/pause button and the speed slider (0× to 5×, default 1×) sit at the
bottom left; the orbit-line toggle and the hint line sit at the bottom right.

## Files

| File | Contents |
|---|---|
| `index.html` | Import map, canvas host, HUD markup, inline SVG favicon |
| `style.css` | HUD layout and theme: dark glass panels, cyan accent, mobile bottom sheet |
| `main.js` | Body data, procedural textures, scene build, motion, interaction, HUD wiring, render loop |

## How it works

- **One data table.** `bodies` in `main.js` holds each body's name, type, real
  diameter, distance, orbital period, day length, moon count, one fact line, its
  palette, scene size, orbit radius, inclination and axial tilt. The scene
  builder, the info panel and the quick-nav all read from it; no astronomical
  values are hard-coded elsewhere.
- **Textures.** `noiseField` is a small wrapping value-noise generator. It paints
  a 512×256 canvas per body: banded palettes for the gas and ice giants, mottled
  ones for the rocky worlds, optional polar caps for Earth and Mars, plus a
  speckle pass for grain. Saturn's rings use a 512×2 strip mapped with radial UVs
  (rewritten after `RingGeometry`), including a darker Cassini division.
- **Scene graph.** Each planet is a chain of groups: an orbital-plane group that
  carries the inclination, an angle holder that rotates, a placement group at the
  orbit radius, and an axial-tilt group holding the mesh (plus rings and, for
  Earth, the moon pivot).
- **Time.** One `THREE.Clock` drives everything. Per frame the elapsed simulation
  time is advanced by `delta × speed` while playing, and each holder's
  `rotation.y` is set from that time, so playback is framerate-independent and
  freezes at 0× or on pause. Orbital rates run on `sqrt(real period)`: the real
  ordering is preserved, but Neptune still finishes an orbit in under two
  minutes.
- **Camera.** Selecting a body starts a 1.1 s eased lerp from the current camera
  position to a vantage point computed from that body's size. On arrival the
  camera and `controls.target` are translated by the body's per-frame world delta,
  so the view keeps following the planet while `OrbitControls` remains live for
  dragging and zooming. `Esc`, the panel button or an empty-space click flights
  back to the overview.
- **Reduced motion.** `prefers-reduced-motion: reduce` disables the starfield
  drift and shortens camera flights and UI transitions to 0.2 s.

## Notes

- Sizes are artistic and orbital distances are compressed so everything is
  visible at once, but the size ordering and the period ordering match reality.
- There is no post-processing pass: the Sun's glow is two additive sprites, which
  keeps the HUD crisp and the frame cost low.
- Bodies are lit by one point light at the origin with `decay = 0`, a dim ambient
  fill, and a weak directional head-light attached to the camera so night sides
  stay readable from any viewing angle.
