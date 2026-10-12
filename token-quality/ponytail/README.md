# ORBITAL

A single-page, interactive 3D solar system: the Sun, eight planets, Saturn's
rings and Earth's moon. Orbits, rotation, camera, HUD and interaction run on
Three.js 0.170.0. Every texture is painted at runtime on 2D canvases, so the
page ships no images, fonts or models.

## Run

```
cd ponytail
python3 -m http.server 8080
```

Then open `http://localhost:8080` in any modern browser. The page needs an HTTP
origin: ES modules and the import map do not work from `file://`.

The first load fetches Three.js from jsDelivr, so it needs internet access.
Nothing else is fetched at runtime.

## Controls

| Input | Action |
| --- | --- |
| Drag | Rotate the camera around the current target |
| Scroll or pinch | Zoom (clamped between close-up and full-system range) |
| Pointer over a body | Highlight and a name label that follows the cursor |
| Click / tap a body | Fly to it, follow it, open the info panel |
| Click empty space, `Esc` | Return to the overview and close the panel |
| Quick-nav (top right) | Focus the Sun or any planet, same as clicking it |
| `1` – `9` | Focus the Sun, then each planet outward |
| `R` | Reset to overview |
| `Space` | Play / pause |
| `H` | Toggle the shortcut overlay |
| Play button (bottom left) | Freeze or resume; the speed setting is kept |
| Speed slider (bottom left) | 0× to 5×, scales orbits, spins and the moon |
| Orbits button (bottom right) | Show or hide the orbit lines |

## Files

| File | Contents |
| --- | --- |
| `index.html` | Import map, canvas, HUD markup, inline data-URI SVG favicon |
| `style.css` | HUD, info panel, help overlay, responsive and reduced-motion rules |
| `main.js` | Body data table, procedural textures, motion, camera, interaction |
| `README.md` | This file |

## Architecture

`main.js` is one module with a single `BODIES` array holding every per-body
value: radius, orbit radius, inclination, orbital period, axial tilt, spin
period, palette, texture parameters, facts and Earth's moon entry. Nothing
about a body lives anywhere else in the render code.

Sizes and orbit distances are artistic; the real size ordering and the real
period ordering are preserved. Orbital angular speed is proportional to
1/sqrt(period), which keeps the Kepler feel — Mercury laps the system while
Neptune crawls — without Neptune taking an hour per lap. Orbit inclinations are
the real values (≤ 7°), and each orbit line is drawn with the same transform as
the body it belongs to. Axial spin periods are clamped to 2–45 seconds per turn
at 1× so gas giants do not blur and Venus still looks nearly still.

Textures are generated once at startup: horizontal translucent bands, soft
radial blots, speckle, optional polar caps, one storm spot for Jupiter and
Neptune, plus a radial ring texture for Saturn (with a Cassini gap and faded
edges) and a radial glow for the Sun.

Motion runs off `THREE.Clock` deltas multiplied by the speed control, and
advances a single simulated-day counter that drives orbit angle, axial spin and
the moon. The loop allocates nothing per frame: reusable vectors handle the
camera lerp and the follow-cam delta, and damping plus the camera flight are
finished on `OrbitControls` once the flight completes.

`prefers-reduced-motion: reduce` stops the starfield drift, shortens the camera
flight, and drops CSS transitions to 0.15 s.

Under 700 px the info panel becomes a bottom sheet and the bottom controls
slide up above it, so no HUD element ever covers another.
