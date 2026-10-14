STATUS: FINAL-EXECUTABLE
# v2 launch plan (fixed) — 9 runs (vanilla/ponytail/caveman × 3) from the pinned ORBITAL spec

Executed AFTER the struct-r2-fixed restructure (3 commits on top of `77e8990`). All commands run from `/Users/hmziq/os/LLM-tesing` unless stated. Read-only on the repo until the commits in §7.9; tooling scratch in `/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval` — set once per shell: `export TQE=/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval`.

## 0. Preconditions (STOP if any fails)
- `git status --porcelain` empty; `git log --oneline -4` = hub-rewrite / scaffold / moves / `77e8990` (the 3 restructure subjects).
- Server alive: `python3 -m http.server 4173 --bind 127.0.0.1 --directory /Users/hmziq/os/LLM-tesing/token-quality`; `/`, `/v1/vanilla/`, `/v1/eval/`, `/v2/prompt.md`, `/v2/eval/` → 200; `/vanilla/`, `/prompt.md` → 404. Never restart the server.
- Present: `token-quality/.agents/skills/{ponytail,caveman}/SKILL.md`, `token-quality/v2/prompt.md`, `token-quality/v2/eval/README.md`. Absent: any `token-quality/v2/<app>/`.
- Tooling (values re-verified 2026-10-15): `node --version` → v24.19.0 (≥20); Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; `$TQE/node_modules/puppeteer-core` present; `$TQE/venv/bin/python3 -c "import numpy, PIL"` → numpy 2.0.2, PIL 11.3.0.
- CDN: `curl -sI https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js | head -1` → 200.
- Record the frozen spec: `mkdir -p $TQE/v2 && shasum token-quality/v2/prompt.md | tee $TQE/v2/spec.sha1`. NEVER edit `v2/prompt.md` mid-experiment (re-checked in §7.10).

## 1. Run matrix + folders + titles
Folder names pinned by struct-r2-fixed §8 (run 1 unsuffixed; runs 2–3 `-2`/`-3`); URLs `/v2/<app>/`.

| # | variant | folder | child title (task description) | URL |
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

Absolute paths in prompts: spec `/Users/hmziq/os/LLM-tesing/token-quality/v2/prompt.md`; folder root `/Users/hmziq/os/LLM-tesing/token-quality/`; skills `/Users/hmziq/os/LLM-tesing/token-quality/.agents/skills/<skill>/SKILL.md`.

