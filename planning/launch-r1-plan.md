# v2 launch plan — 9 runs (vanilla/ponytail/caveman × 3) from the pinned ORBITAL spec

Executed AFTER the struct-r2-fixed restructure (3 commits on `token-quality`). All commands run from `/Users/hmziq/os/LLM-tesing` unless stated. Read-only on the repo until commit time; tooling scratch lives in `/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval` — commands say `$TQE`; set it once per shell: `export TQE=/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval`.

## 0. Preconditions (STOP if any fails)
- `git log --oneline -4` shows the 3 restructure commits on top of `77e8990`; `git status --porcelain` empty.
- Server `python3 -m http.server 4173` rooted at `token-quality/` alive: `/`, `/v1/vanilla/`, `/v2/prompt.md`, `/v2/eval/` → 200.
- `token-quality/.agents/skills/{ponytail,caveman}/SKILL.md` and `token-quality/v2/prompt.md` present; `/v2/<app>/` all absent.
- Tooling: `node --version` (≥20), Chrome at `/Applications/Google Chrome.app/...`, `TQE/node_modules/puppeteer-core` present, `TQE/venv/bin/python3` has numpy+PIL.
- Preflight CDN: `curl -sI https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js | head -1` → 200.

## 1. Run matrix + folders + titles
Folder names are pinned by struct-r2-fixed §8: run 1 = unsuffixed, runs 2–3 get `-2`/`-3`. Recommended and adopted — no collision with `v1/` (different tree), URLs stable at `/v2/<app>/`, tooling maps 1:1 with the v1 names.

| # | variant | folder | title (task description) | URL |
|---|---|---|---|---|
| 1 | vanilla | `v2/vanilla` | `V2 Vanilla build 1 (no skill)` | `/v2/vanilla/` |
| 2 | vanilla | `v2/vanilla-2` | `V2 Vanilla build 2 (no skill)` | `/v2/vanilla-2/` |
| 3 | vanilla | `v2/vanilla-3` | `V2 Vanilla build 3 (no skill)` | `/v2/vanilla-3/` |
| 4 | ponytail | `v2/ponytail` | `V2 Ponytail build 1 (ponytail skill)` | `/v2/ponytail/` |
| 5 | ponytail | `v2/ponytail-2` | `V2 Ponytail build 2 (ponytail skill)` | `/v2/ponytail-2/` |
| 6 | ponytail | `v2/ponytail-3` | `V2 Ponytail build 3 (ponytail skill)` | `/v2/ponytail-3/` |
| 7 | caveman | `v2/caveman` | `V2 Caveman build 1 (caveman skill)` | `/v2/caveman/` |
| 8 | caveman | `v2/caveman-2` | `V2 Caveman build 2 (caveman skill)` | `/v2/caveman-2/` |
| 9 | caveman | `v2/caveman-3` | `V2 Caveman build 3 (caveman skill)` | `/v2/caveman-3/` |

Absolute paths used in prompts: spec = `/Users/hmziq/os/LLM-tesing/token-quality/v2/prompt.md`; folder root = `/Users/hmziq/os/LLM-tesing/token-quality/`; skills = `/Users/hmziq/os/LLM-tesing/token-quality/.agents/skills/<skill>/SKILL.md`. Never edit `v2/prompt.md` mid-experiment.

## 2. Subagent prompt templates (paste-ready)
Launch each run with the harness subagent tool (`task`-style: `subagent_type: "general"`, `description` = exact title from §1, `prompt` = template below). Do NOT set a model override — default general-agent model (same harness default as v1: `deepseek-v4.1-flash`). In templates replace exactly `{{FOLDER}}` (e.g. `v2/vanilla`) and nothing else — the title travels in `description`. If a spawned session's title differs from §1, run `session_rename` to the exact title. Templates are v1's verbatim launch prompts with only: spec path → v2, folder path → v2, and the isolation clause extended to `v1/` + eval dirs.

