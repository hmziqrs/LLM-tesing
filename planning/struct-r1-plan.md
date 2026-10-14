# TQ restructure plan — v1/v2 versioned separation (round 1)

Repo: `/Users/hmziq/os/LLM-tesing`, branch `master`, tree clean, **all 167 `token-quality/` files are tracked** (no .gitignore anywhere, no untracked files, no `.DS_Store`), so `git mv` is safe everywhere.
Verified: `prompt.md` = live tightened spec (v2 content, 221 lines); `prompt-v1.md` = archived v1 spec (154 lines). All 9 built apps were built from v1. `eval/` = 103 files (28 root PNGs incl. hub.png, 4 JSON, 3 MD, index.html, blind/ 29, shots/ 36, flags/ 2).

## 1. Target tree (dirs only; `*` = existing files, moved unchanged)

```
token-quality/
├── index.html                  ← REWRITTEN hub (v1 vs v2 explainer)
├── skills-lock.json            (stays)
├── .agents/                    (stays; shared by both versions)
│   └── skills/{ponytail,caveman}/
├── v1/
│   ├── prompt.md               ← from prompt-v1.md (v1 baseline spec)
│   ├── vanilla/  vanilla-2/  vanilla-3/
│   ├── ponytail/ ponytail-2/ ponytail-3/
│   ├── caveman/  caveman-2/  caveman-3/
│   └── eval/                   ← all of current eval/
│       ├── REPORT.md  AGGREGATE.md  SPEC-NOTES.md
│       ├── audit-results.json  audit-results-all.json  pixel-metrics.json  sessions.json
│       ├── index.html  hub.png  <9 apps>×{overview,saturn,mobile}.png   (28 PNGs)
│       ├── blind/   (index.html, mapping.json, app-a..i-{overview,saturn}.png = 29)
│       ├── shots/   (vanilla|ponytail|caveman × 12 = 36 PNGs)
│       └── flags/   (ponytail-2-hand.png, ponytail-2-dispatch.png)
└── v2/
    ├── prompt.md               ← from prompt.md (LIVE spec; builds pending separate approval)
    └── eval/README.md          ← NEW placeholder marking eval reserved
```
Decision: app runs live directly under each version (`/v1/vanilla-2/` ↔ future `/v2/vanilla-2/`), not under `v1/apps/` — keeps URLs symmetric with today's scheme. Decision: `v2/eval/README.md` (one line: "reserved for the v2 evaluation; populated after v2 builds are approved") instead of `.gitkeep`; no empty app dirs in v2 yet.

## 2. File-by-file mapping (everything that exists today)

| Current path (grouped; members listed where few) | New path | Notes |
|---|---|---|
| `token-quality/index.html` | unchanged path, **content rewritten** | not a move |
| `token-quality/skills-lock.json` | unchanged | shared manifest |
| `token-quality/.agents/skills/{ponytail,caveman}/` (3 files) | unchanged | shared by both versions |
| `token-quality/prompt.md` | `token-quality/v2/prompt.md` | live v2 spec |
| `token-quality/prompt-v1.md` | `token-quality/v1/prompt.md` | v1 spec, byte-identical |
| `token-quality/vanilla/` (11 files incl. `js/`) | `token-quality/v1/vanilla/` | whole dir |
| `token-quality/vanilla-2/` (6) | `token-quality/v1/vanilla-2/` | |
| `token-quality/vanilla-3/` (9) | `token-quality/v1/vanilla-3/` | |
| `token-quality/ponytail/` (4) | `token-quality/v1/ponytail/` | |
| `token-quality/ponytail-2/` (4) | `token-quality/v1/ponytail-2/` | |
| `token-quality/ponytail-3/` (4) | `token-quality/v1/ponytail-3/` | |
| `token-quality/caveman/` (9) | `token-quality/v1/caveman/` | |
| `token-quality/caveman-2/` (6) | `token-quality/v1/caveman-2/` | |
| `token-quality/caveman-3/` (4) | `token-quality/v1/caveman-3/` | |
| `token-quality/eval/` → all 103 files (`AGGREGATE.md`, `REPORT.md`, `SPEC-NOTES.md`, `audit-results.json`, `audit-results-all.json`, `pixel-metrics.json`, `sessions.json`, `index.html`, `hub.png`, 27 `*-{overview,saturn,mobile}.png`, `blind/` 29, `shots/` 36, `flags/` 2) | `token-quality/v1/eval/` (same relative layout) | one dir move; `blind/mapping.json` app names stay valid relative to v1 |
| — | `token-quality/v2/eval/README.md` | NEW |

