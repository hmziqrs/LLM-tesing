# Spec design notes (experiment log — not agent-facing)

The current spec is `../../v2/prompt.md`. The baseline spec used for the first 9 runs (3 variants × 3 rounds) is
archived as `../prompt.md`. This note records why the spec was tightened and what to measure next.

## What v1 left unpinned (observed variance across the 9 runs)

Every run made different choices for: planet/orbit radii, orbital periods, initial angles, camera pose and FOV,
lighting and tone mapping, texture resolution/palette/noise, star count/colors/sizes, glow approach, HUD copy
strings, info-panel values and labels. Result: even within one variant, the three builds looked like three
different products (different Saturn renderings in all three ponytail rounds; different layouts across vanilla).

## What v2 pins (all now hard requirements in `../../v2/prompt.md`)

| Area | Pinned to |
|---|---|
| Scale & positions | radius / orbit / inclination / initial angle / texture-seed table; Moon 0.28× Earth at 2.0× Earth-radius orbit; ring span 1.35–2.30×; Moon/Earth ratio checks |
| Motion | exact periods & spins at 1× (9 s–105 s), `simTime` contract, star drift 0.002 rad/s, freeze-at-zero rule, slider 0–5 step 0.1, retrograde marks |
| Textures | seeded xorshift value noise, 4 octaves, fixed weights; 512×256 canvases; per-body hex palettes; fixed features (Earth caps/clouds, Jupiter spot position & size, Neptune spot) |
| Space look | exactly 5000 stars, color mix 70/20/10, size tiers, shell 300–900; bg `#05070d`; no nebula/twinkle |
| Light & render | point light (2.0, decay 0) + ambient; no post-processing; ACESFilmic exposure 1.15; two fixed glow sprites |
| Camera | exact pose (0, 75, 280), fov 45, damping, panning off, focus distance rule, 1.0 s cubic flights, follow semantics, <5 px click rule |
| Text & data | exact HUD copy strings; frozen info-panel data table (Oct 2025); README sections + tone + line budget |
| Verification | determinism checklist: angle formula at t=60 s, byte-identical pause frames, scale spot-checks |

## Known remaining soft spots

- Noise character still depends on each implementation's hash details; expect macro-identical, not pixel-identical, builds.
- Glow sprite interpretation (size vs radius) is now explicit (30×30 / 21×21 world units) to avoid ambiguity.
- Hover highlight uses a concrete emissive color (`#1e3a44`) so "emissive boost" cannot no-op on black emissive.

## Reproducibility test for the next round

Build the same variant twice from `../../v2/prompt.md` and compare screenshots at fixed simulation times (t ≈ 2 s and
t ≈ 60 s at 1×, same viewport, no interaction): the mean absolute pixel difference should collapse relative to
v1's cross-run variance. If some observable still drifts, name it and tighten that line only.
