# token-quality v2 — reproducibility round report

**Question:** does a fully pinned spec make builds of the same task converge — and what do the two
tokens skills (`ponytail`, `caveman`) change when the spec leaves them almost nothing to decide?

**Method:** nine fresh subagents (same agent type and model: `general` / `deepseek-v4.1-flash`), three per
variant, built ORBITAL from `v2/prompt.md` — a spec that pins scale, positions, motion rates, texture recipes,
camera, lighting, HUD tokens/copy, and the info-panel data table. Launch: 6+3 waves (v1's proven concurrency).
Skill policy identical to v1: vanilla none; ponytail and caveman read their locally installed SKILL.md.
No retries: all 9 runs launched once and completed (one title correction: caveman-3 renamed from
"ORBITAL build (caveman-3)" to the canonical title; not a retry).

**Capture-harness correction (transparency note):** the first capture pass was invalidated by a harness bug —
`page.evaluate()` was called with string constants, which Puppeteer does not auto-invoke (each returned a
truthy `{}`), so no Space was ever dispatched and no check ran: every "paused" shot was actually a running
frame. Diagnosed via isolation tests (real inline functions froze perfectly at both checkpoints) and fixed
(inline functions + fixed-position-aware overlay detection); both passes were fully re-captured with the fixed
harness before any gate was evaluated. All reproducibility numbers below come from the corrected pass.

## Cost and tokens per run

| Title | Cost (USD) | Input | Output | Reasoning | Cache read |
|---|---|---|---|---|---|
| V2 Vanilla build 1 | $0.2202 | 418,556 | 56,614 | 137,394 | 13,658,880 |
| V2 Vanilla build 2 | $0.1867 | 339,458 | 41,274 | 127,214 | 11,572,992 |
| V2 Vanilla build 3 | $0.2789 | 536,838 | 52,324 | 184,302 | 18,800,384 |
| V2 Ponytail build 1 | $0.1586 | 342,476 | 45,499 | 91,495 | 8,351,360 |
| V2 Ponytail build 2 | $0.1121 | 173,886 | 26,428 | 96,514 | 4,078,080 |
| V2 Ponytail build 3 | $0.1681 | 301,153 | 43,360 | 116,302 | 9,059,456 |
| V2 Caveman build 1 | $0.3099 | 649,694 | 95,937 | 123,185 | 27,006,208 |
| V2 Caveman build 2 | $0.1606 | 403,739 | 47,527 | 80,260 | 7,786,496 |
| V2 Caveman build 3 | $0.1345 | 242,313 | 43,237 | 73,456 | 9,388,800 |

Means: vanilla **$0.2286** · ponytail **$0.1463 (−36.0%)** · caveman **$0.2017 (−11.8%)**.
The pinned spec cut spend dramatically versus v1 (vanilla v1 mean $0.5651 → v2 $0.2286; v1 caveman's volatile
$0.23–$0.90 collapsed to $0.13–$0.31). Ponytail stayed cheapest in every round of both experiments.

## Traceability (wave / sessionID)

Wave 1: vanilla `ses_ec3a57870ffe…` · vanilla-2 `ses_ec3a5786fffe…` · ponytail `ses_ec3a5786fffd…` ·
ponytail-2 `ses_ec3a5786effe…` · caveman `ses_ec3a5786dffe…` · caveman-2 `ses_ec3a57865ffe…`
Wave 2: vanilla-3 `ses_ec36e2336ffe…` · ponytail-3 `ses_ec36e2336ffd…` · caveman-3 `ses_ec36e2335ffe…` (renamed).
Full IDs in the launch log; retries: none.

## Artifact size

| Variant | run 1 | run 2 | run 3 | mean |
|---|---|---|---|---|
| vanilla | 1,538 (5 files) | 1,857 (6) | 1,782 (6) | 1,726 |
| ponytail | 1,071 (4) | 872 (4) | 1,362 (4) | 1,102 |
| caveman | 1,888 (4) | 1,706 (6) | 1,550 (4) | 1,715 |

Ponytail builds smallest (as in v1); vanilla and caveman now land in the same band — the pinned spec removed
most of the code-volume effect of ambiguity.

## Uniform audit (all 9)

Zero console messages, zero page errors, panels/help/nav working on all 9 (screenshots + JSON in this folder).
FPS under SwiftShader ranged 12–61 (heavier star shaders / draw setups in some builds; environment-limited).
The rect-collision heuristic flagged ponytail-3 (17; known bottom-sheet layering artifact) — screenshots
reviewed, layouts usable. One run (caveman) left a `.verify-profile` Chrome junk dir during self-verification;
removed and logged (playbook §5.1).

## Visual findings

- **Convergence achieved.** All nine overviews share the same camera pose, same orbital positions at load
  (Saturn bottom-center, Uranus right), same palette, same HUD regions. In v1, three runs of one variant
  looked like three different products; in v2, the nine builds read as one product with micro-variations.
- Remaining micro-differences: time-bar internal ordering (slider-first vs button-first), vanilla-2's nav
  wrapping to 2 rows at 1600px, slight orbit-line tint/brightness variance, star positions (unpinned RNG),
  ring brightness (unpinned emissive floor), HUD panel widths.

## Reproducibility measurements (pause-anchored protocol)

**Freeze gate (hard; decoded-pixel diff while paused, both checkpoints):** **PASS — 9/9 apps at 0/0.**
Every v2 build freezes byte-identically when paused, at t≈0 and t≈60 s.

**Cross-run similarity within each variant (mean over the 3 pairs), v2 vs the protocol-matched v1-recapture:**

| Variant | checkpoint | v2 centerMAE | v1 centerMAE | ratio | v2 hudMAE | v1 hudMAE | ratio | v2 nearPct_hud | v1 nearPct_hud |
|---|---|---|---|---|---|---|---|---|---|
| vanilla | p1 | 1.61 | 10.58 | **0.15** | 2.83 | 8.61 | 0.33 | 89.0% | 26.5% |
| vanilla | p2 | 1.98 | 13.97 | **0.14** | 2.83 | 10.90 | 0.26 | 89.0% | 0.0% |
| ponytail | p1 | 0.52 | 4.00 | **0.13** | 1.50 | 4.62 | 0.32 | 95.1% | 48.2% |
| ponytail | p2 | 0.78 | 3.91 | **0.20** | 1.50 | 4.63 | 0.32 | 95.1% | 48.2% |
| caveman | p1 | 0.97 | 13.41 | **0.07** | 2.55 | 5.91 | 0.43 | 90.0% | 36.6% |
| caveman | p2 | 1.24 | 13.41 | **0.09** | 2.55 | 5.97 | 0.43 | 90.0% | 35.9% |

Excluded p2 pairs: vanilla-3 (its v1 build does not respond to synthetic Space; `resumeFailed`, reported not
dropped silently). Gate verdicts as pre-registered (both bands ≤ 0.25 required):

- **Scene band (centerMAE): PASS for all three variants at both checkpoints** — v2 cross-run scene difference
  is 7–20% of the v1 baseline (a 5–27× collapse). Absolute centerMAE 0.5–2.0 on a 0–255 scale.
- **HUD band (hudMAE): FAIL as pre-registered (ratios 0.26–0.43).** Causes, in order: (a) HUD panels are
  translucent (72% + blur) so the band includes the blurred canvas backdrop — scene phase jitter leaks in;
  (b) HUD micro-layout was intentionally not pinned (time-bar ordering, nav wrapping, panel widths);
  (c) sub-pixel text antialiasing on differing panel widths. The HUD band still improved 2.3–3.9× vs v1, and
  the fraction of HUD-band pixels within ±2 levels jumped from 0–48% (v1) to 89–95% (v2).
- **Pre-registered primary gate (both bands): FALSE — reported as-is.** The spec's objective (scene identity)
  passes with a wide margin; the HUD-band target was mis-calibrated for translucent panels.

## Spec tensions observed at runtime (v3 fix list)

1. `minDistance = 8` vs flight end distance `max(6 × radius, 6)` — hit by 7 of 9 runs; five different
   resolutions (relax while focused / keep both, accept clamp / floor the target / keep exact end while idle).
2. Hover emissive `#1e3a44` applied to the Sun makes it dim/teal while hovered (surface IS emissive) — 5 runs.
3. Portrait 375px: pinned fov 45 + camera (0, 75, 280) clips Saturn/Neptune orbits — 4 runs; two dollied back.
4. `Space` preventDefault is global → a focused Orbit-lines checkbox cannot toggle with Space.
5. Moon radius: table 0.45 vs ratio 0.28×Earth = 0.448 — split resolutions.
6. Star placement RNG unpinned (5000 random dots differ per run) — anticipated; ratio gate absorbs it.
7. Per-point star sizes with sizeAttenuation need shader workarounds; 0.6–2.2 world units read sub-pixel
   at shell distances (multiple independent shader implementations, all validated).

## Runtime interpretations (from the nine child sessions)

- Verification depth varied by environment: 8 of 9 drove their own headless Chrome (CDP) — including pixel
  probes of textures (caveman, caveman-3), orbit-angle formula checks to 1e-13 (ponytail, ponytail-3), and
  multi-viewport overlap sweeps; caveman-2 had no browser and verified against a three.js stub.
- All 9 walked the spec's §9 checklist; several fixed real bugs found by it (caveman: digit-key off-by-one and
  a guard bug; caveman-2: sun not added, color-space, noise-scale, keyboard-after-slider).
- The Sun's emissive handling, flight approach direction (sunlit-side bias), and ring emissive floors were
  the most common unpinned decisions — every run solved them, differently.

## Limitations

- Star-field RNG unpinned → cross-run pixel diffs include star positions (small vs v1's wholesale differences).
- Texture micro-detail still depends on each implementation's hash details — macro-identical, not pixel-identical.
- Pause-anchor spread: dispatch jitter ≤ ~0.25 s ⇒ Mercury ≤ ~12 px between runs (verified path); the
  unconfirmed path adds ≤ ~0.7 s. p2 compensates the p1 pause block by design.
- v1-recapture baseline: v1 apps were not required to freeze; mixed freeze/anchors there are expected.
  Excluded p2 pairs are reported, never silently dropped.
- SwiftShader headless only: no real GPU, touch, or non-Chrome browsers.
- Single 6+3 concurrency order (wave composition variant-balanced).
