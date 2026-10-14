# ORBITAL — Interactive 3D Solar System

Build a polished, single-page, interactive 3D solar system explorer called **ORBITAL** that runs in any modern
desktop or mobile browser. It must feel like a hand-crafted product — smooth motion, crisp UI, real data, zero
rough edges.

This specification is exact by design: every number, color, count, and string below is a **hard requirement**.
Anything observable is specified; do not improvise on it. Where something genuinely is not specified, you decide.
Do not add features, controls, or text beyond this spec.

## Deliverables (exact)

| File | Purpose |
|---|---|
| `index.html` | import map, canvas mount, HUD markup, inline SVG favicon |
| `style.css` | all styling |
| `main.js` (+ up to 3 extra ES modules in the same folder if you prefer) | all logic |
| `README.md` | run instructions, controls table, files, notes (structure in §8) |

Constraints — all hard:

1. Static files only. `python3 -m http.server` must serve it. No build step, no npm, no bundler.
2. One network dependency, pinned: Three.js `0.170.0` via this import map. Nothing else may be fetched at runtime.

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

3. All visuals procedural (canvas or shader). No external images, fonts, or models. System font stack.
4. Plain ES modules + DOM APIs. No UI frameworks, no UI libraries.
5. Zero console errors or warnings — on load and through any normal interaction.
6. Textures are fully generated **before the first rendered frame** (the loading overlay stays visible until then).
7. **No post-processing passes** (no bloom, no EffectComposer). The Sun's glow is additive sprites only.
8. Renderer settings: `antialias: true`, `toneMapping = ACESFilmicToneMapping`, `toneMappingExposure = 1.15`,
   `setPixelRatio(Math.min(devicePixelRatio, 2))`. No shadows, no fog.

## 1. Scale & positions — exact constants

All units are "scene units". The Sun sits at the origin. Orbits are circular. Each orbital plane is tilted by its
inclination around the X axis (so inclined orbits rise out of the XZ plane). `initialAngle` is the orbital
position at `simTime = 0`, measured counter-clockwise (viewed from +Y) from the +X axis. Spins are
counter-clockwise viewed from +Y unless marked retrograde.

| Body | radius | orbit radius | inclination | initialAngle | period @1× | spin @1× | texture seed |
|---|---|---|---|---|---|---|---|
| Sun | 9.0 | — | — | — | — | 60 s | 101 |
| Mercury | 0.8 | 18 | 5.5° | 20° | 9 s | 40 s | 102 |
| Venus | 1.5 | 24 | 3.0° | 65° | 14 s | 55 s (retrograde) | 103 |
| Earth | 1.6 | 31 | 1.5° | 110° | 18 s | 12 s | 104 |
| Mars | 1.1 | 38 | 2.5° | 155° | 24 s | 12.5 s | 105 |
| Jupiter | 4.2 | 55 | 2.0° | 205° | 42 s | 6 s | 106 |
| Saturn | 3.6 | 72 | 2.5° | 255° | 60 s | 7 s | 107 |
| Uranus | 2.4 | 90 | 1.5° | 300° | 84 s | 8 s (retrograde) | 108 |
| Neptune | 2.3 | 108 | 2.0° | 340° | 105 s | 8 s | 109 |
| Moon | 0.45 | 3.2 from Earth | 0° | 90° | 10 s | tidally locked | 110 |

- **Moon ratio is fixed:** Moon radius = 0.28 × Earth radius; Moon orbit radius = 2.0 × Earth radius.
- Axial tilts (exact): Mercury 0°, Venus 177.4°, Earth 23.4°, Mars 25.2°, Jupiter 3.1°, Saturn 26.7°,
  Uranus 97.8°, Neptune 28.3°.