## 2. Subagent prompt templates (paste-ready)
Launch via the harness subagent tool (`subagent_type: "general"`, `description` = exact §1 title, `prompt` = template). Do NOT set a model override — default `general` agent, model `deepseek-v4.1-flash` (the v1 children's model; re-verified in §3). Replace exactly `{{FOLDER}}` per run (`v2/vanilla`, …) — nothing else. If a spawned session's title differs from §1, `session_rename` it to the exact §1 string before §6 capture. FACTS/SKILL-POLICY/FINAL-REPLY blocks below are v1's launch prompts recovered verbatim from the session DB (`session_message`, first user text part: vanilla R1 `ses_ed2205a83ffe7t1ADN72Vmzatv`, ponytail R1 `ses_ed2205a83ffd2lih4geZzSPHRp`, caveman R1 `ses_ed2205a83ffcUU4QhO8c08m2VB`; later rounds differ only by folder — spot-checked `ses_ecfb1f202ffe5itGyGt1U0CEvZ`), with exactly three deliberate deltas: spec path → `v2/prompt.md`, folder → `v2/<run>/` (the `{{FOLDER}}` placeholder = `v2/<run>`), isolation clause extended to `v1/` + eval dirs + other runs. No other changes — do not "fix" wording.

**VANILLA (runs 1–3):**
```
You are a subagent spawned by another session.
You are a senior front-end engineer executing a build task. Build exactly what the specification requires.

FACTS:
- Authoritative spec — read it fully first: /Users/hmziq/os/LLM-tesing/token-quality/v2/prompt.md
- Your assigned output folder: /Users/hmziq/os/LLM-tesing/token-quality/{{FOLDER}}/ — create every deliverable inside this folder only.
- Do not create, modify, or read anything outside your output folder, except the spec file above. In particular, do not look at the other variant folders or runs, the v1/ folder, the eval folders, or the .agents folder.
- Work autonomously: no questions to the user, no delegating, no spawning subagents. You have file tools; actually create the files.
- When done, walk the spec's acceptance checklist and fix anything that fails. Verify as well as your available tools allow.
- Feel free to consult the official Three.js documentation if needed, but do not copy third-party implementations.

SKILL POLICY: none. Do not load or use any agent skill for this task — do not read skill files, do not use a skill tool. Work directly from the spec and your own knowledge.

FINAL REPLY FORMAT (and nothing else):
1) Brief summary of what you built (a few lines).
2) Exact file list with line counts.
3) Anything knowingly skipped, imperfect, or risky.
```

**PONYTAIL (runs 4–6) / CAVEMAN (runs 7–9):** take the VANILLA block and change ONLY two blocks — bullet 3 and the SKILL POLICY paragraph. Everything else (bullets, paths, FINAL REPLY FORMAT) stays byte-identical across all variants (fairness).
Bullet 3 → `- Do not create, modify, or read anything outside your output folder, except the spec file above and your skill file below. In particular, do not look at the other variant folders or runs, the v1/ folder, the eval folders, or the .agents folder beyond your skill file.`
SKILL POLICY, ponytail → `SKILL POLICY: this run operates in "ponytail" mode for the entire task. STEP 0: read /Users/hmziq/os/LLM-tesing/token-quality/.agents/skills/ponytail/SKILL.md in full — that file is the real, locally installed ponytail skill. Adopt it completely and let it govern everything you do on this task (approach, code volume, and your final reply), exactly as if the user had invoked it. Do not load or use any other skill.`
SKILL POLICY, caveman → same sentence with `"caveman"`, `…/caveman/SKILL.md`, `Adopt it completely and follow it exactly for the entire task, precisely as if the user had invoked "caveman mode". Do not load or use any other skill.`
Note: the isolation clause keeps v1's `.agents folder beyond your skill file` restriction (the draft had dropped it — that would have let a variant read the sibling skill; not permitted). The vanilla clause forbids `.agents` outright. `||` bullets requiring the skill to "govern your final reply" vs the 3-item FINAL REPLY FORMAT is v1-faithful — leave the tension unresolved.

## 3. Launch mechanics
- **Pre-wave setup (before any subagent):** `mkdir -p token-quality/v2/vanilla token-quality/v2/vanilla-2 token-quality/v2/vanilla-3 token-quality/v2/ponytail token-quality/v2/ponytail-2 token-quality/v2/ponytail-3 token-quality/v2/caveman token-quality/v2/caveman-2 token-quality/v2/caveman-3` (templates forbid creating anything outside the folder — the 9 folders must exist first; empty dirs are invisible to git). Then write the §8 tooling copies under `$TQE/v2/`, and record the orchestrator id:
  `sqlite3 -readonly ~/.local/share/opencode/opencode.db "SELECT id FROM session_v2 WHERE parent_id IS NULL AND directory='/Users/hmziq/os/LLM-tesing' ORDER BY time_updated DESC LIMIT 1;" > $TQE/v2/orchestrator-sid.txt` (the orchestrator is the most recently touched root session in this directory). Sanity: `SELECT title FROM session_v2 WHERE id='<ORCH>'` must be this session's title, and after wave 1 `SELECT count(*) FROM session_v2 WHERE parent_id='<ORCH>'` must be 6.
- **Waves 6 + 3.** Wave 1 = runs 1,2,4,5,7,8 (6 parallel subagent calls in ONE message, foreground/blocking); Wave 2 = runs 3,6,9. Rationale: 6-way is the proven v1 concurrency; each wave is variant-balanced; 9-way risks throttling that would bias tokens.
- **After wave 1, before wave 2:** read-only check `SELECT agent, json_extract(model,'$.id') FROM session_v2 WHERE parent_id='<ORCH>'` → 6 rows, `general` + `deepseek-v4.1-flash`; if the model id differs, STOP (fairness) and note the variant. Snapshot finished children to `$TQE/v2/sessions-wave1.json` (§6 query, wave scope). Verify the 6 folders exist and are non-empty; `git status --porcelain` shows only `?? ` lines under `token-quality/v2/`.
- **While waiting:** nothing in the repo — never audit, screenshot, or read `v2/<app>/` while its build runs. Blocking is intended.
- **Failures:** subagent errored or returned with no folder → re-launch that single run (new session, same §1 title + template; new-session id recorded). A broken-but-complete app is NOT retried. Retries are deduped in §6 and named in REPORT.md.

## 4. Capture protocol — `$TQE/v2/capture-paused.mjs` (NEW; supersedes metric-shots.mjs; originals untouched)
Node + puppeteer-core; args `--prefix /v2|/v1` (default `/v2`) and `--out <abs dir>` (default `/Users/hmziq/os/LLM-tesing/token-quality/v2/eval/shots`; `mkdir -p`). Per app (9 names), **fresh headless Chrome** (same args as eval-all.mjs), viewport **1600×900 dsf 1**, no mouse, no clicks; record console msgs, page errors, request URLs.
1. `goto('http://127.0.0.1:4173' + prefix + '/' + app + '/', {waitUntil:'load', timeout:45000})`. Overlay watcher (page.evaluate, poll 50 ms): overlay gone = no element with `offsetParent !== null`, computed opacity > 0, visibility ≠ hidden, rect w/h > 0 and innerText matching `/loading/i`. Record `t0 = Date.now()` at gone; 20 s hard timeout ⇒ treat as gone (`overlayTimeout:true`); no loading element seen within 1 s ⇒ `noOverlay:true`.
2. **Pause** (only after overlay gone — never while the overlay is up; avoids freezing behind the loader or a stuck overlay): dispatch `new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true,cancelable:true})` on `document` (bubbles to window; covers both listener styles). **Label verification (exact):** paused ⇔ a `<button>` whose trimmed innerText equals `play` (case-insensitive) or whose trimmed aria-label equals `play`. Retry dispatch once after 120 ms; then CDP `page.keyboard.press('Space')` + 200 ms re-check. `pauseAnchor = early | late | unconfirmed` (early = confirmed on 1st dispatch; late = retry/CDP; unconfirmed = last label recorded).
3. Screenshots `p1a.png`; 150 ms; `p1b.png`; then **resume** (same dispatch + label check for `pause`; `resumeAnchor`). If resume stays unconfirmed ⇒ `resumeFailed:true` — still take p2 (evidence), but exclude this app's p2 pairs from aggregates (§5).
4. Sleep until `Date.now() >= t0 + 60000`; repeat step 2 as p2 (fresh `pauseAnchor2`) → `p2a.png`, 150 ms, `p2b.png`. Record `tPauseMs` per checkpoint (ms since `t0` and since load). Anchoring at overlay-gone+60 s (not load+60 s) removes CDN/module-fetch latency spread from t=0: spec's `simTime=0` is the first rendered frame, which precedes overlay-gone by a fixed ~0.3 s fade, so both checkpoints track `simTime` within the protocol's own jitter.
5. `freezeP1 = Buffer.compare(p1a, p1b) == 0`; same for p2 (byte-equality quick-flag; Python re-verifies on decoded pixels — authoritative, §5). Screenshots are taken unconditionally; label state only routes retries.
6. Append per-app record to `$TQE/v2/capture-results.json` after each app: `{pass, app, url, tLoadMs, t0Ms, tPauseP1Ms, tPauseP2Ms, pauseAnchor, pauseAnchor2, resumeAnchor, resumeFailed, freezeP1, freezeP2, labelsSeen, overlayTimeout, noOverlay, consoleMessages, pageErrors, requests}`. Any exception ⇒ `{fatal}` and continue with the next app.
Run 1: `--prefix /v2 --out …/v2/eval/shots`. Run 2: `--prefix /v1 --out …/v2/eval/v1-recapture` (protocol-matched baseline; v1/eval stays untouched; v1 apps may have no Space pause ⇒ unconfirmed/resumeFailed expected there, and the HARD freeze gate applies to the v2 pass only).
**Honesty math (corrected):** overview projection ≈ 3.75 px/unit (900 px / 2·tan22.5° / 289.9 u). Mercury orbit 18 u ≈ 67.5 px radius; 40°/s ⇒ ≈ 47 px/s tangential. Verified v2 pauses spread ≤ ~0.25 s (50 ms poll + ≤120 ms retry) ⇒ Mercury ≤ ~12 px, Saturn (72 u, 6°/s) ≤ ~7 px displacement between runs; the unconfirmed path adds ≤ ~0.7 s ⇒ ≤ ~33 px. Displaced discs are tiny (Mercury ⌀ ≈ 6 px; Saturn+rings r ≈ 31 px); worst single-body centerMAE contribution ≲ ~0.5 (0–255 scale). Dominant residuals are star-field RNG (5000 dots at random positions per run: ~1–3 % of pixels flip dot-for-dot) and per-run texture-hash detail (SPEC-NOTES: "macro-identical, not pixel-identical") — both hit the v2 and v1-recapture sets identically under this matched protocol. The freeze gate validates pausedness (phase-independent); the primary gate (§5) is the protocol-matched ratio, so phase jitter cancels.

## 5. Metrics + gates
- `$TQE/v2/similarity-v2.py` (NEW; numpy): reads `v2/eval/shots` (v2) + `v2/eval/v1-recapture`; per variant pairs (1,2),(1,3),(2,3); per checkpoint p1 (`p1a`) / p2 (`p2a`); per pair: `fullMAE` (mean |Δ| over RGB, 0–255), `centerMAE` (crop x 320–1280, y 180–720 = the v1 20–80 % convention), `hudMAE` (union of y 0–90, y 834–900, x 1360–1600 ∧ y 90–834), `nearPct_full/center/hud` (% pixels with max-channel |Δ| ≤ 2). Per variant/set: mean of the 3 pairs; ratio = v2 ÷ v1-recapture. Freeze: per app, decoded-pixel `maxAbsDiff` on p1 and p2 (authoritative). Writes `v2/eval/reproducibility.json`: `{freeze, pairs, perVariant{mean, ratio, excludedPairs}, gates{hardFreezeV2, primary{variant}}, notes}`; excluded p2 pairs (resumeFailed) are listed, and a denominator < 1.0 marks a ratio gate `degenerate` (reported, not "passed").
- **Gates.** HARD: decoded-pixel freeze diff == 0 for all 9 v2 apps at both checkpoints. PRIMARY: per variant + checkpoint, mean `centerMAE`(v2) ≤ 0.25 × mean `centerMAE`(v1-recapture) AND same for `hudMAE` (v2 pins every observable; residual differences should collapse by an order of magnitude against v1's unpinned structural variance; both sides measured under the identical protocol). Indicative ceilings (report measured values either way): `hudMAE` ≤ 2.0 and `nearPct_hud` ≥ 98 %; `centerMAE` ≤ 8 (p1), ≤ 12 (p2); `fullMAE` ≤ 4.0; `nearPct_full` ≥ 85 %. Name residuals per SPEC-NOTES if a band fails.
- `$TQE/v2/pixel-v2.py` (metrics-multi.py copy + `--shots`/`--out` args; same schema incl. `perVariantMean`; reads `<app>-{p1a,p1b,p2a,p2b}.png` — 4 per app, like v1's 4 shots). Run twice: `--shots …/v2/eval/shots --out …/v2/eval/pixel-metrics.json`; `--shots …/v2/eval/v1-recapture --out …/v2/eval/pixel-metrics-v1-recapture.json`. REPORT.md must note `_std` now measures pause-phase spread, not time sampling.

## 6. Token capture (exact; after all 9 finish, titles already verified/renamed)
```sh
export TQE=/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval
DB=~/.local/share/opencode/opencode.db; ORCH=$(cat $TQE/v2/orchestrator-sid.txt)
sqlite3 -json -readonly ".timeout 5000" $DB "SELECT title,time_created,tokens_input,tokens_output,tokens_reasoning,tokens_cache_read,cost FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %' ORDER BY time_created;" > $TQE/v2/sessions-raw.json
sqlite3 -readonly $DB "SELECT count(*) FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %';"   # must print 9
TQE=$TQE $TQE/venv/bin/python3 - <<'PY'
import json, os
rows = json.load(open(os.environ['TQE'] + '/v2/sessions-raw.json'))
best = {}
for r in sorted(rows, key=lambda r: (r['tokens_output'] > 0, r['time_created'])):   # prefer non-zero output, then newest
    best[r['title']] = r                                                            # retries dedupe by title
assert len(best) == 9, sorted(best)
json.dump([{k: r[k] for k in ['title','tokens_input','tokens_output','tokens_reasoning','tokens_cache_read','cost']} for r in best.values()],
          open('token-quality/v2/eval/sessions.json','w'), indent=2)
print('sessions.json rows:', len(best))
PY
```
Schema verified read-only against the live DB (`session_v2`: `parent_id`, `tokens_input/output/reasoning/cache_read`, `cost`, `time_created` all exist). Wave-1/2 snapshots use the same query saved as `sessions-waveN.json`.

## 7. Execution order (after wave 2 returns)
1. **Artifact freeze per app:** folder exists; top-level files ⊆ {`index.html`, `style.css`, `main.js`, ≤3 extra `*.js`, `README.md`}, count 4–6; no hidden files/dirs (caveman-3 previously left `.chrome-profile*`): `find token-quality/v2 -mindepth 2 -name '.*'` → if junk, `find token-quality/v2/<app> -name '.chrome-profile*' -exec rm -rf {} +`, log every removal in REPORT.md. `for f in index.html style.css main.js README.md; do curl -s -o /dev/null -w '%{http_code} ' http://127.0.0.1:4173/v2/<app>/$f; done` → 200 ×36. `git status --porcelain` → only `?? ` lines under `token-quality/v2/`. Missing/empty folder ⇒ §3 retry rule.
2. Sessions capture (§6) → `v2/eval/sessions.json` (9 rows, titles exactly §1).
3. Audit: `cd $TQE && node v2/eval-all-v2.mjs` → `v2/eval/audit-results-all.json` + `<app>-{overview,saturn,mobile}.png`; then `cp …/v2/eval/audit-results-all.json …/v2/eval/audit-results.json` (full-set audit under both v1-layout names; documented in REPORT). `fatal`/FATAL ⇒ §3 retry rule. Probe FAILs (panel/help/overlaps) ⇒ 3b, never a build retry. 3b (only if flagged): write `$TQE/v2/flagcheck-v2.mjs` (URL `/v2/<app>/`, OUT `v2/eval/flags/`, same body as flagcheck.mjs) and re-check each flagged app manually; record outcome in REPORT.
4. Captures (§4) → 36 PNG in `v2/eval/shots` + 36 in `v2/eval/v1-recapture`; `capture-results.json` = 18 records with anchors/timings/freeze flags.
5. Metrics: `$TQE/venv/bin/python3 $TQE/v2/pixel-v2.py --shots …/v2/eval/shots --out …/v2/eval/pixel-metrics.json`; same with `v1-recapture` → `pixel-metrics-v1-recapture.json`; `…/similarity-v2.py` → `reproducibility.json`; `$TQE/v2/contact-sheet-v2.py` → `v2/eval/index.html`. Contact sheet spec: stdlib-only scanner writing 4 sections with v1-sheet CSS classes — Overview (9 × `<app>-overview.png`), Saturn focus (9), Mobile 375 (9), Paused checkpoints (9 × `shots/<app>-p1a.png`, caption = pauseAnchor + freezeP1 from capture-results.json); header names the paused-frame protocol.
6. Blind: `$TQE/venv/bin/python3 $TQE/v2/blind-v2.py` → `v2/eval/blind/` (9 apps, `app-a…app-i`, seed `20261015`, same `mapping.json` schema; sources `<app>-{overview,saturn,mobile}.png`). REPORT notes near-identical builds are the intended result.
7. Reports: `$TQE/venv/bin/python3 $TQE/v2/agg-v2.py` → `v2/eval/AGGREGATE.md`; `cp $TQE/v2/capture-results.json v2/eval/capture-results.json`; replace `v2/eval/README.md` with the one line `Evaluation artifacts for the v2 round — see AGGREGATE.md, REPORT.md, reproducibility.json.` Hand-write `v2/eval/REPORT.md` (v1 structure: Question / Method / cost+tokens tables + v2 vs v1 costs, artifact size, audit summary, visual findings, reproducibility section quoting measured values + gate booleans + pause-anchor spread + retries, "runtime interpretations" from child sessions, caveats: star RNG, texture-hash detail, pause-anchor spread, v1-recapture caveat, retries).
8. Commits a+b (do hub last; untracked files need `git add` — a bare `git commit -- <path>` does not add them):
   a. `git add -- token-quality/v2/vanilla token-quality/v2/vanilla-2 token-quality/v2/vanilla-3 token-quality/v2/ponytail token-quality/v2/ponytail-2 token-quality/v2/ponytail-3 token-quality/v2/caveman token-quality/v2/caveman-2 token-quality/v2/caveman-3 && git commit -m "token-quality: v2 builds — 9 runs (3 variants × 3 rounds) from the pinned ORBITAL spec" -- token-quality`
   b. `git add -- token-quality/v2/eval && git commit -m "token-quality: v2 evaluation — audit, pixel + cross-run reproducibility metrics, blind pack, reports" -- token-quality`
9. Hub: edit `token-quality/index.html` — replace the H6 pending `<p class="sub">…</p>` with a live paragraph; insert a 3-card grid (v1 card markup: `<img src="v2/eval/<v>-overview.png">`, run chips `<a class="run" href="v2/<app>/"><b>R1|R2|R3</b> $cost · linesL</a>` with real numbers from sessions.json/agg); extend the v2 row with `v2/eval/blind/`, `v2/eval/AGGREGATE.md`, `v2/eval/REPORT.md`, `v2/eval/index.html`, `v2/eval/reproducibility.json`, `v2/eval/audit-results-all.json` (keep the existing `v2/prompt.md` link). Leave v1 section + footer untouched. `cd $TQE && node v2/hub-shot-v2.mjs` → `v2/eval/hub.png` (fails loudly on broken images). Commit c: `git add -- token-quality/index.html token-quality/v2/eval/hub.png && git commit -m "token-quality: hub — v2 live section with run links and eval artifacts" -- token-quality`.
10. Final gates: URLs 200 — the 9 `/v2/<app>/index.html` + `/v2/eval/{index.html,AGGREGATE.md,REPORT.md,reproducibility.json,audit-results-all.json,sessions.json,blind/,blind/mapping.json}`; `git status --porcelain` empty; `git log --oneline -3` = the 3 subjects; sessions.json = 9 rows; `shasum -c $TQE/v2/spec.sha1` passes (spec never edited); reproducibility gates all resolved (`true`/`false`/`degenerate`, none missing).

## 8. Tooling copies/diffs — all under `$TQE/v2/` (originals untouched; run node with `cd $TQE`, Python via `$TQE/venv/bin/python3`)
- `eval-all-v2.mjs` ← eval-all.mjs: `OUT = '/Users/hmziq/os/LLM-tesing/token-quality/v2/eval'`; `goto(BASE + '/v2/' + v + '/')`; all else byte-identical.
- `capture-paused.mjs` — NEW (§4); metric-shots.mjs stays v1-only.
- `pixel-v2.py` ← metrics-multi.py: add `--shots`/`--out` (defaults `…/v2/eval/shots`, `…/v2/eval/pixel-metrics.json`); read suffix list `p1a,p1b,p2a,p2b`; JSON schema unchanged (incl. `perVariantMean`).
- `similarity-v2.py` — NEW (§5).
- `blind-v2.py` ← blind.py: `EVAL = …/v2/eval`; `random.seed(20261015)` (v1 used 20261012); all else byte-identical.
- `agg-v2.py` ← agg.py: `EVAL = …/v2/eval`; `FOLDERS` values → `v2/vanilla`…`v2/caveman-3` (paths under ROOT stay valid); title parse `^v2 (vanilla|ponytail|caveman) build (\d)`; sort key pure numeric; footnote `eval/flags/`→`flags/`; header "v2 — reproducibility round"; new §6 reads `reproducibility.json` (freeze table + per-variant ratio table + gate booleans). Writes only `v2/eval/AGGREGATE.md`.
- `contact-sheet-v2.py` — NEW (§7.5), stdlib only.
- `hub-shot-v2.mjs` ← hub-shot.mjs: output `…/v2/eval/hub.png` (URL unchanged).
- Not copied: eval.mjs, metric-shots.mjs, metrics.py (v1-only). `flagcheck-v2.mjs`/probe copy — write on demand (§7.3b).

## 9. Decisions changed vs the draft (with reasons)
- Isolation clause: restored `.agents folder beyond your skill file` for ponytail/caveman (draft's rewrite would have allowed reading the sibling skill — unfair); added "or runs" (block same-variant peeking). v1 prompt text verified from session DB; source ids recorded (§2).
- Added `mkdir -p` of all 9 v2 folders pre-launch: templates forbid creating anything outside the assigned folder, so the folders must pre-exist.
- Capture: p2 anchor moved from wall-clock `load+60 s` to `overlay-gone + 60 s` (kills CDN-latency variance; tracks `simTime`); pause attempts start only after the overlay is gone (no freezing behind the loader / stuck-overlay risk); exact Play/Pause label rule; per-app timeouts; screenshots unconditional; resume-failure ⇒ p2 exclusion; timestamps recorded; freeze re-verified in Python on decoded pixels (byte-equality kept as quick flag).
- Jitter math corrected: 3.75 px/unit; Mercury ≈ 47 px/s ⇒ ≤ ~12 px between verified v2 pauses (draft's "≤29 px @0.8 s" was under- and mis-stated); the freeze gate is phase-independent and the primary ratio gate is protocol-matched.
- Report production pinned: AGGREGATE.md ← agg-v2.py; index.html ← contact-sheet-v2.py; REPORT.md hand-written; capture-results.json committed as evidence; v2/eval/README.md updated in place.
- Token capture: added `time_created` + concrete dedupe (non-zero-output, then newest); orchestrator-id method + wave-1 parent-count verification.
- Commits: added explicit `git add` (untracked files are not committed by path-scoped `git commit`); junk cleanup before staging; HTTP per-file checks; spec SHA-1 freeze check.
- Minor: audit copy step made explicit (`cp` audit-results-all→audit-results); flagcheck-v2 written on demand only; blind seed 20261015 (distinct from v1's); contact sheet spec'd with all 9 apps + paused-checkpoints section.
- Retained from the draft/struct plan: folder naming (§8), titles, 6+3 waves, no model override, v1-recapture baseline under the identical protocol, no redirect stubs, 3 commits, `-- token-quality` paths.