**VANILLA (runs 1–3):**
```
You are a subagent spawned by another session.
You are a senior front-end engineer executing a build task. Build exactly what the specification requires.

FACTS:
- Authoritative spec — read it fully first: /Users/hmziq/os/LLM-tesing/token-quality/v2/prompt.md
- Your assigned output folder: /Users/hmziq/os/LLM-tesing/token-quality/{{FOLDER}}/ — create every deliverable inside this folder only.
- Do not create, modify, or read anything outside your output folder, except the spec file above. In particular, do not look at the other variant folders, the v1/ folder, the eval folders, or the .agents folder.
- Work autonomously: no questions to the user, no delegating, no spawning subagents. You have file tools; actually create the files.
- When done, walk the spec's acceptance checklist and fix anything that fails. Verify as well as your available tools allow.
- Feel free to consult the official Three.js documentation if needed, but do not copy third-party implementations.

SKILL POLICY: none. Do not load or use any agent skill for this task — do not read skill files, do not use a skill tool. Work directly from the spec and your own knowledge.

FINAL REPLY FORMAT (and nothing else):
1) Brief summary of what you built (a few lines).
2) Exact file list with line counts.
3) Anything knowingly skipped, imperfect, or risky.
```

**PONYTAIL (runs 4–6):** use the VANILLA block verbatim, changing only bullet 3's exception clause to `except the spec file above and your skill file below. In particular, do not look at the other variant folders, the v1/ folder, or the eval folders.` and the SKILL POLICY paragraph to:
```
SKILL POLICY: this run operates in "ponytail" mode for the entire task. STEP 0: read /Users/hmziq/os/LLM-tesing/token-quality/.agents/skills/ponytail/SKILL.md in full — that file is the real, locally installed ponytail skill. Adopt it completely and let it govern everything you do on this task (approach, code volume, and your final reply), exactly as if the user had invoked it. Do not load or use any other skill.
```

**CAVEMAN (runs 7–9):** use the VANILLA block verbatim, changing only bullet 3's exception clause as in PONYTAIL and the SKILL POLICY paragraph to:
```
SKILL POLICY: this run operates in "caveman" mode for the entire task. STEP 0: read /Users/hmziq/os/LLM-tesing/token-quality/.agents/skills/caveman/SKILL.md in full — that file is the real, locally installed caveman skill. Adopt it completely and follow it exactly for the entire task, precisely as if the user had invoked "caveman mode". Do not load or use any other skill.
```

To assemble PONYTAIL/CAVEMAN, take the VANILLA block and swap bullet 3 + the SKILL POLICY paragraph + `{{FOLDER}}` only. Keep everything else byte-identical to v1 (comparability).

## 3. Launch mechanics
- **Waves: 6 + 3.** Wave 1 = runs 1,2,4,5,7,8 (canonical order vanilla, vanilla-2, ponytail, ponytail-2, caveman, caveman-2) — 6 parallel subagent calls in ONE message. Wave 2 = runs 3,6,9 (vanilla-3, ponytail-3, caveman-3) — 3 parallel calls. Rationale: 6 concurrent is v1-proven; each wave is variant-balanced; 9-way at once risks provider throttling/retries that would bias token counts. Foreground blocking calls; no background sessions needed.
- **Before wave 1:** mkdir `TQE/v2/`; write tooling copies (§7); record orchestrator session id: `sqlite3 ~/.local/share/opencode/opencode.db "SELECT id FROM session_v2 WHERE parent_id IS NULL AND directory='/Users/hmziq/os/LLM-tesing' ORDER BY time_updated DESC LIMIT 1;" > TQE/v2/orchestrator-sid.txt` (the orchestrator is the most recently touched root session in this directory).
- **While waiting:** nothing inside the repo. Never audit, screenshot, or read `v2/<app>/` while its build is running. The orchestrator's turn blocks until the wave returns; that is intended.
- **After each wave:** read-only snapshot of finished children (SQL in §5) to `TQE/v2/sessions-waveN.json`; verify titles per §1, rename strays. Then launch the next wave.
- **Failures:** if a subagent errors/returns without creating its folder, re-launch that single run with the same title+folder (new session; capture takes the newest row per title and the report notes the retry). A broken-but-complete app is NOT retried (only a never-created/blank folder is).

