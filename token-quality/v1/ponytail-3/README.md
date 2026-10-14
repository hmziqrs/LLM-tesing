# ORBITAL

A single-page interactive 3D solar system explorer. One scene, one camera, one
animation loop: the Sun, eight planets with procedural surfaces, Saturn's rings,
Earth's moon, and a drifting starfield. Everything is generated at runtime —
there is no build step, no assets folder, and no dependency beyond a pinned
Three.js build.

## Run

```
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

The page needs internet access on first load for Three.js 0.170.0 from jsDelivr
(`three.module.js` plus `OrbitControls.js`). Those are the only network
requests. All textures are drawn into canvases at startup, so no images, fonts,
or models are fetched. Requires a browser with WebGL2 and ES module import maps.

## Controls

| Action | Input |
|---|---|
| Rotate camera | Drag (mouse or one finger) |
| Zoom | Scroll wheel or pinch |
| Focus a body | Click it, or use the top-right buttons |
| Back to overview | `Esc`, the button in the info panel, or `R` |
| Focus Sun … Neptune | `1` … `9` |
| Pause / resume | `Space`, or the button bottom-left |
| Speed 0× – 5× | Slider bottom-left |
| Toggle orbit lines | Checkbox bottom-right |
| Keyboard help | `H` |

## Files

| File | Contents |
|---|---|
| `index.html` | Canvas mount, import map, inline SVG favicon, HUD markup, info panel, help overlay, loading overlay |
| `style.css` | All HUD styling: layout, glass panels, info panel / bottom sheet, focus states, reduced-motion handling |
| `main.js` | Data table, procedural texture generation, scene construction, time engine, camera flight/follow, pointer and keyboard interaction, HUD wiring |
| `README.md` | This file |

## Architecture

`main.js` is organised top to bottom: data, math and texture helpers, runtime
state, scene build, HUD, camera view, input, loop. Everything that varies per
body — facts, palette, radius, orbit radius, inclination, axial tilt, rotation
period, texture mode — lives in the `SUN` / `PLANETS` / `MOON` tables; the build
code only reads from them.

Surface detail is generated per body by `makeSurfaceTexture`, which walks an
equirectangular 512×256 canvas and picks colours from a palette ramp, driven by
wrapping value noise (`fbm`). Three modes are used: `bands` and `swirl` for gas
and ice giants (sine bands warped by noise), `terra` for Earth (continent field
plus polar caps), and `rock` for the rest (mottling, per-pixel grain, drawn
craters). The noise wraps horizontally, so there is no visible seam. Saturn's
ring texture is a 256×8 radial strip with a Cassini-style gap; the ring
geometry's UVs are remapped to radius so the strip maps cleanly.

Animation runs off `THREE.Clock` deltas scaled by the speed slider, so it is
framerate-independent. Orbital periods come from Kepler's third law
(`period ∝ radius^1.5`) applied to the scene's orbit radii, which preserves the
real ordering of inner-fast to outer-slow. Axial rotation periods are
compressed with an exponent so slow rotators still visibly turn. Selecting a
body starts an eased 1.05 s camera flight to a vantage point framed by the
body's radius; after that the camera and controls target are translated by the
body's per-frame delta, so the view follows it while zoom and rotation stay
available.

## Notes

- Pausing or setting the speed to 0× freezes orbital, rotation, and starfield
  motion; resuming continues at the current slider speed.
- `prefers-reduced-motion: reduce` disables the starfield drift and shortens
  HUD transitions to 0.15 s.
- Below 700 px wide the info panel becomes a bottom sheet and the HUD moves
  above it.
- No post-processing bloom is used: the Sun's glow is two additive sprites parked
  just behind the disc along the view axis, so it cannot wash out the HUD.
- The Sun's point light uses `decay: 1.3` instead of the physical `2`, so the
  outer planets stay visible without the inner ones clipping to white.
- Selecting a body on a phone also aims the camera slightly below it, so the
  subject sits in the free strip above the bottom sheet.