## 3. Exact command list (run from `/Users/hmziq/os/LLM-tesing`)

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
Then (not moves): create `token-quality/v2/eval/README.md`, edit the 3 report files (item 5), rewrite `token-quality/index.html`. `mkdir` first is required — `git mv` fails if the destination parent doesn't exist. A plain `mv` is nowhere appropriate: every path is tracked and clean, so `git mv` applies 100% of the time. Note `git mv` of a directory stages each file as a rename; nothing is lost if interrupted — `git status` re-shows remaining work.

## 4. Spec / report placement decisions

- `v1/prompt.md` (from `prompt-v1.md`): byte-identical, **do not edit** — including line 7's textual mention of `vanilla/` folders under `token-quality/`. It is the historical artifact; a header banner would falsify the archive.
- `v2/prompt.md` (from `prompt.md`): no path-dependent links found inside (only the in-app file table). No edits.
- `SPEC-NOTES.md` stays in `v1/eval/` as the single copy (it documents the v1→v2 tightening rationale); the hub links to it from the v1↔v2 explainer. Do not duplicate into v2 — risk of drift.
- `REPORT.md` / `AGGREGATE.md` stay in `v1/eval/` (they describe the v1 runs only).

## 5. Cross-reference edits required inside moved files

| File (new path) | Line | Current text | Becomes |
|---|---|---|---|
| `v1/eval/REPORT.md` | 5 | ``../prompt-v1.md`` | ``../prompt.md`` |
| `v1/eval/REPORT.md` | 6 | ``../prompt.md`` (live) | ``../../v2/prompt.md`` |
| `v1/eval/REPORT.md` | 9 | ``../.agents/skills/`` | ``../../.agents/skills/`` |
| `v1/eval/AGGREGATE.md` | 3 | ``prompt-v1.md`` / ``prompt.md`` | ``../prompt.md`` / ``../../v2/prompt.md`` |
| `v1/eval/AGGREGATE.md` | 51, 53 | ``eval/flags/…`` (×2) | ``flags/…`` |
| `v1/eval/SPEC-NOTES.md` | 3–4 | "current spec is `prompt.md` … archived as `prompt-v1.md`" | "current spec is `../../v2/prompt.md` … baseline archived as `../prompt.md`" |
| `v1/eval/SPEC-NOTES.md` | 13, 34 | ``prompt.md`` | ``../../v2/prompt.md`` |
| `v1/eval/index.html` | — | only sibling `*.png` srcs | **no change needed** (verified) |
| `v1/eval/blind/index.html`, `blind/mapping.json` | — | only sibling PNGs / plain app names | **no change needed** (verified) |
| `v1/eval/audit-results-all.json`, `sessions.json` | — | absolute `http://127.0.0.1:4173/vanilla/…` URLs | **keep verbatim** — historical audit record; rewriting would falsify raw data |
| `v1/prompt.md`, all 9 apps, `v1/eval/*.png` | — | no internal cross-links | no change (verified by grep) |
| `token-quality/index.html` | 94–141 | all `eval/*`, `vanilla*`/`ponytail*`/`caveman*`, `prompt.md`, `prompt-v1.md` links | full rewrite; see item 6 |

## 6. Hub rewrite outline (`token-quality/index.html`)