## 4. Capture + measurement protocol (paused-frame, protocol-matched v1↔v2)
**New script `TQE/v2/capture-paused.mjs`** (supersedes metric-shots.mjs; do not modify originals). Per app, fresh headless Chrome (same args as eval-all.mjs: `--hide-scrollbars --enable-unsafe-swiftshader --disable-dev-shm-usage`), viewport **1600×900, dsf 1**, no mouse movement, no clicks:
1. `goto(url, waitUntil:'load')`. An `evaluateOnNewDocument` watcher: on the 2nd rAF after `load`, dispatch `new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true,cancelable:true})` on `document` (bubbles to window; covers both listener styles). Wait for overlay gone = no visible element whose text matches `/loading/i`; verify pause via a button whose text/aria-label is `Play` (paused) — retry dispatch up to 2× (120 ms apart); if still unconfirmed, retry at overlay-gone (fallback) and then via CDP `page.keyboard.press('Space')`. Record `pauseAnchor: early|late|unconfirmed` per app.
2. Screenshot `p1a.png`; 150 ms; `p1b.png` → `freezeDiff1` must be **0.0000** (spec: paused frames are byte-identical). Non-zero ⇒ flag as a §2 spec violation for that app (data, not hidden).
3. Resume (same dispatch, verify label `Pause`), sleep until wall-clock `load + 60 s`, pause exactly as step 1 (verify+fallback). Screenshot `p2a.png`, 150 ms, `p2b.png` → `freezeDiff2`.
4. Write `TQE/v2/capture-results.json` incrementally: app, url, anchor mode, freeze diffs, console msgs, page errors, request URLs.
Run once with prefix `/v2` → `token-quality/v2/eval/shots/<app>-{p1a,p1b,p2a,p2b}.png`; run once with prefix `/v1` → `token-quality/v2/eval/v1-recapture/<app>-{...}.png`. **Decision: recapture v1 under this exact protocol** — archived v1 shots were 4 wall-clock unpaused frames (incomparable conditions); v1/eval files stay untouched; the recapture is the protocol-matched baseline, labelled as such everywhere.
**Rationale/expected values (why this is fair):** phase jitter = pause-anchor spread; worst case ≈ 0.8 s ⇒ Mercury (40°/s, orbit 18 u ≈ 3.9 px/u) moves ≤ ~29 px; a moved ~6 px disc in a 518k-px crop moves ≤ ~0.02 % of pixels ⇒ ≤ ~1 MAE point. Star positions are RNG-unpinned between runs (~2–3 % of pixels, single-dot noise) and texture noise is seed-pinned but hash-detail-free (SPEC-NOTES: "macro-identical, not pixel-identical") — these dominate residuals and affect v1 and v2 equally under this protocol.
**Metrics (`TQE/v2/similarity-v2.py`, new):** per variant, pairs (1,2),(1,3),(2,3); per checkpoint p1,p2; per metric: `fullMAE`; `centerMAE` (crop x,y ∈ [20 %,80 %] — v1 convention); `hudMAE` (union of y∈[0,90], y∈[834,900], x∈[1360,1600]·y∈[90,834]); `nearPct` (max-channel |Δ|≤2) full/center/hud; mean, max, and v2/v1-recapture ratio. Freeze gate from §4.2. Output `v2/eval/reproducibility.json`.
**Gates:** HARD — freezeDiff == 0 for all 9 v2 apps. PRIMARY — per variant, mean centerMAE(v2) ≤ 0.25 × mean centerMAE(v1-recapture) at p1 AND p2 (same for hudMAE). Indicative absolute bands (report measured values either way): hudMAE ≤ 2.0 and nearPct_hud ≥ 98 %; centerMAE(p1) ≤ 8, (p2) ≤ 12; fullMAE ≤ 4.0; nearPct_full ≥ 85 %. Residuals named per SPEC-NOTES if any band fails.
**Existing metrics:** `TQE/v2/pixel-v2.py` (from metrics-multi.py) computes edgeDensity/colorfulness/rmsContrast/meanLum from the paused captures (v1 `scene`/`full` schema kept) → `v2/eval/pixel-metrics.json`; the v1 column for the report comes from the v1-recapture images, original v1 numbers stay archived.

