# ORBITAL — Spec v2 (Reproducibility Contract)

> **Version 2 — supersedes `prompt.md` (v1), which remains as the frozen baseline for the existing 9 runs.**
> Motivation: in v1, two runs of the same variant produced visually different apps (textures, scale, lighting,
> star field, camera). v2 pins every observable to a number so cross-run screenshots are directly comparable.

**Reading rules:**
- Every **number, color, count, name, or string** in this spec is a **hard requirement**. Two on-spec builds must
  look like the same product: same scale, same palette, same layout, same motion rates, same copy.
- Where something is not specified, you decide — but do not add features, controls, or text beyond this spec.
- If a build deviates from any hard requirement, the run is off-spec.

## Deliverables (exact)

| File | Purpose |
|---|---|
| `index.html` | import map, canvas mount, HUD markup, inline SVG favicon |
| `style.css` | all styling |
| `main.js` (+ up to 3 extra ES modules in the same folder if you prefer) | all logic |
| `README.md` | run instructions, controls table, files, notes (structure below) |

Constraints (unchanged from v1 and still hard):
1. Static files only. `python3 -m http.server` must serve it. No build step, no npm.
2. Only network dependency: Three.js `0.170.0` via the pinned jsDelivr import map. No images/fonts/models.
3. Plain ES modules + DOM. No frameworks.
4. Zero console errors or warnings, on load and through any normal interaction.
5. **Textures are fully generated before the first rendered frame** (keep the loading overlay visible until then).
6. **No post-processing passes** (no bloom, no EffectComposer). Sun glow = additive sprites only.
7. `renderer` settings are pinned: `antialias: true`, `toneMapping = ACESFilmicToneMapping`,
   `toneMappingExposure = 1.15`, `setPixelRatio(Math.min(devicePixelRatio, 2))`. No shadows, no fog.

## 1. Scale & positions — exact constants

All in "scene units". The Sun sits at the origin. Orbital planes: every planet's orbit is circular, tilted by the
inclination below, around the Y axis. `initialAngle` is the orbital position at `simTime = 0`, measured
counter-clockwise in the planet's orbital plane from the +X axis.

| Body | radius | orbit radius | inclination | initialAngle | period @1× | spin @1× | texture seed |
|---|---|---|---|---|---|---|---|
| Sun | 9.0 | — | — | — | — | 60 s | 101 |
| Mercury | 0.8 | 18 | 5.5° | 20° | 9 s | 40 s | 102 |
| Venus | 1.5 | 24 | 3.0° | 65° | 14 s | 55 s (retro) | 103 |
| Earth | 1.6 | 31 | 1.5° | 110° | 18 s | 12 s | 104 |
| Mars | 1.1 | 38 | 2.5° | 155° | 24 s | 12.5 s | 105 |
| Jupiter | 4.2 | 55 | 2.0° | 205° | 42 s | 6 s | 106 |
| Saturn | 3.6 | 72 | 2.5° | 255° | 60 s | 7 s | 107 |
| Uranus | 2.4 | 90 | 1.5° | 300° | 84 s | 8 s (retro) | 108 |
| Neptune | 2.3 | 108 | 2.0° | 340° | 105 s | 8 s | 109 |
| Moon | 0.45 | 3.2 from Earth | 0° | 90° | 10 s | tidally locked | 110 |

- **Moon ratio is pinned:** Moon radius = 0.28 × Earth radius; Moon orbit radius = 2.0 × Earth radius.
- Axial tilt: Earth 23.4°, Uranus 97.8°, others ≤ 26.7° (Saturn exactly 26.7°).
- **Saturn rings:** inner radius 1.35 × planet radius, outer 2.30 ×, in the planet's equatorial plane
  (hence tilted 26.7°); semi-transparent, double-sided.
- **Orbital motion is exactly circular:** `angle(t) = initialAngle + 360° × (t / period)`.
- `(retro)` = spins opposite to its orbital direction.

## 2. Time contract

- `simTime` starts at `0` on the first rendered frame and advances by `delta × speed` each frame
  (`THREE.Clock` delta; never by frame count). All orbital motion, spins, and star drift derive from `simTime`.
- Speed slider: **0.0–5.0, step 0.1, default 1.0**; readout format `"1.0×"` (one decimal, multiplication sign).
- Pause button: default playing; label `"Pause"` while playing, `"Play"` while paused.
- `speed = 0` and paused both freeze **everything** (orbits, spins, moon, star drift) — byte-identical frames.
- Star drift rate: starfield group rotates about Y at `0.002 rad/s` at 1×.
- `prefers-reduced-motion`: star drift disabled; camera flights become 0.2 s.

## 3. Textures — pinned recipes

