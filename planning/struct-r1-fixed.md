# TQ restructure plan — v1/v2 versioned separation (round 1, FIXED)

Repo `/Users/hmziq/os/LLM-tesing`, branch `master`, whole-repo tree clean. Verified against the live tree on 2026-10-14:
- `token-quality/` has exactly **167 files on disk and 167 tracked** (`find` == `git ls-files`); no untracked, no ignored, no symlinks, no `.DS_Store` (`git status --porcelain --ignored -- token-quality` empty). No `.gitignore` under `token-quality` (the repo's other projects, e.g. `test-4-nov/`, have their own — they do not affect TQ). Every `git mv` source below is tracked; destinations `v1/`, `v2/` do not exist yet (no collisions).
- `prompt.md` = live spec, 221 lines; `prompt-v1.md` = archived spec, 154 lines (both `wc -l` verified). All 9 apps were built from v1.
- `eval/` = 103 files: 36 root files (3 MD, 4 JSON: `audit-results.json`, `audit-results-all.json`, `pixel-metrics.json`, `sessions.json`; `index.html`; `hub.png`; 27 `<app>-{overview,saturn,mobile}.png`), `blind/` 29 (27 `app-a..i-{overview,saturn,mobile}.png` + `index.html` + `mapping.json`), `shots/` 36 (vanilla|ponytail|caveman × 12), `flags/` 2.
- App file counts (verified): vanilla 11 (incl. `js/`), vanilla-2 6, vanilla-3 9, ponytail 4, ponytail-2 4, ponytail-3 4, caveman 9, caveman-2 6, caveman-3 4. `.agents/`: 3 files (`ponytail/SKILL.md`, `caveman/SKILL.md`, `caveman/README.md`). Total = 3 + 57 + 103 + 4 = 167. Mapping table covers all 167; nothing missing.
- Apps contain no `../` or `eval/` references (grep clean) — all cross-version references live in the hub, `eval/*.md`, and the raw JSON.
- Server verified: `python3 -m http.server 4173 --bind 127.0.0.1 --directory /Users/hmziq/os/LLM-tesing/token-quality` (from `ps aux`); serves dynamically from TQ root (`/`, `/eval/index.html` → 200; unknown path → 404). No restart needed after moves.

## 1. Target tree

```
token-quality/
├── index.html                  ← REWRITTEN hub (v1 vs v2 explainer)
├── skills-lock.json            (stays)
├── .agents/skills/{ponytail,caveman}/  (stays; shared by both versions)
├── v1/
│   ├── prompt.md               ← from prompt-v1.md (v1 baseline spec, byte-identical)
│   ├── vanilla/ vanilla-2/ vanilla-3/ ponytail/ ponytail-2/ ponytail-3/ caveman/ caveman-2/ caveman-3/
│   └── eval/                   ← all of current eval/ (same relative layout)
│       ├── REPORT.md AGGREGATE.md SPEC-NOTES.md index.html hub.png
│       ├── audit-results.json audit-results-all.json pixel-metrics.json sessions.json
│       ├── 27 × <app>-{overview,saturn,mobile}.png
│       ├── blind/  (index.html, mapping.json, 27 app-*-{overview,saturn,mobile}.png)
│       ├── shots/  (36)      └── flags/ (2)
└── v2/
    ├── prompt.md               ← from prompt.md (LIVE spec)
    └── eval/README.md          ← NEW (one line)
```
Decisions: app runs live directly under each version (`/v1/vanilla-2/` ↔ future `/v2/vanilla-2/`), keeping today's URL pattern with a `/v1` prefix. `v2/eval/README.md` content: `Reserved for the v2 evaluation; populated after v2 builds are approved.` No empty app dirs in v2.

## 2. File-by-file mapping (all 167 files covered)

| Current path | New path | Notes |
|---|---|---|
| `index.html` | unchanged path, **content rewritten** | hub |
| `skills-lock.json` | unchanged | shared manifest |
| `.agents/skills/{ponytail,caveman}/` (3 files) | unchanged | shared |
| `prompt.md` | `v2/prompt.md` | live v2 spec |
| `prompt-v1.md` | `v1/prompt.md` | v1 spec, byte-identical |
| `vanilla/` (11) `vanilla-2/` (6) `vanilla-3/` (9) `ponytail/` (4) `ponytail-2/` (4) `ponytail-3/` (4) `caveman/` (9) `caveman-2/` (6) `caveman-3/` (4) | `v1/<same name>/` | 9 whole-dir moves |
| `eval/` (103: 3 MD, 4 JSON, `index.html`, `hub.png`, 27 root PNGs, `blind/` 29, `shots/` 36, `flags/` 2) | `v1/eval/` | one dir move, layout unchanged |
| — | `v2/eval/README.md` | NEW |

## 3. Exact commands (run from `/Users/hmziq/os/LLM-tesing`)

```sh
mkdir -p token-quality/v1 token-quality/v2/eval
git mv token-quality/vanilla      token-quality/v1/vanilla
git mv token-quality/vanilla-2    token-quality/v1/vanilla-2
git mv token-quality/vanilla-3    token-quality/v1/vanilla-3
git mv token-quality/ponytail     token-quality/v1/ponytail
git mv token-quality/ponytail-2   token-quality/v1/ponytail-2
git mv token-quality/ponytail-3   token-quality/v1/ponytail-3
git mv token-quality/caveman      token-quality/v1/caveman
git mv token-quality/caveman-2    token-quality/v1/caveman-2
git mv token-quality/caveman-3    token-quality/v1/caveman-3
git mv token-quality/eval         token-quality/v1/eval
git mv token-quality/prompt-v1.md token-quality/v1/prompt.md
git mv token-quality/prompt.md    token-quality/v2/prompt.md
```
`mkdir` first is required (git mv fails if the destination parent is missing); the empty `v2/eval/` is invisible to git until the README lands in commit 2. Commit 1 must contain only these 12 moves.

## 4. Cross-reference edits (file → line → from → to; all line numbers verified in current files)

| File (new path) | Line | Current | Becomes |
|---|---|---|---|
| `v1/eval/REPORT.md` | 5 | ``../prompt-v1.md`` | ``../prompt.md`` |
| `v1/eval/REPORT.md` | 6 | ``../prompt.md`` (live) | ``../../v2/prompt.md`` |
| `v1/eval/REPORT.md` | 9 | ``../.agents/skills/`` | ``../../.agents/skills/`` |
| `v1/eval/AGGREGATE.md` | 3 | `archived as “prompt-v1.md”; the live spec is “prompt.md”` | `archived as “../prompt.md”; the live spec is “../../v2/prompt.md”` |
| `v1/eval/AGGREGATE.md` | 51 | ``eval/flags/`` | ``flags/`` |
| `v1/eval/AGGREGATE.md` | 53 | ``eval/flags/ponytail-2-hand.png`` | ``flags/ponytail-2-hand.png`` |
| `v1/eval/SPEC-NOTES.md` | 3–4 | “current spec is `prompt.md` … archived as `prompt-v1.md`” | “current spec is `../../v2/prompt.md` … archived as `../prompt.md`” |
| `v1/eval/SPEC-NOTES.md` | 13 | ``prompt.md`` | ``../../v2/prompt.md`` |
| `v1/eval/SPEC-NOTES.md` | 34 | ``prompt.md`` | ``../../v2/prompt.md`` |

**Verified no-change** (checked line by line): `v1/eval/index.html` (only sibling `*.png` srcs), `v1/eval/blind/index.html` (only sibling `app-*-{overview,saturn}.png`), `blind/mapping.json` (plain app names, no paths), `v1/eval/REPORT.md` lines 50/85–86 (sibling `index.html`, PNG names), `AGGREGATE.md` line 5 (sibling JSON names), `v1/prompt.md` (no links; line 7's textual `vanilla/ … under token-quality/` is the historical artifact — do not edit), `v2/prompt.md` (no path-dependent links), all 9 apps (no cross-links).
**Deliberately NOT rewritten** (raw historical records): `v1/eval/audit-results.json` (42 absolute `http://127.0.0.1:4173/<app>/…` URLs) and `v1/eval/audit-results-all.json` (96) keep old URLs — rewriting raw audit output would falsify it. `sessions.json` (cost/token numbers only) and `pixel-metrics.json` (metrics only) contain no paths at all. [Draft error fixed: draft claimed `sessions.json` holds URLs — it does not.]

## 5. Hub rewrite spec (`token-quality/index.html`)

Complete current-link inventory (verified) and replacements — every link/path at root level:

| Today (line) | Becomes |
|---|---|
| `eval/vanilla-overview.png` / `eval/ponytail-overview.png` / `eval/caveman-overview.png` img srcs (94, 107, 120) | `v1/eval/…-overview.png` |
| 9 run links `vanilla/`…`caveman-3/` (99–101, 112–114, 125–127) | `v1/vanilla/`…`v1/caveman-3/` |
| `eval/blind/` (134) | `v1/eval/blind/` |
| `eval/AGGREGATE.md` (135) | `v1/eval/AGGREGATE.md` |
| `eval/REPORT.md` (136) | `v1/eval/REPORT.md` |
| `eval/index.html` (137) | `v1/eval/index.html` |
| `eval/audit-results-all.json` (138) | `v1/eval/audit-results-all.json` |
| `prompt.md` (139) | `v2/prompt.md` (label: “live spec (v2)”) |
| `prompt-v1.md` (140) | `v1/prompt.md` (label: “v1 spec, archived”) |
| footer text ``eval/AGGREGATE.md`` (146) | ``v1/eval/AGGREGATE.md`` |
| text `.agents/skills/` (67) | unchanged (still true) |
| — | NEW link `v1/eval/SPEC-NOTES.md` (“full v1→v2 rationale”) |

Content outline:
1. Header: TOKEN·QUALITY + status line “v1 (9 builds) complete and archived; v2 spec shipped, builds pending approval.”
2. **What changed v1 → v2** table, sourced from the verified content of `v1/eval/SPEC-NOTES.md` (“What v1 left unpinned” + “What v2 pins”): scale & positions (seed table, Moon 0.28× @ 2.0× orbit, rings 1.35–2.30×); motion (periods 9–105 s, `simTime`, star drift 0.002 rad/s, slider 0–5 step 0.1); textures (xorshift noise, 4 octaves, 512×256, per-body palettes, fixed features); space look (5000 stars, 70/20/10, shell 300–900, bg `#05070d`); light/render (point 2.0 decay 0 + ambient, ACESFilmic 1.15, two glow sprites, no post); camera ((0,75,280), fov 45, panning off, 1.0 s cubic flights, <5 px click); HUD copy + frozen Oct-2025 data; determinism checklist. One sentence: v1 let each run choose geometry/texture/camera/HUD values, so intra-variant builds looked like different products; v2 freezes them so only implementation quality varies. This satisfies the transparency requirement; SPEC-NOTES stays the single source of truth (no duplication into v2).
3. **v1 — archive (complete)**: today's summary table + 3 variant cards, links per table above.
4. **v2 — live**: `v2/prompt.md` link; note “9 builds (3× each variant) + evaluation pending separate approval; `v2/eval/` reserved.”
5. Footer: keep serving command; add “URLs are versioned: `/v1/…`, `/v2/…`; old unversioned URLs (`/vanilla/`, `/eval/`, `/prompt.md`) are gone”; document the old→new mapping (addresses R4).

## 6. What stays at TQ root, and why
`.agents/skills/` (shared, moving it would break `v1/eval/REPORT.md` line 9), `skills-lock.json` (its manifest), `index.html` (rewritten hub). Nothing else: no root `prompt*.md` remains.

## 7. Old URLs and server
After the moves these will 404: `/vanilla/`…`/caveman-3/` (9), `/eval/` and everything under it, `/prompt.md`, `/prompt-v1.md`. **Decision (recommended): accept the 404s; do not add redirect stubs** — the experiment is local-only, the hub (`/`) is the entry point and documents the old→new mapping, and 12 stubs (9 apps + `eval` + 2 prompts) would add root clutter for a case only old bookmarks/tabs hit. If stubs are ever wanted, each is a one-line HTML meta-refresh at the old path; not needed now. Server: `http.server` resolves paths per-request from TQ root — no restart; hard-refresh browsers after the rewrite. New canonical URLs: `/`, `/v1/…`, `/v2/prompt.md`.

## 8. Commits (3, so rename purity is auditable)
1. `token-quality: version split — move v1 apps, eval, spec under v1/ (git mv only)` — the 12 moves, zero content edits.
2. `token-quality: v2/ scaffold (live spec + reserved eval/) and fix v1/eval cross-references` — adds `v2/eval/README.md`, applies §4 edits.
3. `token-quality: hub rewrite — v1 vs v2 version explainer with versioned links`.

## 9. Risks & gotchas
- **R1 stale URLs**: §7 — accepted, documented in hub footer.
- **R2 broken relative links**: fixed by §4. Post-edit check: `grep -rn 'prompt-v1' token-quality` → **0 matches**; `grep -rn '\.\./prompt\.md' token-quality` → matches only in `v1/eval/{REPORT,AGGREGATE,SPEC-NOTES}.md` as the intended v1-baseline backlink (the draft's expected “only inside v1/prompt.md” was wrong — nothing in `v1/prompt.md` mentions prompt files).
- **R3 blind pack**: `mapping.json` names stay valid inside `v1/`; one pack per version, never merged.
- **R4 raw data**: `audit-results.json` + `audit-results-all.json` keep old absolute URLs on purpose (historical); hub footer documents this.
- **R5 external eval tooling** (outside repo, not moved; verified): `eval.mjs`, `eval-all.mjs`, `metric-shots.mjs`, `overlap-probe.mjs`, `flagcheck.mjs`, `hub-shot.mjs`, `blind.py`, `agg.py` under `/private/var/folders/3m/.../tq-eval/` hardcode `token-quality/eval` and `http://127.0.0.1:4173/<app>/`. Before any v1 re-run they need `token-quality/v1/eval` and `/v1/<app>/`; v2 tooling targets `v2/eval` + `/v2/<app>/`. Keep OUT dirs per version.
- **R6 rename detection**: commit 1 must be moves-only; verify `git show --stat --find-renames HEAD` shows only `R` entries, no `D`+`A` pairs.
- **R7 pre-existing broken skill links** (out of scope, leave): `.agents/skills/caveman/README.md` lines 67–68 → `../ultracave/`, `../megacave/`, `../../README.md` all currently broken (draft listed only two; there are three).
- **R8 case sensitivity**: no case-only renames; irrelevant.
- **R9 `eval/hub.png`** depicts the old hub — intentionally archived as `v1/eval/hub.png`; do not reuse on the new hub (re-shoot via `hub-shot.mjs` if wanted).

## 10. Verification after execution
```sh
git status --porcelain                                   # clean; no D/A pairs unexplained
git show --stat --find-renames HEAD                      # commit 1: R entries only
find token-quality -type f | wc -l                       # 168 (167 + v2/eval/README.md)
grep -rn 'prompt-v1' token-quality                       # 0 matches
curl -sI http://127.0.0.1:4173/                          | head -1   # 200 (hub)
curl -sI http://127.0.0.1:4173/v1/vanilla/               | head -1   # 200
curl -sI http://127.0.0.1:4173/v2/prompt.md              | head -1   # 200
curl -sI http://127.0.0.1:4173/v1/eval/blind/            | head -1   # 200
curl -sI http://127.0.0.1:4173/vanilla/                  | head -1   # 404 (expected)
```
