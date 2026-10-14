# token-quality — experiment report

**Question:** how much do the `ponytail` and `caveman` tokens skills save, and what do they cost in output quality?

**Method:** one identical, detailed spec (`../prompt.md`, archived as the v1 baseline; the live spec is now
`../../v2/prompt.md` — "ORBITAL", an interactive 3D solar system).
Three subagents, same agent type, same model (`deepseek-v4.1-flash`), launched in parallel, one per folder:

| Variant | Skill loaded locally from `../../.agents/skills/` |
|---|---|
| `vanilla/` | none (explicitly forbidden) |
| `ponytail/` | `ponytail` (dietrichgebert/ponytail) |
| `caveman/` | `caveman` (juliusbrussee/caveman) |

Measured from OpenCode's session DB (`session_v2`, child sessions of the orchestrator), plus an independent
uniform audit: each app served via `python3 -m http.server` and driven through the same headless-Chrome pass
(load → console check → screenshot → Saturn focus via quick-nav → panel check → help overlay → 375px mobile).

## Cost / tokens (per whole subagent run)

| Variant | Input | Output | Reasoning | Cache read | **Cost** | vs vanilla |
|---|---|---|---|---|---|---|
| vanilla | 1,694,277 | 80,560 | 155,692 | 29,463,808 | **$0.4843** | — |
| caveman | 616,764 | 48,313 | 110,527 | 13,538,944 | **$0.2284** | **−52.8%** |
| ponytail | 139,773 | 26,245 | 96,053 | 3,388,416 | **$0.1045** | **−78.4%** |

Output tokens (what the model actually produced, incl. file contents + chat): vanilla 80.6k, caveman 48.3k (−40%),
ponytail 26.2k (−67%). Ponytail vs caveman: ponytail is a further −54% in cost.

## Artifact size

| Variant | Lines | Files | Code bytes | Reply size (final message) |
|---|---|---|---|---|
| vanilla | 2691 | 11 (modular js/) | 74.1 KB | long, structured |
| caveman | 1938 | 9 (modular js/) | 54.3 KB | terse, fact-dense |
| ponytail | 1042 | 4 (html/css/one main.js/README) | 35.9 KB | medium, names its deliberate skips |

## Quality audit — all three, same checks

- ✅ 0 console messages, 0 page errors in every variant (load + full interaction pass)
- ✅ 60 fps (headless vsync cap) in all three
- ✅ Only local files + pinned `three@0.170.0` jsDelivr requests; no favicon 404 (inline SVG favicon present)
- ✅ All 9 quick-nav targets work; Saturn focus + info panel opens with correct real data in all three
- ✅ Help overlay (keyboard `H`) works; Esc returns to overview in all three
- ✅ Full feature parity in code: OrbitControls, raycaster hover, aria-live panel, `prefers-reduced-motion`,
  keydown shortcuts, range slider, Points starfield, RingGeometry, favicon — present in all three
- ✅ Mobile 375px: no real overlap in any variant (vanilla had a ≤2px flush contact between the bottom
  slider bar and the open sheet edge — cosmetic, not functional; verified by a dedicated collision probe)

## Visual findings (screenshots in this folder, contact sheet: `index.html`)

- **vanilla** — richest result: granulated sun with spots, strongest planet textures up close
  (Jupiter/Saturn bands, Uranus), most "designed" panel, best mobile nav (3×3 grid), most current data
  (Saturn: 274 moons). Cost: $0.48.
- **caveman** — visually excellent, arguably the best composition: rich orange sun, elegant layered
  Saturn rings, clean panel with grab-handle sheet on mobile. Nits: nav row clips at the right edge on
  mobile (scrollable), 146 moons (older figure), touch of HUD occlusion on small screens. Cost: $0.23.
- **ponytail** — fully functional and clean, but the least polished: Saturn renders pale/over-exposed
  with wire-thin ring loops, quick-nav wraps to 2 rows even at 1600px and 5 rows on mobile, HUD eats
  more of the small screen. It ships every required feature and is honest about its skipped polish. Cost: $0.10.

## What each skill actually did

- **caveman** compressed *communication*: no filler, no chit-chat between tool calls, terse status lines —
  and correctly left all *persisted* text (code, comments, README) in plain professional prose. It did not
  shrink the codebase (1938 lines, more than ponytail's); the ~53% cost saving comes from disciplined output.
- **ponytail** compressed *solution size*: 1042 lines (−61% vs vanilla), fewest turns, minimal but sufficient
  verification. The ~78% cost saving comes from both less code and fewer verification loops. The trade-off is
  the most visible: shallowest polish.
- **vanilla** (no skill) did the most work: longest context growth, most verification passes (its own
  CDP labs), richest artifact. It also spent the most tokens on chatter; its cost is both "more done" and
  "less economical".

## Caveats

- One task, one run per arm, one model — descriptive, not a controlled study.
- Self-verification depth differed by choice: vanilla & caveman built their own headless-Chrome rigs;
  ponytail used the in-harness browser, whose tab rendered hidden, so its live visual verification was
  partial (it reported that risk honestly). The independent audit above covers what it missed — its app
  does work.
- Cost is dominated by cache reads across turns, so fewer turns (ponytail) pays off asymmetrically.
- The two skills are orthogonal: caveman shrinks chat, ponytail shrinks code. Untested combination
  (caveman+ponytail) is the obvious follow-up.

**Artifacts:** `vanilla-overview.png`, `ponytail-overview.png`, `caveman-overview.png`,
`*-saturn.png`, `*-mobile.png`, `audit-results.json` (raw audit output).