## 5. Token capture (exact commands, after all 9 finish)
```sh
export TQE=/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval
DB=~/.local/share/opencode/opencode.db; ORCH=$(cat $TQE/v2/orchestrator-sid.txt)
sqlite3 -json ".timeout 5000" $DB "SELECT title,tokens_input,tokens_output,tokens_reasoning,tokens_cache_read,cost FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %' ORDER BY time_created;" > $TQE/v2/sessions-raw.json
sqlite3 $DB "SELECT count(*) FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %';"   # must be 9
$TQE/venv/bin/python3 -c "import json;d=json.load(open('$TQE/v2/sessions-raw.json'));json.dump([{k:r[k] for k in ['title','tokens_input','tokens_output','tokens_reasoning','tokens_cache_read','cost']} for r in d],open('token-quality/v2/eval/sessions.json','w'),indent=2)"
```
If a title has 2 rows (retry), keep the newest (`ORDER BY time_created DESC`, dedupe by title keeping the row with non-zero `tokens_output`). Aggregation output: `agg-v2.py` prints + writes AGGREGATE.md cost table (per-run, mean/median/min–max/CV, savings vs vanilla), output tokens (mean/CV), artifact lines/bytes per app, audit table, pixel table, reproducibility §.

## 6. Post-run checklist (execution order)
1. Freeze gate: all 9 `v2/<app>/` folders contain `index.html`, `style.css`, `main.js`(+≤3 modules), `README.md`; `curl` on the 9 `/v2/<app>/` URLs → 200; `git status --porcelain` shows only `?? token-quality/v2/`.
2. Sessions capture (§5) → `v2/eval/sessions.json`.
3. Audit: `cd $TQE && node v2/eval-all-v2.mjs` → `v2/eval/audit-results-all.json` + `<app>-overview/saturn/mobile.png`; copy the file to `v2/eval/audit-results.json` (schema parity with v1 layout; documented in the report). Any fatal/FATAL → per §3 failure rule; probe FAILs (panel/help/overlaps) → record, don't retry.
4. Captures: `cd $TQE && node v2/capture-paused.mjs --prefix /v2 --out ../token-quality/v2/eval/shots` then `--prefix /v1 --out ../token-quality/v2/eval/v1-recapture` → capture-results.json (paths inside the script are absolute; flags kept for clarity).
5. Metrics: `$TQE/venv/bin/python3 $TQE/v2/pixel-v2.py`; `$TQE/venv/bin/python3 $TQE/v2/similarity-v2.py`; `$TQE/venv/bin/python3 $TQE/v2/contact-sheet-v2.py` → `v2/eval/index.html` (+ a paused-checkpoints section).
6. `$TQE/venv/bin/python3 $TQE/v2/blind-v2.py` → `v2/eval/blind/` (v2-only, seed 20261015, same app-a…app-i + mapping.json schema; note in report that near-identical builds are the expected, intended result).
7. `$TQE/venv/bin/python3 $TQE/v2/agg-v2.py` → `v2/eval/AGGREGATE.md`; hand-write `v2/eval/REPORT.md` (v1 REPORT structure + cost/size tables v2-vs-v1, audit summary, reproducibility section with measured values and gates, caveats: star RNG, hash character, pause-anchor spread, retries).
8. Hub edit (`token-quality/index.html`): replace the H6 v2-pending `<p class="sub">…` with a live paragraph, insert the 3 variant cards mirroring the v1 card markup (`<img src="v2/eval/<v>-overview.png">`, run chips `<a class="run" href="v2/<app>/"><b>R1/2/3</b> $cost · linesL</a>` with real numbers), and a row: blind pack (`v2/eval/blind/`), `v2/eval/AGGREGATE.md`, `v2/eval/REPORT.md`, `v2/eval/index.html`, `v2/eval/reproducibility.json`, `v2/eval/audit-results-all.json`, `v2/prompt.md`. Leave the v1 section + footer untouched. `node v2/hub-shot-v2.mjs` → `v2/eval/hub.png`.
9. Commits (3, mirroring the restructure style): `token-quality: v2 builds — 9 runs (3 variants × 3 rounds) from the pinned ORBITAL spec`; `token-quality: v2 evaluation — audit, pixel + cross-run reproducibility metrics, blind pack, reports`; `token-quality: hub — v2 live section with run links and eval artifacts`.
10. Final gates: the §0 URL list (v2 pages + eval artifacts) all 200; `git status` clean; 9 `sessions.json` rows; reproducibility.json gates all boolean-resolved.