Method for every surface: **seeded integer-hash value noise** (xorshift32-style hash; use the body's `seed`),
fBm with **4 octaves**, weights `[0.5, 0.25, 0.125, 0.0625]`, lacunarity 2. Canvas per body: **512 × 256**
(Sun 512 × 256, rings 1024 × 64). Fill in linear space; convert to sRGB texture
(`colorSpace = SRGBColorSpace`). `anisotropy = 4`, wrap `RepeatWrapping` in u.

Per-body details:

| Body | Base recipe | Palettes (hex) |
|---|---|---|
| Mercury | crater blobs: 60 dark circles r 2–10 px + fine noise | base `#8a8078`, dark `#5c554f`, light `#a89e94` |
| Venus | subtle swirl bands, 8× stretched in u | base `#e8c07a`, mid `#d3a558`, light `#f6e3b8` |
| Earth | continents = noise threshold 0.55; ice caps = abs(latitude) > 72°; baked clouds = second noise layer, alpha 0.85 where noise > 0.6; **single sphere, no separate cloud mesh** | ocean `#17335f`, land `#3d6e3a`, highland `#6b8f4e`, desert `#c2a76b`, ice `#eef2f5` |
| Mars | noise mottling, caps = abs(lat) > 80° | base `#b4633a`, dark `#8a4527`, light `#d99a6c`, caps `#f2ece6` |
| Jupiter | horizontal bands (frequency 5 in v, stretched 10× in u) + noise; Great Red Spot ellipse at 22°S, 35°–55°E, size 14 × 7 px core + 3 px penumbra | bands `#e8d5b8` `#c8a271` `#a97c50` `#f2e4cd`, spot `#b5523a` |
| Saturn | horizontal bands, 8× stretched, lower contrast | bands `#e6d2a8` `#cdb27c` `#b89a5f` |
| Uranus | near-uniform with very faint bands | base `#a8dfe0`, band `#c3eceb` |
| Neptune | faint bands + one dark spot (10 × 5 px ellipse) | base `#3f6fd8`, dark `#2a4fa8`, light `#7fa3ee` |
| Sun | granulation: high-frequency noise cells, emissive | base `#ffcf6b`, hot `#fff3c4`, cool `#e8a840`; `emissive #ffb84d` |
| Moon | grey noise + 25 crater blobs | base `#b8b4ae`, dark `#8f8b86`, light `#d8d5d0` |

Materials: `MeshStandardMaterial`, `roughness 0.95`, `metalness 0` for all bodies. A blank texture canvas
(nothing painted) is off-spec.

- **Sun glow:** exactly two additive sprites, scales `2.6 ×` and `1.8 ×` sun radius, opacities `0.35` and `0.5`,
  warm color `#ffcf8a`. No other glow geometry.
- **Lighting:** one `PointLight` at origin, color `#fff2dc`, intensity `2.0`, `decay 0`; one
  `AmbientLight` color `#223344`, intensity `0.35`. Nothing else.

## 4. Star field — pinned

- Exactly **5000** stars in ONE `THREE.Points`, distributed in a spherical shell, radius 300–900.
- Colors: 70% `#ffffff`, 20% `#cfe3ff`, 10% `#ffd9a0`; sizes: 60% in [0.6, 0.9], 30% in [1.0, 1.4], 10% in [1.6, 2.2],
  `sizeAttenuation = true`, additive blending, round sprites (soft alpha falloff).
- No twinkle, no galactic band, no nebula, no lens flares.
- Background: solid `#05070d` (`scene.background = new THREE.Color(0x05070d)`). No fog.

## 5. Camera & controls — pinned

- Perspective: `fov 45`, `near 0.5`, `far 3000`. Initial position `(0, 75, 280)`, target `(0, 0, 0)`.
- OrbitControls: `enableDamping = true`, `dampingFactor = 0.08`, `minDistance = 8`, `maxDistance = 420`,
  **panning disabled** (`enablePan = false`).
- Focus flight: **1.0 s**, cubic ease-in-out; end distance = `max(6 × body radius, 6)` except Sun = `30`;
  camera and controls target both move; after arrival the camera **follows** the body (camera + target translated
  by the body's per-frame delta; user orbit/zoom still works relative to the body).
- Click vs drag: pointer down→up with total movement **< 5 px** is a click; otherwise it is a drag (no selection).
- Clicking empty space or pressing `Esc` returns to the overview with the same 1.0 s flight to the initial pose.

## 6. HUD — pinned layout, tokens, copy

Regions: title top-left; quick-nav top-right; time controls bottom-left; orbit toggle + hint bottom-right;
info panel right side (desktop) / bottom sheet (width ≤ 700 px). Nothing else.

Design tokens (hard):

| Token | Value |
|---|---|
| panel background | `rgba(10, 14, 20, 0.72)` + `backdrop-filter: blur(8px)` |
| panel border | `1px solid rgba(148, 163, 184, 0.18)` |
| panel radius | `12px` (bottom sheet: `16px 16px 0 0`) |
| text / muted / accent | `#e6edf3` / `#8b949e` / `#67e8f9` |
| font | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` |
| title | 15px, weight 600, letter-spacing 0.14em, uppercase |
| subtitle / hints | 11.5px, muted color |
| nav buttons | 12.5px, padding 6px 10px, radius 8px, gap 6px; selected: accent border + accent text |
| spacing | 16px page padding; 12px gaps inside panels |

Exact copy (hard strings):

- Subtitle: `Interactive 3D Solar System`
- Hint line: `Drag to orbit · Scroll to zoom · Click a planet`
- Loading overlay: `ORBITAL — loading…` (fades out 300 ms after the first rendered frame)
- Orbit toggle: checkbox + label `Orbit lines`, checked by default
- Help overlay (opened by `H`, title `Shortcuts`, centered panel ~340 px, five lines exactly):
  `1–9 Focus a body` · `R Reset view` · `Space Play / pause` · `H Toggle this help` · `Esc Back to overview`
- Panel: close button `×` (`aria-label="Close information panel"`), footer button `Back to overview`
- Panel field labels (uppercase, tiny, muted): `TYPE` · `DIAMETER` · `DISTANCE FROM SUN` · `ORBITAL PERIOD` ·
  `DAY LENGTH` · `MOONS`, then one fact sentence.

Info panel content is a **hard table** (do not substitute other sources):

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

(Facts frozen as of October 2025; NASA fact sheets; moon counts per 2025 confirmations.)

Quick-nav: Sun + the 8 planets, in order, exactly 9 buttons; clicking behaves like clicking the body in 3D;
the focused body is marked (accent). The Moon is not selectable and is not in the nav.

## 7. Interaction — pinned behavior

- Hover (raycaster over Sun + 8 planets only): highlight = scale ×1.06 **and** emissive intensity ×1.8 for the
  hovered body; cursor `pointer`; floating name label offset `(+12, +12)` px from the cursor, hidden on exit.
- Click a body: camera flight (per §5) → panel opens with that body's data → nav marks it.
- Keyboard: `1`–`9` select Sun→Neptune; `R` reset; `Space` toggles play/pause **always** (buttons are activated
  with `Enter`, never `Space`); `H` toggles help; `Esc` = close help if open, else back to overview.
- All controls are real `<button>`/`<input type="range">`/`<input type="checkbox">` elements with `aria-label`s;
  focus-visible outline `2px solid #67e8f9`; the info panel is `aria-live="polite"`.
- Resize: canvas always fills viewport; no page scrollbars; HUD never overlaps itself at 375–1600 px width.

## 8. README — structure & tone (hard)

Plain factual prose. No marketing voice, no emoji, no exclamation marks. Exactly these sections, ≤ 80 lines:

1. `# ORBITAL` — one paragraph: what it is, Three.js 0.170.0 via CDN, everything procedural.
2. `## Run` — `cd` + `python3 -m http.server 8080` + URL; note: internet needed on first load (CDN).
3. `## Controls` — table: drag / scroll / click / 1–9 / R / Space / H / Esc.
4. `## Files` — one line per file.
5. `## Notes` — artistic scale (not to scale), periods compressed (real ones shown in the panel), data source
   (NASA fact sheets, October 2025).

## 9. Acceptance checklist — verify before finishing

- [ ] Served, loads with **zero** console errors/warnings; textures complete before first frame
- [ ] From the exact initial camera `(0, 75, 280)`: Sun centered, all 8 orbits fully visible with margin,
      Neptune's orbit not clipped
- [ ] At `t = 60 s @ 1×`, orbit angles match `initialAngle + 360° × (60 / period)` for Mercury and Neptune
- [ ] Scale check: Jupiter radius = 5.25 × Mercury's; Moon = 0.28 × Earth; rings 1.35–2.30 × Saturn
- [ ] Star field = 5000 points; pause/0× produce byte-identical frames (screenshot diff = 0)
- [ ] Speed slider 0.0–5.0 step 0.1, readout `"1.0×"`; Play/Pause label swaps
- [ ] Hover highlight + cursor label at +12/+12; click flies in 1.0 s and then follows the body
- [ ] Panel shows the exact table values above (spot-check Sun, Saturn, Neptune); nav marks selection
- [ ] `1–9`, `R`, `Space`, `H`, `Esc` all behave per §7; help shows the five exact lines
- [ ] 375 px: bottom sheet, zero HUD overlap; reduced-motion: no drift, 0.2 s flights
- [ ] README matches §8 (sections, tone, line budget)

## 10. Why v1 failed and what v2 fixes (for the experiment log)

V1 left these unpinned, and every run chose differently: planet/orbit radii, periods, initial angles, camera
pose, FOV, lighting, tone mapping, texture resolution/palette/noise, star count/colors/size, glow approach,
copy strings, panel values and labels. V2 pins all of them, so two on-spec builds differ only in implementation
detail — the intended remaining variance is code structure and micro-level rendering, not the product.

**Reproducibility test for v2:** build the same variant twice with this spec and compare screenshots at fixed
simulation times (`t ≈ 2 s` and `t ≈ 60 s @ 1×`, same viewport): expected mean absolute pixel difference should
collapse versus v1. If it does not, the spec still has a soft spot — report which observable drifted.
