# ORBITAL — Interactive 3D Solar System Web App

## Mission

Build a polished, single-page, interactive **3D solar system explorer** called **ORBITAL** that runs in any modern desktop or mobile browser. It must feel like a hand-crafted product — smooth motion, crisp UI, real data, zero rough edges — not a throwaway demo.

All deliverables go in **the variant folder you were assigned** (the orchestrator tells you which: `vanilla/`, `ponytail/`, or `caveman/`, under `token-quality/`).

## Deliverables (exact)

Inside your assigned folder:

| File | Purpose |
|---|---|
| `index.html` | Entry point: import map, canvas mount, HUD markup |
| `style.css` | All HUD styling |
| `main.js` | Application logic (you may split into additional ES modules inside the same folder if it keeps things clearer, e.g. `js/*.js`) |
| `README.md` | How to run it, controls, short architecture overview |

No other files. No assets folder, no config files, no `package.json`, no test files, no extra pages.

## Hard constraints

1. **Static files only.** No build step, no `npm install`, no bundler. It must work when the folder is served by `python3 -m http.server`.
2. **One network dependency, pinned:** Three.js `0.170.0` from jsDelivr, loaded via an import map in `index.html`:

   ```html
   <script type="importmap">
   {
     "imports": {
       "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
       "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
     }
   }
   </script>
   ```

   Addons (OrbitControls, post-processing, etc.) import from `three/addons/...`. Nothing else may be fetched at runtime.
3. **All visuals procedural.** No external images, textures, fonts, or 3D models. Textures must be generated via canvas or shaders (noise, bands, speckle…). System font stack only.
4. **No UI frameworks or libraries.** Plain ES modules + DOM APIs. HTML/CSS/JS only.
5. **No console errors or warnings** — on load and during any normal interaction sequence.
6. **No third-party code copying.** You may consult official Three.js documentation, but do not download, copy, or adapt someone else's solar-system implementation.

## Scene requirements

**S1. Starfield.** At least 4000 stars with varied sizes and subtle color variety (white / blue-white / warm). Rendered as `THREE.Points`. The starfield slowly drifts (rotates) unless reduced motion is requested.

**S2. Sun.** A bright emissive sphere at the origin, warm point light that visibly illuminates the planets, and a soft glow around it (layered sprite/back-face spheres or a shader). If you use bloom post-processing, keep it subtle and make sure it cannot wash out the UI.

**S3. Eight planets.** Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. Sizes are artistic (not to scale) but keep the real size ordering; each planet has a distinct palette and procedural surface detail — no plain flat-colored spheres. At minimum: banding/noise/mottling via canvas textures or shaders.

**S4. Saturn's rings.** A tilted (≈26°) semi-transparent ring system with at least a subtle radial texture or color variation. Rings should render cleanly from above and from the side.

**S5. Earth's moon.** Earth has exactly one moon orbiting it, visibly, on its own period.

**S6. Orbit paths.** A faint circular orbit line around the Sun for each planet. Orbit lines can be toggled off/on from the HUD.

## Motion requirements

**M1. Orbital motion.** Every planet orbits the Sun at its own angular speed — inner planets visibly faster — and rotates on its own axis at its own rate.

**M2. Kepler feel.** Speeds shouldn't be uniform-random: relative periods should resemble the real ordering (Mercury fastest → Neptune slowest), any approximation is fine.

**M3. Orbital variety.** Each planet's orbit may have a small independent inclination (≤ 7°) so the system doesn't look perfectly flat. If you add inclination, orbit lines must match.

**M4. Time engine.** Animation is driven by `THREE.Clock` delta time (or equivalent elapsed-time math) so speed is framerate-independent. Provide:

- a play/pause control (default: playing), and
- a speed slider from **0× to 5×** (default 1×) that scales all orbital and rotation speeds.

At 0× everything freezes. Pause and 0× are consistent (resuming restores the previous speed).

## Interaction requirements

**I1. Camera controls.** `OrbitControls`: drag to rotate, wheel/pinch to zoom (with sensible min/max distance), damping enabled. Panning optional.

**I2. Hover feedback.** A raycaster hover over any planet or the Sun: the body gets a clear highlight (e.g. emissive boost or subtle scale), the cursor becomes a pointer, and a small floating label with the body's name follows the cursor. Label disappears on mouse-out.

**I3. Click to focus.** Clicking a body (mouse or touch):

- smoothly flies the camera (≈1 s, eased; not teleporting) to a good vantage point of that body, then **follows it** as it moves along its orbit;
- opens the info panel for that body;
- marks it as selected in the quick-nav;
- clicking empty space (a click, not a drag) or pressing `Esc` returns smoothly to the default overview and closes the panel.