## 7. Tooling re-pointing — new copies under `TQE/v2/` (originals untouched)
Decision: copy, never edit in place — `agg.py` regenerates literal `eval/flags/` text and re-pointing it would corrupt the v1 archive on any re-run. Node scripts resolve `puppeteer-core` from `TQE/node_modules` when run with `cd TQE`; Python uses `TQE/venv`. Exact diffs vs source (all v2 output paths are `/Users/hmziq/os/LLM-tesing/token-quality/v2/eval`): `eval-all-v2.mjs` ← eval-all.mjs: `OUT=<v2/eval>`, `goto(BASE + '/v2/' + v)`, plus copy `audit-results-all.json`→`audit-results.json`. `capture-paused.mjs` ← NEW (§4) — metric-shots.mjs stays v1-only. `pixel-v2.py` ← metrics-multi.py: `EVAL=<v2/eval>`, reads `<app>-{p1,p2}.png` (plus audit overview/saturn), same JSON schema. `similarity-v2.py` ← NEW. `blind-v2.py` ← blind.py: `EVAL=<v2/eval>`, `random.seed(20261015)`. `agg-v2.py` ← agg.py: `EVAL=TQ/v2/eval`, `FOLDERS`→`v2/<name>`, title parse `^v2 (vanilla|ponytail|caveman) build (\d)`, footnote `eval/flags/`→`flags/`, header wording "v2 — reproducibility round", new §6 reading `reproducibility.json`. `contact-sheet-v2.py` ← NEW. `hub-shot-v2.mjs` ← hub-shot.mjs: output `…/v2/eval/hub.png`. Not copied: eval.mjs, metrics.py, metric-shots.mjs, flagcheck.mjs, overlap-probe.mjs (flag/probe needs get a one-off adapted script under `TQE/v2/`, recorded).

## 8. Risks & mitigations
| Risk | Mitigation |
|---|---|
| 6-way wave flakiness / provider throttling | waves of 6+3 (v1-proven); per-run retry keeps same title/folder; capture dedupes by newest row and the report logs retries |
| CDN hiccup mid-build | jsdelivr preflight in §0; a build that reports CDN failure gets one retry; audit verifies only-localhost + jsdelivr requests |
| Spec ambiguity found at runtime | `v2/prompt.md` is frozen — never edited mid-experiment; each run resolves it spec-compliant-ly; all such notes collected into REPORT "runtime interpretations"; only a fully-blocked run is retried |
| Screenshot phase jitter | pause-ASAP + label verification, freezeDiff==0 hard gate; primary gate is protocol-matched ratio v2-vs-v1-recapture, not absolute pixels; residuals named |
| v1 apps lack Space pause / label | watcher falls back to CDP Space + timed anchor; per-app `pauseAnchor` recorded; freezeDiff flags misbehaviour; v1-recapture is baseline only |
| Session DB growth / locks | capture snapshots after each wave with `.timeout 5000`; read-only SELECTs; no vacuum/cleanup, no row edits |
| Build writes outside its folder | `git status --porcelain` + folder audit after each wave; a touched sibling would violate isolation → retry the touched run, note it |
| Harness auto-titles children differently | post-wave title check via SQL, `session_rename` to the exact §1 strings |
