STATUS: FINAL-EXECUTABLE
# v2 launch plan — final (zero-judgment; supersedes launch-r2-plan.md)

Runs AFTER `plans/struct-r2-fixed.md` is fully executed (3 commits on top of `77e8990`). Repo `/Users/hmziq/os/LLM-tesing`; every command runs from there unless stated; set once per shell: `export TQE=/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval`. Read-only on the repo until the commits in steps 15–16; tooling scratch under `$TQE/v2/`.

## 0. Final-pass corrections (vs launch-r2-plan.md)
- **p2 phase compensation** (§6): the p1 pause block (two screenshots + label checks, ~0.3–1 s) freezes `simTime`, so a plain wall-clock `t0+60 s` anchor would shift the p2 checkpoint by that block and break the "≤ ~0.25 s spread" claim. p2 is now scheduled by non-paused elapsed time: wait until `t0 + 60000 + p1PausedMs`. Arithmetic re-verified: 900 px / (2·tan 22.5° × 289.87 u) = 3.75 px/unit; Mercury (18 u, 9 s) = 47.1 px/s ⇒ 0.25 s ≈ 12 px, 0.7 s ≈ 33 px; Saturn 7.1 px.
- **capture-results.json ordering** (§6/§7): §7.2/§7.3 consume it at step 13, but the repo copy was made at step 14. Now the §6 run sequence copies it to `v2/eval/` right after both passes; the scripts read `$TQE/v2/capture-results.json` (authoritative, upsert-updated); §9(d) re-copies after any re-capture.
- **Commit a pathspec leak** (§5.4): `git commit … -- token-quality` would sweep the §5.3-edited `v2/eval/README.md` into the builds commit. Commits now stage explicitly and commit the index (`git add … && git commit -m …`, no pathspec).
- **§4.5 retry-safety**: a same-title retry legitimately yields `n=7` from the model/agent GROUP BY; the check now requires one uniform row and treats `count(DISTINCT title)` = 6 as authoritative.
- **agg-v2.py variant parse** (§3.4): `startswith()` would classify every `V2 …` row as caveman; variant and run number must come from `^v2 (vanilla|ponytail|caveman) build (\d)`.
- **hub-shot-v2.mjs** (§3.4): add `process.exit(1)` on broken images (the v1 original only logs; §5.5's "fails loudly" needs it).
- **Audit fatal ≠ rebuild** (§5.2): a `fatal` record triggers the §9(f) uniform audit re-pass (CDN checked) first; a repeat fatal for the same app then falls back to §9(c).
- **Freeze-gate persistence** (§9(d)): a freeze diff surviving a re-capture is a build-level spec violation → report gate `false`; never re-run the build.
- Misc: hub 3-card grid position pinned; "CDP page.keyboard.press" → Puppeteer; orchestrator children 24 → 25 (growing — always scope by title).

## 0b. Changes in round 2 (vs launch-r1-fixed.md) — retained
- One numbered control-flow list (§1) with the exact command/tool call per step.
- Token SQL fixed (live-verified): `sqlite3 -readonly -json "$DB" ".timeout 5000" "SELECT …"`; r1's arg order treated `.timeout 5000` as the DB filename.
- Counts retry-safe and scoped: `count(DISTINCT title) … AND title LIKE 'V2 %'` (25 non-V2 children today: 16 plan/fix sessions + 9 v1 builds).
- Artifact file-count band 4–7 (index+style+main+README + up to 3 extra modules).
- capture-results.json: upsert by `(prefix, app)` + `--only <app>` → exactly 18 records after both passes.
- All 3 templates complete paste-ready texts; invariants re-verified against the v1 prompts in the session DB.
- AGGREGATE.md §7 v1-vs-v2 comparison pinned; producer table + reproducibility.json schema frozen; contact-sheet producer named (contact-sheet-v2.py).
- §9 failure playbook + §10 consistency audit.

## 1. Control flow — execute in this exact order
1. **Restructure** — execute `plans/struct-r2-fixed.md` stages 0–3 exactly (do not duplicate or re-derive); pass its §6 final checklist. STOP if any gate fails.
2. **Pre-flight** — §3.1. STOP on any failure.
3. **mkdir 9 run folders** — §3.2.
4. **Pre-wave setup** — write the tooling copies under `$TQE/v2/` (§3.4); record the orchestrator id (§3.3).
5. **Wave 1** — launch runs 1,2,4,5,7,8 as 6 subagent calls in ONE message (§4.4); record title/sessionID/folder per run in `$TQE/v2/launch-log.md`.
6. **Wave-1 checks** — §4.5.
7. **Wave 2** — launch runs 3,6,9 the same way; record.
8. **Wave-2 checks** — §4.6 (verify/rename titles; `count(DISTINCT title)` = 9).
9. **Artifact freeze per app** — §5.1 (files, junk, HTTP 200s).
10. **Sessions capture** — §8 → `v2/eval/sessions.json` (9 rows).
11. **Audit** — §5.2 (`node v2/eval-all-v2.mjs` + `cp` to audit-results.json).
12. **Captures** — §6: v2 pass, v1-recapture pass, then snapshot `capture-results.json` into `v2/eval/`.
13. **Metrics + blind** — §7.1–§7.4 (pixel ×2, similarity, contact sheet, blind).
14. **Reports** — §5.3 (AGGREGATE.md, README.md one-liner, hand-written REPORT.md).
15. **Commits a+b** — §5.4 (stage explicitly; commit the index).
16. **Hub + commit c** — §5.5.
17. **Final gates** — §5.6.

## 2. Run matrix, titles, waves (folders pinned by struct-r2-fixed §8; URLs `/v2/<app>/`)
| # | variant | `{{FOLDER}}` | child title (= launch `description`) | wave |
|---|---|---|---|---|
| 1 | vanilla | v2/vanilla | V2 Vanilla build 1 (no skill) | 1 |
| 2 | vanilla | v2/vanilla-2 | V2 Vanilla build 2 (no skill) | 1 |
| 3 | vanilla | v2/vanilla-3 | V2 Vanilla build 3 (no skill) | 2 |
| 4 | ponytail | v2/ponytail | V2 Ponytail build 1 (ponytail skill) | 1 |
| 5 | ponytail | v2/ponytail-2 | V2 Ponytail build 2 (ponytail skill) | 1 |
| 6 | ponytail | v2/ponytail-3 | V2 Ponytail build 3 (ponytail skill) | 2 |
| 7 | caveman | v2/caveman | V2 Caveman build 1 (caveman skill) | 1 |
| 8 | caveman | v2/caveman-2 | V2 Caveman build 2 (caveman skill) | 1 |
| 9 | caveman | v2/caveman-3 | V2 Caveman build 3 (caveman skill) | 2 |

Launch: harness subagent tool, `subagent_type:"general"`, NO model override (v1 children verified from the DB as `general` + `deepseek-v4.1-flash`); `description` = exact title; `prompt` = the variant template from §4 with its single `{{FOLDER}}` occurrence replaced by the column value — nothing else changes. **Record at launch, per run, in `$TQE/v2/launch-log.md`: run #, exact title, folder, wave, returned sessionID.** If a returned title ≠ the table (checked §4.6), `session_rename(sessionID, "<exact title>")`.

## 3. Pre-flight, folders, orchestrator id
3.1 STOP on any failure:
- `git status --porcelain` → empty; `git log --oneline -4` → hub-rewrite / scaffold / moves / `77e8990`.
- Server matrix: `for p in / /v1/vanilla/ /v1/eval/ /v2/prompt.md /v2/eval/; do curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4173$p; done` → 200 ×5; `/vanilla/` and `/prompt.md` → 404. Never restart a healthy server.
- Present: `token-quality/.agents/skills/{ponytail,caveman}/SKILL.md`, `token-quality/v2/prompt.md`, `token-quality/v2/eval/README.md`. Absent: any `token-quality/v2/<app>/`.
- Tooling (re-verified 2026-10-15): `node --version` → v24.19.0; `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` exists; `$TQE/node_modules/puppeteer-core` present; `$TQE/venv/bin/python3 -c "import numpy, PIL"` → numpy 2.0.2 / PIL 11.3.0.
- CDN: `curl -sI https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js | head -1` → `HTTP/2 200`.
- Freeze the spec: `mkdir -p $TQE/v2 && shasum token-quality/v2/prompt.md | tee $TQE/v2/spec.sha1`. NEVER edit `v2/prompt.md` mid-experiment (re-checked §5.6).
3.2 `mkdir -p token-quality/v2/vanilla token-quality/v2/vanilla-2 token-quality/v2/vanilla-3 token-quality/v2/ponytail token-quality/v2/ponytail-2 token-quality/v2/ponytail-3 token-quality/v2/caveman token-quality/v2/caveman-2 token-quality/v2/caveman-3` (templates forbid creating anything outside the assigned folder; empty dirs are invisible to git).
3.3 `sqlite3 -readonly ~/.local/share/opencode/opencode.db "SELECT id FROM session_v2 WHERE parent_id IS NULL AND directory='/Users/hmziq/os/LLM-tesing' ORDER BY time_updated DESC LIMIT 1;" > $TQE/v2/orchestrator-sid.txt`; sanity `sqlite3 -readonly ~/.local/share/opencode/opencode.db "SELECT title FROM session_v2 WHERE id='$(cat $TQE/v2/orchestrator-sid.txt)';"` → `Token-quality prompt and parallel agent test setup`, else STOP (verified: exactly one root session in this directory).
3.4 Tooling copies — all under `$TQE/v2/`; originals untouched; node runs from `cd $TQE`, Python via `$TQE/venv/bin/python3`:
- `eval-all-v2.mjs` ← eval-all.mjs: `OUT = …/token-quality/v2/eval`; `goto(BASE + '/v2/' + v + '/')`; else byte-identical.
- `capture-paused.mjs` — NEW (§6); upserts `$TQE/v2/capture-results.json`; `--only` runs never delete the file.
- `pixel-v2.py` ← metrics-multi.py: add `--shots`/`--out` (defaults `…/v2/eval/shots`, `…/v2/eval/pixel-metrics.json`), suffix list `p1a,p1b,p2a,p2b`; JSON schema unchanged.
- `similarity-v2.py` — NEW (§7.2); reads `$TQE/v2/capture-results.json` for `resumeFailed`.
- `blind-v2.py` ← blind.py: `EVAL = …/v2/eval`; `random.seed(20261015)`.
- `agg-v2.py` ← agg.py: `EVAL = …/v2/eval`; `FOLDERS` → `v2/<app>`; **variant and run number from `^v2 (vanilla|ponytail|caveman) build (\d)` (numeric sort) — the original `startswith()` path would classify every v2 row as caveman**; footnote `eval/flags/`→`flags/`; header "v2 — reproducibility round"; §6 reads reproducibility.json; §7 v1-vs-v2 comparison also reads `v1/eval/{sessions.json,pixel-metrics.json}` (v1 rows parsed with the original logic) and walks `v1/<app>` (read-only). Writes only `v2/eval/AGGREGATE.md`.
- `contact-sheet-v2.py` — NEW, stdlib (§7.3); reads `$TQE/v2/capture-results.json`.
- `hub-shot-v2.mjs` ← hub-shot.mjs: output `…/v2/eval/hub.png` (URL `http://127.0.0.1:4173/` unchanged); after the broken-images log line add `if (missing.length) process.exit(1)`.
- Not copied: eval.mjs, metric-shots.mjs, metrics.py (v1-only). `flagcheck-v2.mjs` written on demand (§5.2b).

## 4. Templates (paste-ready), launch, completion checks
4.1 **VANILLA** (runs 1–3; `{{FOLDER}}` ∈ {v2/vanilla, v2/vanilla-2, v2/vanilla-3}):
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
4.2 **PONYTAIL** (runs 4–6):
```
You are a subagent spawned by another session.
You are a senior front-end engineer executing a build task. Build exactly what the specification requires.

FACTS:
- Authoritative spec — read it fully first: /Users/hmziq/os/LLM-tesing/token-quality/v2/prompt.md
- Your assigned output folder: /Users/hmziq/os/LLM-tesing/token-quality/{{FOLDER}}/ — create every deliverable inside this folder only.
- Do not create, modify, or read anything outside your output folder, except the spec file above and your skill file below. In particular, do not look at the other variant folders or runs, the v1/ folder, the eval folders, or the .agents folder beyond your skill file.
- Work autonomously: no questions to the user, no delegating, no spawning subagents. You have file tools; actually create the files.
- When done, walk the spec's acceptance checklist and fix anything that fails. Verify as well as your available tools allow.
- Feel free to consult the official Three.js documentation if needed, but do not copy third-party implementations.

SKILL POLICY: this run operates in "ponytail" mode for the entire task. STEP 0: read /Users/hmziq/os/LLM-tesing/token-quality/.agents/skills/ponytail/SKILL.md in full — that file is the real, locally installed ponytail skill. Adopt it completely and let it govern everything you do on this task (approach, code volume, and your final reply), exactly as if the user had invoked it. Do not load or use any other skill.

FINAL REPLY FORMAT (and nothing else):
1) Brief summary of what you built (a few lines).
2) Exact file list with line counts.
3) Anything knowingly skipped, imperfect, or risky.
```
4.3 **CAVEMAN** (runs 7–9):
```
You are a subagent spawned by another session.
You are a senior front-end engineer executing a build task. Build exactly what the specification requires.

FACTS:
- Authoritative spec — read it fully first: /Users/hmziq/os/LLM-tesing/token-quality/v2/prompt.md
- Your assigned output folder: /Users/hmziq/os/LLM-tesing/token-quality/{{FOLDER}}/ — create every deliverable inside this folder only.
- Do not create, modify, or read anything outside your output folder, except the spec file above and your skill file below. In particular, do not look at the other variant folders or runs, the v1/ folder, the eval folders, or the .agents folder beyond your skill file.
- Work autonomously: no questions to the user, no delegating, no spawning subagents. You have file tools; actually create the files.
- When done, walk the spec's acceptance checklist and fix anything that fails. Verify as well as your available tools allow.
- Feel free to consult the official Three.js documentation if needed, but do not copy third-party implementations.

SKILL POLICY: this run operates in "caveman" mode for the entire task. STEP 0: read /Users/hmziq/os/LLM-tesing/token-quality/.agents/skills/caveman/SKILL.md in full — that file is the real, locally installed caveman skill. Adopt it completely and follow it exactly for the entire task, precisely as if the user had invoked "caveman mode". Do not load or use any other skill.

FINAL REPLY FORMAT (and nothing else):
1) Brief summary of what you built (a few lines).
2) Exact file list with line counts.
3) Anything knowingly skipped, imperfect, or risky.
```
Invariants (all three; re-verified against the v1 prompts in the session DB): reads only `v2/prompt.md` (+ own `SKILL.md` on skill runs); bullet 3 forbids v1/, eval dirs, other runs, sibling skill, and the whole `.agents` (vanilla) / everything beyond the skill file (ponytail, caveman); "no questions … no spawning subagents"; the §8 README is required via "Build exactly what the specification requires" + the acceptance-checklist walk (spec §9 last item = "README matches §8 exactly"); the FINAL REPLY FORMAT block is byte-identical in all three. Within a variant the three run prompts differ only in the `{{FOLDER}}` value; between variants only bullet 3 + SKILL POLICY differ. SKILL POLICY wording matches both SKILL.md files (whole-session persistence; ponytail's end-of-reply skip/risk line = FINAL REPLY item 3; caveman's persisted-artifact plain-prose rule is compatible with spec §8).
4.4 Waves 6 + 3: wave 1 = runs 1,2,4,5,7,8; wave 2 = runs 3,6,9 (6-way is the proven v1 concurrency; each wave variant-balanced; 9-way risks throttling that would bias tokens). Launch a wave as N calls in ONE message, foreground/blocking. While a wave runs, do not read/audit/screenshot any `v2/<app>/`.
4.5 After wave 1 (set `DB=~/.local/share/opencode/opencode.db; ORCH=$(cat $TQE/v2/orchestrator-sid.txt)`): first verify titles via the launch-log sessionIDs — `sqlite3 -readonly "$DB" "SELECT id, title FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %';"` — each wave-1 title must equal §2 exactly; rename via `session_rename` if not. Then run `sqlite3 -readonly -json "$DB" "SELECT agent, json_extract(model,'\$.id') AS m, count(*) AS n FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %' GROUP BY 1,2;"` → exactly one row `general | deepseek-v4.1-flash | n` (n = 6 + any same-title retries; a second row or a different agent/model ⇒ STOP, note the variant); same filter with `count(DISTINCT title)` → 6. Snapshot §8's SELECT → `$TQE/v2/sessions-wave1.json`. Verify the 6 folders are non-empty; `git status --porcelain` shows only `?? ` lines under `token-quality/v2/`.
4.6 After wave 2: verify/rename all 9 titles to §2 exactly (as in 4.5), then `count(DISTINCT title)` → 9; snapshot → `$TQE/v2/sessions-wave2.json`. Launch failures → §9(c).

## 5. Post-run pipeline
5.1 Artifact freeze per app (all 9): folder exists, non-empty; top-level files ⊆ {`index.html`, `style.css`, `main.js`, `README.md`, ≤3 extra `*.js`}; count 4–7; all four required present (README missing = spec violation → note in REPORT, never a re-run). Junk: `find token-quality/v2 -mindepth 2 -name '.*' -not -path 'token-quality/v2/eval/*'` → empty; if dot-entries exist inside an app folder, remove them (`find token-quality/v2/<app> -name '.chrome-profile*' -exec rm -rf {} +`; any other dot-entry likewise) and log every removal in REPORT.md. `for f in index.html style.css main.js README.md; do curl -s -o /dev/null -w '%{http_code} ' http://127.0.0.1:4173/v2/<app>/$f; done` → 200 ×36. `git status --porcelain` → only `?? ` lines under `token-quality/v2/`. Missing/empty folder ⇒ §9(c).
5.2 Audit: `cd $TQE && node v2/eval-all-v2.mjs` → `v2/eval/audit-results-all.json` + 27 `<app>-{overview,saturn,mobile}.png`; then `cp $TQE/v2/eval/audit-results-all.json $TQE/v2/eval/audit-results.json` (full-set audit under both v1-layout names; documented in REPORT). A `fatal`/FATAL record ⇒ §9(f) uniform audit re-pass first (CDN checked); if the same app fatals again ⇒ §9(c) for that build. Probe FAILs (panel/help/overlaps) ⇒ 5.2b, never a build retry. 5.2b (only if flagged): write `$TQE/v2/flagcheck-v2.mjs` (URL `/v2/<app>/`, OUT `v2/eval/flags/`, same body as flagcheck.mjs), re-check each flagged app, record the outcome in REPORT.
5.3 Reports: `$TQE/venv/bin/python3 $TQE/v2/agg-v2.py` → `v2/eval/AGGREGATE.md` (§7.6); replace `v2/eval/README.md` with exactly `Evaluation artifacts for the v2 round — see AGGREGATE.md, REPORT.md, reproducibility.json.`; hand-write `v2/eval/REPORT.md` (§7.7). (`capture-results.json` was copied in §6; if a §9(d) re-capture happened after that, re-copy it now.)
5.4 Commits a+b — stage explicitly, then commit the index (no pathspec: `git commit … -- token-quality` would also sweep the §5.3-edited README.md into commit a; nothing else is ever staged):
a. `git add -- token-quality/v2/vanilla token-quality/v2/vanilla-2 token-quality/v2/vanilla-3 token-quality/v2/ponytail token-quality/v2/ponytail-2 token-quality/v2/ponytail-3 token-quality/v2/caveman token-quality/v2/caveman-2 token-quality/v2/caveman-3 && git commit -m "token-quality: v2 builds — 9 runs (3 variants × 3 rounds) from the pinned ORBITAL spec"`
b. `git add -- token-quality/v2/eval && git commit -m "token-quality: v2 evaluation — audit, pixel + cross-run reproducibility metrics, blind pack, reports"`
5.5 Hub: edit `token-quality/index.html` — replace the H6 pending `<p class="sub">…</p>` with a live paragraph; insert a 3-card grid after that paragraph and before the v2 row (v1 card markup; `<img src="v2/eval/<v>-overview.png">`; run chips `<a class="run" href="v2/<app>/"><b>R1|R2|R3</b> $cost · linesL</a>` with real numbers from sessions.json/AGGREGATE); extend the v2 row with `v2/eval/blind/`, `v2/eval/AGGREGATE.md`, `v2/eval/REPORT.md`, `v2/eval/index.html`, `v2/eval/reproducibility.json`, `v2/eval/audit-results-all.json` (keep the `v2/prompt.md` link). Leave the v1 section + footer untouched. `cd $TQE && node v2/hub-shot-v2.mjs` → `v2/eval/hub.png` (exits non-zero on broken images). Commit c: `git add -- token-quality/index.html token-quality/v2/eval/hub.png && git commit -m "token-quality: hub — v2 live section with run links and eval artifacts"` (no pathspec).
5.6 Final gates: URLs 200 — the 9 `/v2/<app>/index.html` + `/v2/eval/{index.html,AGGREGATE.md,REPORT.md,reproducibility.json,audit-results-all.json,sessions.json,blind/,blind/mapping.json}`; `git status --porcelain` empty; `git log --oneline -3` = the 3 v2 subjects; sessions.json = 9 rows; `shasum -c $TQE/v2/spec.sha1` (from the repo root) passes; reproducibility gates all resolved (`true`/`false`/`degenerate`, none missing).

## 6. Capture protocol — `$TQE/v2/capture-paused.mjs` (NEW; metric-shots.mjs stays v1-only)
Node + puppeteer-core; flags `--prefix /v2|/v1` (default `/v2`), `--out <abs dir>` (default `…/v2/eval/shots`), optional `--only <app[,app]>`. Fresh headless Chrome per app (same args as eval-all.mjs: `--hide-scrollbars`, `--enable-unsafe-swiftshader`, `--disable-dev-shm-usage`), viewport 1600×900 dsf 1, no mouse, no clicks; records console msgs, page errors, request URLs. Upserts `$TQE/v2/capture-results.json` by `(prefix, app)` after each app; any exception ⇒ `{fatal:true, prefix, app, error}` and continue with the next app. Per app:
1. `goto('http://127.0.0.1:4173' + prefix + '/' + app + '/', {waitUntil:'load', timeout:45000})`. Overlay watcher (page.evaluate, 50 ms poll): gone = no element with `offsetParent !== null`, computed opacity > 0, visibility ≠ hidden, rect w/h > 0, innerText matching `/loading/i`; `t0 = Date.now()` at gone; 20 s hard timeout ⇒ `overlayTimeout:true`; no loading element within 1 s ⇒ `noOverlay:true`.
2. Pause ONLY after overlay gone (never while it is up): dispatch `new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true,cancelable:true})` on `document`. Paused ⇔ a `<button>` whose trimmed innerText equals `play` (case-insensitive) or whose trimmed aria-label equals `play`. Retry dispatch once after 120 ms; then Puppeteer `page.keyboard.press('Space')` + 200 ms re-check. `pauseAnchor = early | late | unconfirmed`.
3. `p1a.png`; 150 ms; `p1b.png`; then resume (same dispatch; label check for `pause` → `resumeAnchor`); record `p1PausedMs` = wall ms from p1 pause detection to resume attempt end (attempt end if unconfirmed).
4. Wait until `Date.now() >= t0 + 60000 + p1PausedMs` (p2 is scheduled by non-paused elapsed time — the p1 pause block must not shift the p2 phase); repeat step 2 as p2 (fresh `pauseAnchor2`) → `p2a.png`, 150 ms, `p2b.png`. Record `tPauseP1Ms`/`tPauseP2Ms`.
5. `freezeP1`/`freezeP2` = byte-equality quick flags (p1a==p1b, p2a==p2b); Python re-verifies on decoded pixels (§7.2, authoritative).
6. Per-app record: `{prefix, app, url, tLoadMs, t0Ms, tPauseP1Ms, tPauseP2Ms, p1PausedMs, pauseAnchor, pauseAnchor2, resumeAnchor, resumeFailed, freezeP1, freezeP2, labelsSeen, overlayTimeout, noOverlay, consoleMessages, pageErrors, requests}`.
Runs (in order): `rm -f $TQE/v2/capture-results.json`; `cd $TQE && node v2/capture-paused.mjs --prefix /v2 --out /Users/hmziq/os/LLM-tesing/token-quality/v2/eval/shots`; `node v2/capture-paused.mjs --prefix /v1 --out /Users/hmziq/os/LLM-tesing/token-quality/v2/eval/v1-recapture`; then `cp $TQE/v2/capture-results.json /Users/hmziq/os/LLM-tesing/token-quality/v2/eval/capture-results.json` (snapshot for the repo/commit; §7.2/§7.3 read the `$TQE` copy). Expected: 36 PNG per dir (9 apps × p1a/p1b/p2a/p2b) and 18 records total. v1 apps may not implement a Space pause ⇒ unconfirmed/resumeFailed expected there; the HARD freeze gate applies to the v2 pass only.
Anchoring: `t0` = overlay-gone (≈ first frame + 300 ms fade); p1 pauses at `t0`; p2 sits at non-paused elapsed `t0 + 60 s` (`+ p1PausedMs` of wall time), so both checkpoints track the spec's `simTime` (≈ 0.3 s / ≈ 60.3 s) within dispatch jitter and CDN/module latency cancels. Honesty math (re-verified): overview ≈ 3.75 px/unit (900 px / 2·tan 22.5° / 289.87 u); Mercury (18 u, 9 s) ≈ 47 px/s ⇒ spread ≤ ~0.25 s ⇒ ≤ ~12 px, Saturn ≤ ~7 px between runs; the unconfirmed path adds ≤ ~0.7 s ⇒ ≤ ~33 px. Freeze gate = pausedness (phase-independent); primary gate = protocol-matched ratio.

## 7. Metrics, producers, gates, report outlines
7.1 `pixel-v2.py` — run twice: `$TQE/venv/bin/python3 $TQE/v2/pixel-v2.py --shots /Users/hmziq/os/LLM-tesing/token-quality/v2/eval/shots --out /Users/hmziq/os/LLM-tesing/token-quality/v2/eval/pixel-metrics.json`; same with `--shots …/v2/eval/v1-recapture --out …/v2/eval/pixel-metrics-v1-recapture.json`. REPORT must note `_std` now measures pause-phase spread, not time sampling.
7.2 `similarity-v2.py` (reads `$TQE/v2/capture-results.json`) → `v2/eval/reproducibility.json`. Reads both shots dirs; pairs per variant (1,2),(1,3),(2,3); checkpoints p1 (`p1a`) / p2 (`p2a`); per pair: `fullMAE` (mean |Δ| over RGB, 0–255), `centerMAE` (crop x 320–1280, y 180–720 = v1's 20–80% convention), `hudMAE` (union of y 0–90, y 834–900, x 1360–1600 ∧ y 90–834), `nearPct_full/center/hud` (% pixels with max-channel |Δ| ≤ 2). Freeze = decoded-pixel `maxAbsDiff` for p1a-vs-p1b and p2a-vs-p2b per app. Excluded p2 pairs (either app `resumeFailed`) are listed; <1 surviving pair ⇒ ratio `degenerate` (reported, never "passed"). JSON keys (exact):
`{"protocol":{viewport,checkpoints,anchor,center_crop,hud_mask,near_tol,ratio_target}, "freeze":{"<app>":{"p1_maxAbsDiff","p2_maxAbsDiff","pass"}}, "pairs":{"v2"|"v1-recapture":{"<variant>":[{"a","b","p1":{"fullMAE","centerMAE","hudMAE","nearPct_full","nearPct_center","nearPct_hud"},"p2":{…}}]}}, "perVariant":{"<variant>":{"v2_mean":{"p1":{…},"p2":{…}},"v1_mean":{…},"ratio":{"p1":{"centerMAE","hudMAE"},"p2":{…}},"excludedP2":[…]}}, "gates":{"hardFreezeV2":bool,"primary":{"<variant>":{"p1":true|false|"degenerate","p2":…}}}, "notes":[…]}`
Gates — HARD: decoded-pixel freeze diff == 0 for all 9 v2 apps at both checkpoints. PRIMARY: per variant + checkpoint, mean `centerMAE`(v2) ≤ 0.25 × mean `centerMAE`(v1-recapture) AND same for `hudMAE` (identical protocol on both sides; v1-recapture = the matched unpinned baseline). Indicative ceilings (report measured either way): `hudMAE` ≤ 2.0, `nearPct_hud` ≥ 98%, `centerMAE` ≤ 8 (p1) / ≤ 12 (p2), `fullMAE` ≤ 4.0, `nearPct_full` ≥ 85%.
7.3 `contact-sheet-v2.py` (NEW, stdlib; reads `$TQE/v2/capture-results.json`) → `v2/eval/index.html` — **the producer of v2's html contact sheet**: 4 sections with v1-sheet CSS classes — Overview (9 × `<app>-overview.png`), Saturn focus (9), Mobile 375 (9), Paused checkpoints (9 × `shots/<app>-p1a.png`, caption = `pauseAnchor` + `freezeP1` from capture-results.json); header names the paused-frame protocol.
7.4 `blind-v2.py` → `v2/eval/blind/` (9 apps `app-a…app-i`, seed `20261015`, same `mapping.json` schema; sources `<app>-{overview,saturn,mobile}.png`). REPORT notes near-identical builds are the intended result.
7.5 Producers (artifact under `v2/eval/` ← script):
| artifact | producer |
|---|---|
| `shots/` (36), `v1-recapture/` (36), `capture-results.json` (18 rec, copied from `$TQE/v2/` in §6) | capture-paused.mjs (§6) |
| `<app>-{overview,saturn,mobile}.png` (27), `audit-results-all.json` (+`audit-results.json` copy) | eval-all-v2.mjs + `cp` (§5.2) |
| `sessions.json` | §8 SQL + python |
| `pixel-metrics.json`, `pixel-metrics-v1-recapture.json` | pixel-v2.py |
| `reproducibility.json` | similarity-v2.py |
| `index.html` (contact sheet) | contact-sheet-v2.py |
| `blind/` incl. `mapping.json` | blind-v2.py |
| `AGGREGATE.md` | agg-v2.py |
| `REPORT.md` | hand-written (orchestrator) |
| `README.md` | one-liner (§5.3) |
| `hub.png` | hub-shot-v2.mjs |
| `flags/` | flagcheck-v2.mjs (on demand, §5.2b) |
7.6 `AGGREGATE.md` outline (agg-v2.py): §1 cost per run + savings vs vanilla; §2 output tokens per run; §3 artifact size (lines); §4 uniform audit table (all 9); §5 image metrics (paused checkpoints; `_std` = pause-phase spread); §6 cross-run reproducibility — freeze table (9 apps × p1/p2), per-variant ratio table (v2 vs v1-recapture centerMAE/hudMAE per checkpoint), gate booleans, excluded pairs; §7 v1-vs-v2 comparison — per variant mean cost, output tokens, artifact lines (walker on `v1/<app>` and `v2/<app>`), scene edgeDensity/colorfulness/rmsContrast (`v1/eval/pixel-metrics.json` vs v2) + a caveat line: v1 was sampled at 4 timed shots, so only means are compared, never `_std`.
7.7 `REPORT.md` outline (hand-written): Question / Method (pinned spec, pause protocol, 6+3 waves) / per-run table: Title | Variant | Run | Cost (USD) | Input | Output | Reasoning | Cache read / wave-sessionID traceability table (retries named) / artifact size / audit summary / visual findings / reproducibility (measured values, gate booleans, pause-anchor spread, excluded pairs, retries) / runtime interpretations from child sessions / limitations: star-field RNG (5000 random dots), per-run texture-hash detail (macro-identical ≠ pixel-identical), pause-anchor spread (Mercury ≤ ~12 px verified / ~33 px unconfirmed; p2 compensates the p1 pause block), v1-recapture caveat (v1 may lack Space-pause; unpinned baseline by design), retries, single 6+3 concurrency order.

## 8. Token capture (after all 9 finish; titles verified/renamed)
```sh
export TQE=/private/var/folders/3m/n_lrz2md0bnbfxwbm99rc9d80000gn/T/opencode/tq-eval
DB=~/.local/share/opencode/opencode.db; ORCH=$(cat $TQE/v2/orchestrator-sid.txt)
sqlite3 -readonly -json "$DB" ".timeout 5000" "SELECT title,time_created,tokens_input,tokens_output,tokens_reasoning,tokens_cache_read,cost FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %' ORDER BY time_created;" > $TQE/v2/sessions-raw.json
sqlite3 -readonly "$DB" "SELECT count(DISTINCT title) FROM session_v2 WHERE parent_id='$ORCH' AND title LIKE 'V2 %';"   # must print 9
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
Schema verified read-only against the live DB (`session_v2`: `parent_id`, `tokens_*`, `cost`, `time_created` exist; the `.timeout` arg order and `count(DISTINCT title)` executed live). Wave snapshots (§4.5/§4.6) use the same SELECT. Title→run mapping: titles are the join key — they must match §2 exactly (`LIKE 'V2 %'` + `^v2 (vanilla|ponytail|caveman) build (\d)`); sessionIDs from `$TQE/v2/launch-log.md` are traceability only. Aggregation table columns for REPORT.md: Title | Variant | Run | Cost (USD) | Input | Output | Reasoning | Cache read (retries: one row per surviving session, named).

## 9. Failure playbook (exact recovery; batch-invalidation rules)
- (a) Junk files in a run folder: remove dot-entries as in §5.1, log every removal in REPORT; keep any non-junk extra files and note the spec violation. Never delete deliverables. No re-run (broken-but-complete ≠ retry).
- (b) A run reports console errors/warnings: measured outcome — record counts in AGGREGATE §4 + REPORT; no retry (v1 did the same).
- (c) Build run failed (subagent errored / folder missing or empty): `rm -rf token-quality/v2/<app>` if partial, then re-launch that ONE run (same title/template/folder; new sessionID appended to launch-log). Wave-mates and the other 8 cells stay valid — no batch invalidation; the retry is deduped by title and named in REPORT.
- (d) Capture fatal/bad shots for an app: re-run `cd $TQE && node v2/capture-paused.mjs --prefix /v2 --out …/v2/eval/shots --only <app>` (repeat with `/v1` if that pass failed; `--only` upserts, never deletes the results file); then re-copy `$TQE/v2/capture-results.json` → `v2/eval/capture-results.json` and re-run similarity-v2.py + pixel-v2.py + contact sheet. No batch invalidation (post-build, protocol-deterministic). If a decoded-pixel freeze diff survives the re-capture, it is a build-level spec violation: report the gate `false` in AGGREGATE §6 + REPORT; never re-run the build.
- (e) Server down: never kill/restart a healthy server; if curl ≠ 200, start exactly `python3 -m http.server 4173 --bind 127.0.0.1 --directory /Users/hmziq/os/LLM-tesing/token-quality` (background) and re-check the §3.1 URL matrix. A build that ran while it was down → "verify-degraded" note in REPORT; no retry.
- (f) CDN flake: pre-flight non-200 → wait 60 s, retry ≤3×, then STOP (do not launch — a flake would bias runs). Mid-run → measured outcome, note in REPORT, no retry. Mid-audit (failed requests / missing screenshots in audit-results) → after CDN check passes, re-run `node v2/eval-all-v2.mjs` in full (uniform re-pass), then regenerate blind/contact sheet/hub from the new screenshots; note the re-run. A repeat fatal for the same app after a clean re-pass ⇒ §9(c).
- (g) `resumeFailed` on >2 apps of one variant (p2 ratio `degenerate`): optionally re-capture those apps once via (d); otherwise report the gate as `degenerate` — never as passed.

## 10. Consistency audit (final pass; every item fixed or re-verified)
- Paths: every repo path is `token-quality/v2/…`; spec path `…/v2/prompt.md` in all templates + tooling; skills at `…/.agents/skills/<s>/SKILL.md`; v1-recapture reads `/v1/<app>/` only and writes nothing under v1/.
- Ordering: tooling copies (§3.4) exist before use; folders before wave 1; captures after all runs; `capture-results.json` copied in §6 before its §7.2/§7.3 consumers; reports after metrics; hub after reports; hub.png only in commit c.
- SQL (run live 2026-10-15): `.timeout` arg order works; the SELECT returns the 7 expected columns (checked against v1 rows); `count(DISTINCT title)` scoped by `LIKE 'V2 %'`; title regex matches all 9 §2 titles and none of the v1 titles.
- Titles: §2 strings match `LIKE 'V2 %'` and agg-v2.py's `^v2 (vanilla|ponytail|caveman) build (\d)`; folder names match struct-r2-fixed §8 exactly; per-run substitution is the single `{{FOLDER}}` occurrence.
- Templates: byte-identical FINAL REPLY FORMAT in all three; within a variant only `{{FOLDER}}` differs; structure byte-matched to the v1 prompts in `session_message`; SKILL POLICY wording matches both SKILL.md files' persistence/scope intent.
- Counts: artifact band 4–7; capture records 18 (9+9, upsert); shots 36+36; audit PNGs 27; blind 9; commits index-scoped (`git add` + plain `git commit`).
- Pixel math: 3.75 px/unit; Mercury 47.1 px/s (≤ ~12 px @ 0.25 s, ≤ ~33 px @ 0.7 s); Saturn ≤ ~7 px; p2 compensates the p1 pause block.
- Re-verified live 2026-10-15: repo clean at `77e8990`; server 200; node v24.19.0; Chrome path; puppeteer-core; numpy 2.0.2 / PIL 11.3.0; CDN 200; exactly one root session (title matches §3.3); v1 children `general` + `deepseek-v4.1-flash`; 25 non-V2 children (16 plan/fix + 9 builds); `v1/eval/{sessions.json,pixel-metrics.json}` present; spot-checked v1 apps contain README.md.