**I4. Info panel.** Slide-in panel showing: name, type (Star / Terrestrial / Gas giant / Ice giant), diameter (km), distance from the Sun (AU), orbital period, day length, moon count, and one short fact sentence. Values should be realistic (rounded is fine).

**I5. Back to overview.** A visible button inside the panel, plus `Esc`, returns to the default overview view.

## HUD requirements

**U1. Title block** (top-left): "ORBITAL" + a one-line subtitle. Keep it small and elegant.

**U2. Quick-nav** (top-right): 9 buttons — Sun + the 8 planets. Clicking a button behaves exactly like clicking the body in 3D. The currently focused body is visually marked.

**U3. Time controls** (bottom-left): play/pause toggle + speed slider with a live "1.0×" style readout.

**U4. Toggles** (bottom-right): show/hide orbit lines, and a hint line like "Drag to orbit • Scroll to zoom • Click a planet". Keep the HUD from ever overlapping itself.

**U5. Keyboard shortcuts:** `1`–`9` focus Sun→Neptune (in that order), `R` reset to overview, `Space` play/pause, `H` toggles a small help overlay listing these shortcuts.

**U6. Loading state.** A simple overlay ("ORBITAL — loading…") that fades out once the first frame has rendered.

**U7. Accessibility.** All buttons/controls are real `<button>`/`<input>` elements with `aria-label`s, keyboard-focusable, with visible focus styling. The info panel announces changes politely (`aria-live="polite"`).

## Responsiveness & accessibility

**A1.** Works from 375 px wide up. Under ~700 px width the info panel becomes a bottom sheet; HUD elements stay usable and never overlap.

**A2.** Canvas fills the viewport, resizes with the window, no page scrollbars, `devicePixelRatio` capped at 2.

**A3.** Respect `prefers-reduced-motion`: no idle/star drift, calm UI transitions (≤ 0.2 s).

## Performance

**P1.** Target 60 fps on a modern laptop; keep per-frame allocations out of the animation loop (reuse temp vectors, etc.).

**P2.** One renderer, one scene, one animation loop. Dispose anything you replace (geometry/material churn on selection is the usual leak).

**P3.** Total page weight minimal: three files + CDN. Keep `main.js` under ~1400 lines; if it grows past that, split into modules.

## Code quality

**C1.** Clear structure: scene/camera/renderer setup, a data table for the bodies, separate concerns for motion, interaction, HUD, and time control. One responsibility per function/module; meaningful names.

**C2.** No dead code, no TODOs, no commented-out blocks, no leftover `console.log`.

**C3.** Modern JS: `const`/`let`, arrow functions, template literals, optional chaining where natural. Consistent formatting.

**C4.** All planet facts/colors/sizes/speeds live in a single data structure — the render code reads from it; no scattered magic numbers.

**C5.** Art direction: deep-space background (near-black, e.g. `#05070d`), one accent color (cyan/teal family), glassy dark HUD panels with 1 px subtle borders and generous spacing. Think "mission control", not "gamer HUD". No emoji in the UI. Nothing pops — everything eases.

**C6.** Add an inline data-URI SVG favicon in `index.html` so the browser makes no favicon request (no 404 noise).

**C7.** `README.md` in plain, factual prose (no marketing voice): what it is, how to run (`python3 -m http.server 8080` → open the URL), a controls table, file overview, and a note that the Three.js CDN requires internet on first load.

## Acceptance checklist — verify before you finish

- [ ] Served via `python3 -m http.server`, the page loads with **zero console errors/warnings** (check devtools console)
- [ ] Starfield ≥ 4000 stars visible; planets + Sun + Saturn's rings + Earth's moon render
- [ ] Inner planets visibly orbit faster than outer ones; axial rotation visible
- [ ] Speed slider changes speed smoothly 0×–5×; pause works and resumes consistently
- [ ] Hovering a body shows highlight + pointer + floating name label
- [ ] Clicking a body flies the camera smoothly and keeps following it
- [ ] Info panel shows all required fields with realistic values; Esc and the button both return to overview
- [ ] Quick-nav 9 buttons work and mark the selection
- [ ] Keyboard: 1–9, R, Space, H all work; help overlay renders
- [ ] Resize to 375 px wide: no overlap, panel becomes a bottom sheet, controls usable
- [ ] `prefers-reduced-motion` (emulate in devtools): no idle drift
- [ ] No console errors after a full interaction pass (all bodies clicked, toggles used)
- [ ] Files match the deliverable list; README written

If any checklist item fails, fix it before finishing. If something is genuinely impossible in this environment, note it in your final reply.
