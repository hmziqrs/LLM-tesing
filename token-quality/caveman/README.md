# ORBITAL

A single-page, interactive 3D solar system explorer. It runs in any modern desktop or mobile browser with no build step: static files only, plain ES modules and DOM APIs, no UI frameworks. Three.js `0.170.0` is loaded from jsDelivr through an import map; everything else (planet surfaces, starfield, Saturn's rings, the Sun's glow) is generated procedurally at runtime with canvas and shaders. There are no external images, textures, fonts, or 3D models.

## Running it

The files must be served over HTTP — ES modules and import maps do not work from a `file://` URL.

    python3 -m http.server 8080

Then open <http://localhost:8080/>. To view it from a phone on the same network, start the server on the machine and open `http://<machine-ip>:8080/`.

Internet access is required on the first load so the browser can fetch Three.js from the CDN. After that the browser cache usually serves it offline.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera around the current target |
| Scroll / pinch | Zoom in and out (clamped between 1.6 and 420 scene units) |
| Click / tap a body | Fly the camera to it, follow it, and open its info panel |
| Click empty space | Return to the default overview (only registers as a click, not a drag) |
| `Esc` | Close the help overlay, or return to the overview |
| `R` | Return to the overview |
| `1` – `9` | Focus Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune |
| `Space` | Play / pause |
| `H` | Toggle the keyboard-shortcut overlay |
| Play button | Play / pause |
| Speed slider | 0× to 5× simulation speed; 0× freezes all motion |
| Orbit lines button | Show or hide the planet orbit paths |

Clicking a quick-nav button (top right) has the same effect as clicking the body in the 3D scene. The focused body is marked in the quick-nav.

## Files

| File | Contents |
| --- | --- |
| `index.html` | Entry point: import map, canvas mount, HUD markup, help overlay, inline SVG favicon |
| `style.css` | All HUD styling, responsive layout, reduced-motion rules |
| `main.js` | Bootstrap: renderer, camera, controls, clock-driven animation loop, wiring |
| `js/data.js` | Single data table for all bodies: facts, palettes, sizes, periods, inclinations |
| `js/textures.js` | Procedural canvas textures: planet surfaces, ring texture, sun glow sprite |
| `js/scene.js` | Scene graph: starfield, Sun and its light/glow, planets, rings, moon, orbit lines |
| `js/interaction.js` | Raycast hover and click, camera flight and follow, pointer handling |
| `js/hud.js` | HUD bindings: quick-nav, info panel, time controls, toggles, keyboard shortcuts |

## Architecture notes

- **Time engine.** `THREE.Clock` provides per-frame delta time, so motion is framerate-independent. A single accumulated simulation time drives every orbit, rotation, and the starfield drift. The speed slider scales the time increment; pause sets it to zero. These add up to exactly "everything freezes" at 0× and after pause.
- **Data-driven.** All facts, colors, scene radii, orbit distances, inclinations, and periods live in `js/data.js`. The render and motion code only reads from that table.
- **Period compression.** Real orbital periods are compressed with a square-root scaling so the system is watchable; the real ordering is preserved (Mercury fastest, Neptune slowest). Axial rotation periods are compressed the same way. Venus and Uranus keep their real retrograde/sideways character.
- **Values.** Facts are rounded real values (diameter in km, distance in AU, orbital period, day length, moon count) in the style of NASA fact sheets.
- **Accessibility.** All controls are real `<button>`/`<input>` elements with labels and visible focus styling. The info panel is an `aria-live="polite"` region. `prefers-reduced-motion` disables the starfield drift, shortens camera flights, and caps UI transitions at 0.2 s.
- **Performance.** One renderer, one scene, one animation loop. Planet highlights are material/scale easing only, so nothing is created or disposed per frame. `devicePixelRatio` is capped at 2.
- **Responsiveness.** The layout works down to 375 px wide; below 700 px the info panel becomes a bottom sheet and the HUD stacks so panels never overlap.