1. **Header**: TOKEN·QUALITY + one-line status: "v1 (9 builds) complete and archived; v2 spec shipped, builds pending approval."
2. **What changed v1 → v2** (new table, two columns). Rows, from `v1/eval/SPEC-NOTES.md`: pinned **scale & positions** (radius/orbit/inclination/angle + seed table; Moon 0.28× Earth @ 2.0× orbit; rings 1.35–2.30×); exact **motion rates** (periods 9–105 s, `simTime` contract, star drift 0.002 rad/s, slider 0–5 step 0.1); exact **texture recipes** (seeded xorshift noise, 4 octaves, 512×256 canvases, per-body hex palettes, fixed features); pinned **star field** (5000 stars, 70/20/10 mix, shell 300–900); pinned **light/render** (point light 2.0 decay 0 + ambient, ACESFilmic 1.15, two glow sprites, no post); fixed **camera** ((0,75,280), fov 45, panning off, 1.0 s cubic flights, <5 px click rule); pinned **HUD tokens + copy** (exact strings, hover `#1e3a44`); frozen **data table** (Oct 2025 values); plus the determinism **verification checklist**. One sentence stating the point: v1 let every run choose geometry/texture/camera/HUD values, so intra-variant builds looked like different products; v2 freezes them so only implementation quality varies. Link: `v1/eval/SPEC-NOTES.md` ("full rationale").
3. **v1 — archive (complete)**: keep today's cost/quality summary table + 3 variant cards; run links become `v1/vanilla/`, `v1/vanilla-2/`, … `v1/caveman-3/`; card images `v1/eval/{vanilla,ponytail,caveman}-overview.png`; artifact row: `v1/eval/blind/`, `v1/eval/AGGREGATE.md`, `v1/eval/REPORT.md`, `v1/eval/index.html`, `v1/eval/audit-results-all.json`, `v1/prompt.md` ("v1 spec, archived").
4. **v2 — live**: link `v2/prompt.md` ("the live spec"); note "9 builds (3× vanilla/ponytail/caveman) + evaluation pending separate approval; `v2/eval/` reserved".
5. **Footer**: serving command unchanged; add "URLs are versioned: `/v1/…`, `/v2/…`".

## 7. What stays at TQ root, and why

- `.agents/skills/` — installed once, loaded by any run regardless of version; moving it would break `v1/eval/REPORT.md` line 9 and force a copy per version.
- `skills-lock.json` — manifest for those shared skills; same argument.
- `index.html` — the version hub/entry point (rewritten, same path).
- Nothing else: no root `prompt*.md` remains; no redirect stubs (decision — the experiment is local-only; see risk R1).

## 8. Commit strategy

Three commits, so rename purity is auditable:
1. `token-quality: version split — move v1 apps, eval, spec under v1/ (git mv only)` — pure moves, zero content edits; verify with `git show --stat --find-renames HEAD` (expect only `R` entries).
2. `token-quality: v2/ scaffold (live spec + reserved eval/) and fix v1/eval cross-references` — adds `v2/eval/README.md`, edits item-5 rows.
3. `token-quality: hub rewrite — v1 vs v2 version explainer with versioned links`.

## 9. Risks & gotchas

- **R1 stale URLs**: `/vanilla/`, `/eval/`, `/prompt.md` will 404. Mitigation: accepted (local experiment), hub is the entry point; optionally add one-line HTML redirect stubs later. No server restart needed (`http.server` is directory-based); hard-refresh browsers to bypass cache.
- **R2 broken relative links**: mitigated by the item-5 table; re-grep after edits: `grep -rn 'prompt-v1\|\.\./prompt\.md' token-quality/v1` should only match inside `v1/prompt.md` context.
- **R3 blind pack**: `mapping.json` names stay valid inside `v1/`; each future version gets its own `eval/blind/` — never merge packs across versions.
- **R4 raw data**: `audit-results-all.json`/`sessions.json` keep old absolute URLs on purpose (historical); document this in the hub footer if confusion arises.
- **R5 external eval tooling (outside repo, not moved by this plan)**: `/private/var/folders/3m/.../tq-eval/*.mjs` / `agg.py` / `blind.py` hardcode `.../token-quality/eval` and `http://127.0.0.1:4173/<app>/`. Before any v1 re-run they need `.../token-quality/v1/eval` and `/v1/<app>/`; v2 tooling should target `v2/eval` and `/v2/<app>/`. Keep the OUT dirs per version.
- **R6 git rename detection**: only reliable if commit 1 is moves-only — hence the 3-commit split. Also verify with `git status` that no `D`+`A` pairs appear.
- **R7 pre-existing broken links**: `.agents/skills/caveman/README.md` links `../ultracave/`, `../../README.md` — already broken (upstream layout); out of scope, leave.
- **R8 case sensitivity**: no case-only renames involved; `core.ignorecase` irrelevant.
- **R9 `eval/hub.png`** depicts the old hub — intentionally archived under `v1/eval/`; don't reuse it on the new hub (re-shoot via `hub-shot.mjs` if desired).
- **Verification commands after completion**: `curl -sI http://127.0.0.1:4173/v1/vanilla/ | head -1`, `curl -sI .../v2/prompt.md`, `curl -sI .../v1/eval/blind/` → all `200`.