- **Saturn's rings:** inner radius 1.35 × planet radius, outer 2.30 ×, in the planet's equatorial plane
  (therefore inclined by Saturn's axial tilt); semi-transparent, double-sided.
- Orbital motion is exactly circular: `angle(t) = initialAngle + 360° × (t / period)`.

## 2. Time contract

- `simTime` starts at `0` on the first rendered frame and advances by `delta × speed` every frame
  (`THREE.Clock` delta; never by frame count). All orbits, spins, the Moon, and star drift derive from `simTime`.
- Speed slider: **0.0–5.0, step 0.1, default 1.0**; readout format `"1.0×"` (one decimal, multiplication sign).
- Pause button: playing by default; label `"Pause"` while playing, `"Play"` while paused.
- `speed = 0` and paused both freeze **everything** (orbits, spins, Moon, star drift) — byte-identical frames.
- Star drift rate: the starfield group rotates about Y at `0.002 rad/s` at 1×.
- `prefers-reduced-motion`: star drift disabled; camera flights become 0.2 s.

## 3. Textures — exact recipes

Method for every surface: **seeded integer-hash value noise** (xorshift32-style integer hash, seeded by the
body's `seed`), fBm with **4 octaves**, weights `[0.5, 0.25, 0.125, 0.0625]`, lacunarity 2. Canvas per body:
**512 × 256** (rings: 1024 × 64). `colorSpace = SRGBColorSpace`, `anisotropy = 4`, `wrapS = RepeatWrapping`.
Textures are generated synchronously at startup, before the first frame.

| Body | Recipe | Palettes (hex) |
|---|---|---|
| Mercury | 60 crater blobs (radius 2–10 px) + fine noise | base `#8a8078`, dark `#5c554f`, light `#a89e94` |
| Venus | subtle swirl bands, stretched 8× in u | base `#e8c07a`, mid `#d3a558`, light `#f6e3b8` |
| Earth | continents = noise > 0.55; ice caps where abs(latitude) > 72°; baked clouds = second noise layer, alpha 0.85 where noise > 0.6; single sphere, no separate cloud mesh | ocean `#17335f`, land `#3d6e3a`, highland `#6b8f4e`, desert `#c2a76b`, ice `#eef2f5` |
| Mars | noise mottling; caps where abs(latitude) > 80° | base `#b4633a`, dark `#8a4527`, light `#d99a6c`, caps `#f2ece6` |
| Jupiter | horizontal bands (frequency 5 in v, stretched 10× in u) + noise; Great Red Spot ellipse at 22°S, 35°–55°E, 14 × 7 px core + 3 px penumbra | bands `#e8d5b8` `#c8a271` `#a97c50` `#f2e4cd`, spot `#b5523a` |
| Saturn | horizontal bands, stretched 8× in u, low contrast | bands `#e6d2a8` `#cdb27c` `#b89a5f` |
| Uranus | near-uniform, very faint bands | base `#a8dfe0`, band `#c3eceb` |
| Neptune | faint bands + one dark spot (10 × 5 px ellipse) | base `#3f6fd8`, dark `#2a4fa8`, light `#7fa3ee` |
| Sun | granulation from high-frequency noise cells; emissive | base `#ffcf6b`, hot `#fff3c4`, cool `#e8a840`; `emissive #ffb84d` |
| Moon | grey noise + 25 crater blobs | base `#b8b4ae`, dark `#8f8b86`, light `#d8d5d0` |

- **Saturn's rings (canvas 1024 × 64):** u maps the inner→outer radius (1.35× → 2.30× planet radius); base
  color `#d8cdb4`, alpha 0.9 with fine luminance noise; three gaps along u at 0.35, 0.55 (Cassini) and 0.78
  with alphas 0.25, 0.05, 0.30; alpha fades to 0.2 over the first and last 10% of u.
- Materials: `MeshStandardMaterial`, `roughness 0.95`, `metalness 0`, **one material instance per body**
  (never share materials between bodies). A blank (unpainted) texture canvas is off-spec.
- **Sun glow:** exactly two additive sprites, sized `30 × 30` and `21 × 21` scene units, opacities `0.35` and
  `0.5`, warm color `#ffcf8a`. No other glow geometry.
- **Lighting:** one `PointLight` at the origin, color `#fff2dc`, intensity `2.0`, `decay 0`; one `AmbientLight`,
  color `#223344`, intensity `0.35`. Nothing else.

## 4. Star field

- Exactly **5000** stars in one `THREE.Points`, distributed in a spherical shell of radius 300–900.
- Point sprite texture: a small canvas-generated radial gradient (soft round dot) — no external image.
- Colors: 70% `#ffffff`, 20% `#cfe3ff`, 10% `#ffd9a0`. Sizes: 60% in [0.6, 0.9], 30% in [1.0, 1.4],
  10% in [1.6, 2.2]; `sizeAttenuation = true`, additive blending.
- No twinkle, no galactic band, no nebula, no lens flares.
- Background: `scene.background = new THREE.Color(0x05070d)`. No fog.

## 5. Camera & controls

- Perspective: `fov 45`, `near 0.5`, `far 3000`. Initial position `(0, 75, 280)`, target `(0, 0, 0)`.
- OrbitControls: `enableDamping = true`, `dampingFactor = 0.08`, `minDistance = 8`, `maxDistance = 420`,
  panning disabled.
- Focus flight: **1.0 s**, cubic ease-in-out; end distance = `max(6 × body radius, 6)`, except Sun = `30`.
  Camera and controls target move together. After arrival, the camera **follows** the body (camera + target are
  translated by the body's per-frame delta; the user's own orbit/zoom around the body keeps working).
- Click vs drag: pointer down→up with total movement **< 5 px** is a click; anything else is a drag (no selection).
- Clicking empty space or pressing `Esc` returns to the overview with the same 1.0 s flight to the initial pose.

## 6. HUD — layout, tokens, copy

Regions: title top-left; quick-nav top-right; time controls bottom-left; orbit toggle + hint bottom-right;
info panel on the right (desktop) or as a bottom sheet at width ≤ 700 px. Nothing else.

Design tokens (hard):

| Token | Value |
|---|---|
| panel background | `rgba(10, 14, 20, 0.72)` with `backdrop-filter: blur(8px)` |
| panel border | `1px solid rgba(148, 163, 184, 0.18)` |
| panel radius | `12px` (bottom sheet: `16px 16px 0 0`) |
| text / muted / accent | `#e6edf3` / `#8b949e` / `#67e8f9` |
| font family | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` |
| title | 15px, weight 600, letter-spacing 0.14em, uppercase |
| subtitle and hints | 11.5px, muted color |
| nav buttons | 12.5px, padding 6px 10px, radius 8px, gap 6px; selected: accent border + accent text |
| spacing | 16px page padding, 12px gaps inside panels |

Exact copy (hard strings):

- Subtitle: `Interactive 3D Solar System`
- Hint line: `Drag to orbit · Scroll to zoom · Click a planet`
- Loading overlay: `ORBITAL — loading…` — fades out 300 ms after the first rendered frame
- Orbit toggle: checkbox + label `Orbit lines`, checked by default
- Help overlay (opened by `H`): centered panel ~340 px, title `Shortcuts`, exactly these five lines, one per
  line: `1–9 Focus a body`, `R Reset view`, `Space Play / pause`, `H Toggle this help`, `Esc Back to overview`
- Info panel: close button `×` with `aria-label="Close information panel"`; footer button `Back to overview`
- Info panel field labels (uppercase, small, muted): `TYPE`, `DIAMETER`, `DISTANCE FROM SUN`, `ORBITAL PERIOD`,
  `DAY LENGTH`, `MOONS`, then one fact sentence.

Info panel content is a fixed table — do not substitute other sources:

| Body | Type | Diameter | Distance | Period | Day | Moons | Fact |
|---|---|---|---|---|---|---|---|
| Sun | Star | 1,392,700 km | — | — | 25.4 days | — | Contains 99.86% of the Solar System's mass. |
| Mercury | Terrestrial | 4,879 km | 0.39 AU | 88 days | 58.6 days | 0 | A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year. |
| Venus | Terrestrial | 12,104 km | 0.72 AU | 224.7 days | 243 days (retrograde) | 0 | The runaway greenhouse effect makes it the hottest planet, at 465 °C. |
| Earth | Terrestrial | 12,756 km | 1.00 AU | 365.25 days | 23.9 hours | 1 | The only world known to host life. |
| Mars | Terrestrial | 6,792 km | 1.52 AU | 687 days | 24.6 hours | 2 | Olympus Mons is the tallest volcano in the Solar System, about 22 km high. |
| Jupiter | Gas giant | 142,984 km | 5.20 AU | 11.86 years | 9.9 hours | 95 | The Great Red Spot is a storm wider than Earth. |
| Saturn | Gas giant | 120,536 km | 9.58 AU | 29.4 years | 10.7 hours | 274 | Its rings span about 280,000 km but average only tens of metres thick. |
| Uranus | Ice giant | 51,118 km | 19.2 AU | 84 years | 17.2 hours (retrograde) | 28 | It rotates on its side, probably after an ancient collision. |
| Neptune | Ice giant | 49,528 km | 30.05 AU | 164.8 years | 16.1 hours | 16 | The windiest planet — gusts reach about 2,000 km/h. |

(Facts: NASA fact sheets, October 2025. Moon counts per 2025 confirmations.)

Quick-nav: Sun + the 8 planets, in order — exactly 9 buttons. Clicking one behaves exactly like clicking the
body in 3D. The focused body is marked in the accent style. The Moon is not selectable and not in the nav.

## 7. Interaction

- Hover (raycaster over the Sun and the 8 planets only): highlight = scale ×1.06 and the hovered body's
  `material.emissive` set to `#1e3a44` for as long as it is hovered; cursor `pointer`; floating name label
  offset `(+12, +12)` px from the cursor, hidden on exit.
- Click a body: camera flight (§5) → info panel opens with that body's row → nav marks it.
- Keyboard: `1`–`9` select Sun→Neptune; `R` reset view; `Space` toggles play/pause **always** (prevent the
  browser default for Space; buttons are activated with `Enter`, never `Space`); `H` toggles help;
  `Esc` closes help if open, otherwise returns to the overview.
- All controls are real `<button>` / `<input type="range">` / `<input type="checkbox">` elements with
  `aria-label`s; focus-visible outline `2px solid #67e8f9`; the info panel is `aria-live="polite"`.
- Resize: the canvas always fills the viewport; no page scrollbars; the HUD never overlaps itself at any
  width from 375 px to 1600 px.

## 8. README — structure & tone (hard)

Plain factual prose. No marketing voice, no emoji, no exclamation marks. Exactly these sections, ≤ 80 lines:

1. `# ORBITAL` — one paragraph: what it is, Three.js `0.170.0` via CDN, everything procedural.
2. `## Run` — `python3 -m http.server 8080`, open the URL; note: internet needed on first load (CDN).
3. `## Controls` — table: drag / scroll / click / `1–9` / `R` / `Space` / `H` / `Esc`.
4. `## Files` — one line per file.
5. `## Notes` — artistic scale (not to scale), periods compressed (real values shown in the panel),
   data source (NASA fact sheets, October 2025).

## 9. Acceptance checklist — verify before finishing

- [ ] Served via `python3 -m http.server`: loads with **zero** console errors/warnings; textures complete
      before the first frame
- [ ] From the exact initial camera `(0, 75, 280)`: Sun centered, all 8 orbits fully visible with margin,
      Neptune's orbit not clipped
- [ ] At `t = 60 s @ 1×`, orbit angles equal `initialAngle + 360° × (60 / period)` (mod 360°) for Mercury
      and Neptune
- [ ] Scale spot-checks: Jupiter radius = 5.25 × Mercury's; Moon = 0.28 × Earth; rings span 1.35–2.30 × Saturn
- [ ] Star field = 5000 points; pause and 0× produce byte-identical frames (screenshot diff = 0)
- [ ] Speed slider 0.0–5.0 step 0.1, readout `"1.0×"`; Play/Pause label swaps correctly
- [ ] Hover highlight + cursor label at (+12, +12); click flies in 1.0 s and then follows the body
- [ ] Panel shows the exact values from §6 (spot-check Sun, Saturn, Neptune); nav marks the selection
- [ ] `1–9`, `R`, `Space`, `H`, `Esc` behave exactly as specified; help overlay shows the five exact lines
- [ ] At 375 px: bottom sheet layout, zero HUD overlap; `prefers-reduced-motion`: no drift, 0.2 s flights
- [ ] README matches §8 exactly (sections, tone, line budget)
