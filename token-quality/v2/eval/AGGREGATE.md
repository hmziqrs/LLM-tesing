# token-quality — v2 aggregate report (reproducibility round)

Nine v2 builds (3 variants x 3 rounds) from the pinned spec `v2/prompt.md`, launched in 6+3 waves.
Costs from the session store; quality from the uniform headless-Chrome audit; reproducibility from the
pause-anchored capture protocol (freeze gate = decoded-pixel diff 0; primary gate = v2 cross-run MAE <= 25%
of the protocol-matched v1-recapture). Raw data: `sessions.json`, `audit-results-all.json`, `pixel-metrics.json`,
`reproducibility.json`, `capture-results.json`.

## 1. Cost per run (USD)

| Variant | run 1 | run 2 | run 3 | mean | median | min-max | CV |
|---|---|---|---|---|---|---|---|
| vanilla | $0.2202 | $0.1867 | $0.2789 | **$0.2286** | $0.2202 | $0.1867-$0.2789 | 17% |
| ponytail | $0.1586 | $0.1121 | $0.1681 | **$0.1463** | $0.1586 | $0.1121-$0.1681 | 17% |
| caveman | $0.3099 | $0.1606 | $0.1345 | **$0.2017** | $0.1606 | $0.1345-$0.3099 | 38% |

| Variant | mean saving vs vanilla |
|---|---|
| ponytail | 36.0% |
| caveman | 11.8% |

## 2. Output tokens per run

| Variant | run 1 | run 2 | run 3 | mean | CV |
|---|---|---|---|---|---|
| vanilla | 56,614 | 41,274 | 52,324 | **50,071** | 13% |
| ponytail | 45,499 | 26,428 | 43,360 | **38,429** | 22% |
| caveman | 95,937 | 47,527 | 43,237 | **62,234** | 38% |

## 3. Artifact size (code + README, lines)

| Variant | run 1 | run 2 | run 3 | mean | CV |
|---|---|---|---|---|---|
| vanilla | 1538 | 1857 | 1782 | **1726** | 8% |
| ponytail | 1071 | 872 | 1362 | **1102** | 18% |
| caveman | 1888 | 1706 | 1550 | **1715** | 8% |

## 4. Uniform audit (all 9 apps)

| App | console msgs | page errors | fps | Saturn panel | help (H) | rect collisions* | requests |
|---|---|---|---|---|---|---|---|
| vanilla | 0 | 0 | 51 | ok | ok | 0 | 6 |
| vanilla-2 | 0 | 0 | 61 | ok | ok | 1 | 7 |
| vanilla-3 | 0 | 0 | 12 | ok | ok | 0 | 7 |
| ponytail | 0 | 0 | 60 | ok | ok | 1 | 5 |
| ponytail-2 | 0 | 0 | 16 | ok | ok | 1 | 5 |
| ponytail-3 | 0 | 0 | 61 | ok | ok | 17 | 5 |
| caveman | 0 | 0 | 15 | ok | ok | 0 | 5 |
| caveman-2 | 0 | 0 | 60 | ok | ok | 0 | 7 |
| caveman-3 | 0 | 0 | 16 | ok | ok | 0 | 5 |

* geometric text-rectangle intersections at 375px; over-counts intentional layering. Screenshots are the visual ground truth.

## 5. Image metrics (paused checkpoints; scene-center crop)

| Variant | edge density | colorfulness | RMS contrast |
|---|---|---|---|
| vanilla | 0.0033 | 15.616 | 15.914 |
| ponytail | 0.0024 | 16.2476 | 15.0896 |
| caveman | 0.0026 | 15.9099 | 15.0206 |

Note: `_std` in `pixel-metrics.json` now measures pause-phase spread across the four checkpoint shots, not timed sampling.

## 6. Cross-run reproducibility

**Freeze gate (decoded-pixel, hard):** PASS

| App | p1 maxAbsDiff | p2 maxAbsDiff | pass |
|---|---|---|---|
| vanilla | 0 | 0 | True |
| vanilla-2 | 0 | 0 | True |
| vanilla-3 | 0 | 0 | True |
| ponytail | 0 | 0 | True |
| ponytail-2 | 0 | 0 | True |
| ponytail-3 | 0 | 0 | True |
| caveman | 0 | 0 | True |
| caveman-2 | 0 | 0 | True |
| caveman-3 | 0 | 0 | True |

**Primary gate (v2 cross-run MAE vs protocol-matched v1-recapture; target ratio <= 0.25):**

| Variant | p1 centerMAE ratio | p1 hudMAE ratio | p2 centerMAE ratio | p2 hudMAE ratio | gate p1 | gate p2 | excluded p2 apps |
|---|---|---|---|---|---|---|---|
| vanilla | 0.1526 | 0.3285 | 0.1419 | 0.2598 | False | False | vanilla-3 |
| ponytail | 0.1297 | 0.3244 | 0.1992 | 0.3236 | False | False | - |
| caveman | 0.0725 | 0.4317 | 0.0923 | 0.4274 | False | False | - |

## 7. v1 vs v2 comparison (per-variant means)

| Variant | v1 cost | v2 cost | v1 output tok | v2 output tok | v1 lines | v2 lines | v1 edge | v2 edge | v1 color | v2 color |
|---|---|---|---|---|---|---|---|---|---|---|
| vanilla | $0.5651 | $0.2286 | 92,110 | 50,071 | 2590 | 1726 | 0.0046 | 0.0033 | 16.6475 | 15.616 |
| ponytail | $0.1914 | $0.1463 | 37,836 | 38,429 | 1405 | 1102 | 0.0038 | 0.0024 | 14.4802 | 16.2476 |
| caveman | $0.4805 | $0.2017 | 86,641 | 62,234 | 2121 | 1715 | 0.0034 | 0.0026 | 14.1738 | 15.9099 |

Caveat: v1 image metrics were sampled at 4 timed shots; v2 at 4 paused checkpoints. Only means are compared, never `_std`.

