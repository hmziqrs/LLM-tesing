# ORBITAL

A single-page 3D solar system explorer that runs in a desktop or mobile browser.
Static files only: no build step, no bundler, no `package.json`.

The scene contains the Sun, the eight planets, Saturn's rings, Earth's Moon and
a starfield. Every texture is generated at runtime in a canvas (value-noise
surfaces, ring banding, star sprites); the Sun's corona is a small GLSL shader.
No images, fonts or 3D models are downloaded. The only network request is
three.js itself.

## Running it

From this folder:

```sh
python3 -m http.server 8080
```

Then open <http://localhost:8080/> in a browser.

It has to be served over HTTP: the app is built from ES modules, which browsers
refuse to load from `file://` URLs.

Three.js `0.170.0` is loaded from jsDelivr through the import map in
`index.html`, so the first load needs an internet connection. After that the
browser cache is normally enough. Nothing else is fetched at runtime.

## Controls

| Input | Action |
|---|---|
| Drag | Orbit the camera around the current target |
| Scroll / pinch | Zoom in and out (clamped to a sensible range) |
| Move the pointer over a body | Highlight, pointer cursor and a floating name label |
| Click a body (tap on touch) | Fly to it and follow it along its orbit, open its info panel |
| Click empty space | Return to the default overview |
| `1` – `9` | Focus Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune |
| `R` | Reset to the overview |
| `Space` | Play or pause |
| `H` | Show or hide the keyboard shortcut list |
| `Esc` | Back to the overview (or close the shortcut list) |

The HUD also has the same controls as buttons: quick-nav (top right), play/pause
and a 0x–5x speed slider (bottom left), and an orbit-lines toggle (bottom right).
Pausing and setting the speed to 0x both freeze the simulation; the speed value
is kept, so playing again resumes at the previous rate.

## How it works

| File | Role |
|---|---|
| `index.html` | Entry point: import map, canvas, HUD markup, loading overlay, inline SVG favicon |
| `style.css` | All HUD styling: glass panels, responsive layout, reduced-motion overrides |
| `main.js` | Renderer/scene setup, pointer and keyboard input, the single animation loop |
| `js/data.js` | The body table: sizes, orbits, periods, palettes, facts. Nothing else hard-codes these |
| `js/textures.js` | Value-noise toolkit and the procedural canvas textures |
| `js/world.js` | Builds the scene graph, applies motion, owns hover/selection highlighting |
| `js/camera-rig.js` | Overview framing, eased flights to a body, and following a moving body |
| `js/hud.js` | DOM wiring for the panel, quick-nav, time controls, help and hover label |

Animation is driven by `THREE.Clock` deltas, so it is framerate independent. The
virtual clock only advances while playing and is scaled by the speed slider.

Real orbital periods span a factor of 684 from Mercury to Neptune, which would
leave the outer planets motionless on screen, so relative periods are compressed
with a square root and axial rotations with a quarter power. The ordering is
preserved — Mercury is the fastest, Neptune the slowest — and each body rotates
on its own axis, with Venus and Uranus retrograde. Sizes and distances are
artistic and not to scale; the size ordering matches the real one. Each planet's
orbit has its own small inclination (at most 7°), and the orbit lines use the
same plane as the planet.

Facts in the info panel are real values, rounded: diameters to the nearest
kilometre, distances in AU, day lengths to the minute, and moon counts as of
2024.

## Accessibility and performance

- Reduced motion (`prefers-reduced-motion: reduce`) stops the starfield drift,
  caps UI transitions at 0.15 s and shortens camera flights.
- All controls are real `<button>`/`<input>` elements with labels, reachable by
  keyboard, with a visible focus ring. The info panel is an `aria-live` region.
- One renderer, one scene, one animation loop; the loop reuses scratch vectors
  and allocates nothing per frame. `devicePixelRatio` is capped at 2.
- Below 700 px width the info panel becomes a bottom sheet and the HUD stacks so
  panels never overlap.
