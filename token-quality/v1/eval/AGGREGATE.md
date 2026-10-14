# token-quality — 3-round aggregate report

9 apps total: every variant built 3 times from the same spec (v1, archived as `prompt-v1.md`; the live spec is `prompt.md`) with fresh subagents (same model, same agent type),
skills loaded locally. Costs from the session store; quality from a single uniform headless-Chrome audit of all 9 apps;
objective image metrics from the same screenshots. Round-1 files: `REPORT.md`. Raw data: `sessions.json`, `audit-results-all.json`, `pixel-metrics.json`.

## 1. Cost per run (USD)

| Variant | run 1 | run 2 | run 3 | mean | median | min–max | CV |
|---|---|---|---|---|---|---|---|
| vanilla | $0.4843 | $0.5861 | $0.6248 | **$0.5651** | $0.5861 | $0.4843–$0.6248 | 10% |
| ponytail | $0.1045 | $0.1706 | $0.2990 | **$0.1914** | $0.1706 | $0.1045–$0.2990 | 42% |
| caveman | $0.2284 | $0.9026 | $0.3105 | **$0.4805** | $0.3105 | $0.2284–$0.9026 | 62% |

| Variant | mean saving vs vanilla | median saving vs vanilla |
|---|---|---|
| ponytail | 66.1% | 70.9% |
| caveman | 15.0% | 47.0% |

## 2. Output tokens per run (model-produced content)

| Variant | run 1 | run 2 | run 3 | mean | CV |
|---|---|---|---|---|---|
| vanilla | 80,560 | 108,971 | 86,799 | **92,110** | 13% |
| ponytail | 26,245 | 43,377 | 43,885 | **37,836** | 22% |
| caveman | 48,313 | 164,849 | 46,760 | **86,641** | 64% |

## 3. Artifact size (code + README, lines)

| Variant | run 1 | run 2 | run 3 | mean | median | CV |
|---|---|---|---|---|---|---|
| vanilla | 2691 | 2390 | 2690 | **2590** | 2690 | 5% |
| ponytail | 1042 | 1344 | 1829 | **1405** | 1344 | 23% |
| caveman | 1938 | 2381 | 2045 | **2121** | 2045 | 9% |

## 4. Uniform audit (all 9 apps)

| App | console msgs | page errors | fps | Saturn panel | help (H) | rect collisions† | requests |
|---|---|---|---|---|---|---|---|
| vanilla | 0 | 0 | 61 | ok | ok | 1 | 12 |
| vanilla-2 | 0 | 0 | 61 | ok | ok | 0 | 17 |
| vanilla-3 | 0 | 0 | 60 | ok | ok | 0 | 10 |
| ponytail | 0 | 0 | 60 | ok | ok | 0 | 5 |
| ponytail-2 | 0 | 0 | 61 | ok | FAIL | 0 | 5 |
| ponytail-3 | 0 | 0 | 61 | ok | ok | 20 | 5 |
| caveman | 0 | 0 | 60 | ok | ok | 0 | 10 |
| caveman-2 | 0 | 0 | 60 | ok | ok | 21 | 7 |
| caveman-3 | 0 | 0 | 61 | ok | ok | 3 | 5 |


† rect collisions: geometric intersections between text rectangles at 375px. The heuristic over-counts when panels intentionally layer (bottom sheet over content behind it). All 9 mobile screenshots were reviewed visually; every layout is usable — verification note in `eval/flags/`.

Help probe note: `ponytail-2` shows FAIL in the table, but a manual re-check (`eval/flags/ponytail-2-hand.png`) confirms its help overlay opens correctly — the probe missed `position: fixed` elements. No real failures in the 9 across console, errors, panel, or help.
## 5. Objective image metrics (scene-center crop, mean of 4 timed shots per app)

| Variant | edge density ↑ | colorfulness ↑ | RMS contrast ↑ |
|---|---|---|---|
| vanilla | 0.0046 | 16.6475 | 24.5079 |
| ponytail | 0.0038 | 14.4802 | 19.1617 |
| caveman | 0.0034 | 14.1738 | 20.381 |

Metrics are descriptive proxies for visual richness — they measure pixels, not taste. Scene crop excludes the HUD.

