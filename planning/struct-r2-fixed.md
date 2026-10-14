STATUS: FINAL-EXECUTABLE
# TQ restructure — v1/v2 split (final executable plan · round 2 + fix pass)

Repo `/Users/hmziq/os/LLM-tesing`, branch `master`, whole-repo tree clean, HEAD `77e8990`. Re-verified 2026-10-15 against the live tree; the whole plan was additionally executed end-to-end on a throwaway clone (moves → edits → gates → served-URL checks) and every expected value below reproduced. Executor: follow literally; do not improvise. Every command runs from `/Users/hmziq/os/LLM-tesing`.

## Changes in round 2 + fix pass (vs struct-r2-plan.md)
- Cross-ref edits are exact block find→replace (2.2–2.8); every find-string verified unique before and after edits. Order does not matter. Stage gates after every commit; `prompt-v1` greps exclude `token-quality/index.html` until commit 3 (hub rewritten last).
- Hub rewrite = 7 exact edits (H1–H7) with literal HTML for the v1→v2 diff table; all 8 rows/16 cells checked against `v1/eval/SPEC-NOTES.md` (no invented rows or values). Hub footer intentionally keeps the literal `/prompt-v1.md` mapping → final `grep prompt-v1` = 0 matches outside `index.html`, exactly 1 inside (the footer line).
- Server pinned: `http.server` returns 200 directory listings for dirs without `index.html` (verified `/eval/flags/` → 200) → `/v1/`, `/v2/`, `/v2/eval/` are expected 200 post-move.
- Fix pass, each failure verified before fixing: (a) `git show` gates must pass `--format=` — raw output has `Author:`/`Date:` header lines that match `^[AMD]` (raw count = 2, not 0); (b) `ls token-quality` must be `ls -A` — `.agents` is a dotfile, plain `ls` hides it; (c) 2.1 re-creates `v2/eval/` with `mkdir -p` — git never tracks empty dirs, any reset/clean drops it; (d) Gate 2b lists the 4 lines in git's real order (`v1/` sorts before `v2/`, so `A README` comes last, not first); (e) H3/H5/H7 now carry literal find blocks, and H7 explicitly excludes line 148 (`</div>` closing `.wrap`); (f) §0 relative-links claim corrected (`.agents/skills/caveman/README.md` also contains relative links — pre-existing/dead, out of scope); (g) final tree-wide grep gate strengthened to cover nested files (`v1/eval/*.md`) and verified clean.
- Kept R1/R2 decisions: no redirect stubs; commit 1 moves-only; raw audit JSONs untouched; `v1/prompt.md` byte-identical (SHA-1 `416afddb…`); 3 commits; all commits use path `-- token-quality`. §8 next-phase contract retained.

## 0. Re-verified facts
- `token-quality`: 167 files on disk == 167 tracked; `git status --porcelain --ignored -- token-quality` empty; no `.gitignore`, no symlinks; `v1/`, `v2/` don't exist. App counts: vanilla 11, vanilla-2 6, vanilla-3 9, ponytail 4, ponytail-2 4, ponytail-3 4, caveman 9, caveman-2 6, caveman-3 4 (= 57); `eval/` = 103 (root 36, blind 29, shots 36 flat, flags 2); `.agents/` = 3; `prompt.md` 221 lines, `prompt-v1.md` 154. Moves = 57 + 103 + 2 = **162 files** (162 rename entries in porcelain); stays = `index.html`, `skills-lock.json`, `.agents/` = 5 files.
- Server running: `python3 -m http.server 4173 --bind 127.0.0.1 --directory …/token-quality`; resolves per-request — never restart it. Today `/` `/eval/` `/vanilla/` `/prompt.md` `/eval/flags/` (listing) → 200; `/nope/` → 404.
- Apps contain no `../` or `eval/` refs (grep clean). Cross-version relative links exist only in the hub + `v1/eval/{REPORT,AGGREGATE,SPEC-NOTES}.md` (the files edited below), plus pre-existing dead links in `.agents/skills/caveman/README.md` (stays; §7). `audit-results.json` = 42 absolute URLs, `audit-results-all.json` = 96; both stay untouched.

## 1. Target tree
```
token-quality/
├── index.html   ← REWRITTEN hub (v1 archive + v2 live)
├── .agents/skills/ · skills-lock.json   (stay at root; shared)
├── v1/   prompt.md ← from prompt-v1.md (byte-identical) · eval/ ← all of today's eval/, same layout
│        vanilla/ vanilla-2/ vanilla-3/ ponytail/ ponytail-2/ ponytail-3/ caveman/ caveman-2/ caveman-3/
└── v2/   prompt.md ← from prompt.md (LIVE spec) · eval/README.md ← NEW (one line; v2/eval/ reserved)
```
Links map: `/v1/vanilla/` … `/v1/caveman-3/`, `/v1/eval/…`, `/v1/prompt.md`, `/v2/prompt.md`. No empty app dirs in v2.

## 2. Stage 0 — preflight (all must pass, else STOP)
```sh
git status --porcelain                    # empty
git rev-parse --short HEAD                # 77e8990 (else stop: repo changed since planning)
curl -sI http://127.0.0.1:4173/ | head -1 # HTTP/1.0 200 OK
ls -A token-quality                       # .agents caveman caveman-2 caveman-3 eval index.html ponytail ponytail-2 ponytail-3 prompt-v1.md prompt.md skills-lock.json vanilla vanilla-2 vanilla-3
```

## 3. Stage 1 — mkdir + moves → commit 1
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
**Gate 1 (before committing):**
- `find token-quality -type f | wc -l` → `167`
- `git status --porcelain -- token-quality | grep -c '^R'` → `162`
- `git status --porcelain -- token-quality | grep -vc '^R '` → `0` (empty mkdir `v2/eval/` is invisible to git)
- `for p in /v1/vanilla/ /v1/caveman-3/ /v1/prompt.md /v2/prompt.md; do printf '%s ' $p; curl -s -o /dev/null -w '%{http_code}\n' "http://127.0.0.1:4173$p"; done` → `200` ×4; same loop on `/vanilla/ /prompt.md /prompt-v1.md` → `404` ×3

Commit 1: `git commit -m "token-quality: version split — move v1 apps, eval, spec under v1/ (git mv only)" -- token-quality`

**Gate 1b (moves-only purity; `--format=` suppresses commit-header lines — without it `Author:`/`Date:` match `^[AMD]`):**
- `git show --name-status --format= --find-renames HEAD | grep -c '^R'` → `162`
- `git show --name-status --format= --find-renames HEAD | grep -cE '^[AMD]'` → `0`
- `git status --porcelain -- token-quality` → empty

## 4. Stage 2 — v2 scaffold + cross-ref edits → commit 2
**2.1** `mkdir -p token-quality/v2/eval` (re-create: empty dirs are invisible to git), then create `token-quality/v2/eval/README.md` with exactly this content + trailing newline: `Reserved for the v2 evaluation; populated after v2 builds are approved.`

**2.2** `v1/eval/REPORT.md` — block edit A (current lines 5–6):
- find: ``**Method:** one identical, detailed spec (`../prompt-v1.md`, archived as the v1 baseline; the live spec is now`` ⏎ `` `../prompt.md` — "ORBITAL", an interactive 3D solar system). ``
- replace: ``**Method:** one identical, detailed spec (`../prompt.md`, archived as the v1 baseline; the live spec is now`` ⏎ `` `../../v2/prompt.md` — "ORBITAL", an interactive 3D solar system). ``

**2.3** `v1/eval/REPORT.md` line 9: find `` locally from `../.agents/skills/` `` → replace `` locally from `../../.agents/skills/` ``

**2.4** `v1/eval/AGGREGATE.md` line 3: find ``same spec (v1, archived as `prompt-v1.md`; the live spec is `prompt.md`) with fresh subagents`` → replace ``same spec (v1, archived as `../prompt.md`; the live spec is `../../v2/prompt.md`) with fresh subagents``

**2.5** `v1/eval/AGGREGATE.md`: replace **all** occurrences (exactly 2, verified — lines 51 and 53, both intended) of `` eval/flags/ `` → `` flags/ ``

**2.6** `v1/eval/SPEC-NOTES.md` — block edit (current lines 3–4):
- find: ``The current spec is `prompt.md`. The baseline spec used for the first 9 runs (3 variants × 3 rounds) is`` ⏎ `` archived as `prompt-v1.md`. This note records why the spec was tightened and what to measure next. ``
- replace: ``The current spec is `../../v2/prompt.md`. The baseline spec used for the first 9 runs (3 variants × 3 rounds) is`` ⏎ `` archived as `../prompt.md`. This note records why the spec was tightened and what to measure next. ``

**2.7** `v1/eval/SPEC-NOTES.md` line 13: find `` ## What v2 pins (all now hard requirements in `prompt.md`) `` → replace `` ## What v2 pins (all now hard requirements in `../../v2/prompt.md`) ``

**2.8** `v1/eval/SPEC-NOTES.md` line 34: find `` Build the same variant twice from `prompt.md` and compare screenshots `` → replace `` Build the same variant twice from `../../v2/prompt.md` and compare screenshots ``

All 2.2–2.8 find-strings are unique in their files **before and after** any of the others apply; apply in any order with the edit tool. If a find-string does not match, STOP — do not improvise.

**Gate 2:**
- `grep -rn 'prompt-v1' token-quality --exclude=index.html` → no output (grep exit 1 = pass; hub still has the old link until commit 3)
- `grep -rn '\.\./prompt\.md' token-quality` → exactly 3 lines: `v1/eval/REPORT.md:5`, `v1/eval/AGGREGATE.md:3`, `v1/eval/SPEC-NOTES.md:4`
- `grep -c 'eval/flags/' token-quality/v1/eval/AGGREGATE.md` → `0`
- `for p in /v2/prompt.md /v2/eval/ /v1/eval/SPEC-NOTES.md /v1/eval/blind/; do printf '%s ' $p; curl -s -o /dev/null -w '%{http_code}\n' "http://127.0.0.1:4173$p"; done` → `200` ×4; `/prompt.md` and `/prompt-v1.md` → `404`

Commit 2: `git commit -m "token-quality: v2/ scaffold (live spec + reserved eval/) and fix v1/eval cross-references" -- token-quality`

**Gate 2b:** `git show --name-status --format= HEAD` → exactly 4 lines in git's order (v1 before v2):
`M token-quality/v1/eval/AGGREGATE.md`, `M token-quality/v1/eval/REPORT.md`, `M token-quality/v1/eval/SPEC-NOTES.md`, `A token-quality/v2/eval/README.md`.

## 5. Stage 3 — hub rewrite → commit 3
Edit `token-quality/index.html` with these 7 edits (find-strings unique pre-edit; line numbers are pre-edit references only; apply in any order except H6, which anchors on H5's new block).

**H1 (line 6):** `<title>token-quality — experiment hub</title>` → `<title>token-quality — v1 archive · v2 live</title>`

**H2 (after line 21):** insert after `.sub code { color: #a5f3fc; }`: `  h2 { font-size: 15px; letter-spacing: .14em; text-transform: uppercase; color: #8b949e; margin: 40px 0 14px; }`

**H3 (lines 65–71, one block):** find exactly:
```html
  <p class="sub">
    9 apps, 3 rounds per variant. One detailed spec (<code>prompt.md</code>, an interactive 3D solar system), fresh subagent each run,
    same model, only the policy differs: no skill / <code>ponytail</code> / <code>caveman</code> (installed locally in <code>.agents/skills/</code>).
    Costs are measured from the session store; quality from a uniform headless-Chrome audit + image metrics.
  </p>

  <table class="sum">
```
replace with:
```html
<p class="sub">
  9 builds (3 variants × 3 rounds) on the v1 spec — complete and archived below. The v2 spec is the live reproducibility contract;
  9 v2 builds + evaluation pending approval. Same model, same agent type, fresh subagent each run; costs from the session store,
  quality from a uniform headless-Chrome audit + image metrics. Skills installed locally in <code>.agents/skills/</code>.
</p>

<h2>What changed v1 → v2</h2>
<p class="sub">v1 left geometry, textures, motion, camera and HUD copy to each run, so builds of the same variant looked like different products. v2 pins them, leaving only build quality free to vary. Full rationale: <a href="v1/eval/SPEC-NOTES.md">SPEC-NOTES.md</a>.</p>
<table class="sum">
<tr><th>area</th><th>v1 — unpinned choices</th><th>v2 — pinned values</th></tr>
<tr><td>scale &amp; positions</td><td>radii, orbits, inclinations, initial angles chosen per run</td><td>seed table; Moon 0.28× Earth at 2.0× orbit; rings span 1.35–2.30×</td></tr>
<tr><td>motion</td><td>periods and spins varied per build</td><td>exact periods 9–105 s, simTime contract, star drift 0.002 rad/s, slider 0–5 step 0.1</td></tr>
<tr><td>textures</td><td>resolution, palettes, noise differed run to run</td><td>xorshift value noise, 4 octaves; 512×256 canvases; per-body palettes; fixed features</td></tr>
<tr><td>space look</td><td>star count, colors, sizes differed</td><td>5,000 stars, 70/20/10 color mix, shell 300–900; bg #05070d; no nebula/twinkle</td></tr>
<tr><td>light &amp; render</td><td>lighting and tone mapping varied</td><td>point light (2.0, decay 0) + ambient; ACESFilmic 1.15; two fixed glow sprites; no post-processing</td></tr>
<tr><td>camera</td><td>pose, FOV, damping differed</td><td>(0, 75, 280), fov 45; panning off; 1.0 s cubic flights; &lt;5 px click rule</td></tr>
<tr><td>text &amp; data</td><td>HUD copy and panel data varied</td><td>exact HUD copy strings; frozen info-panel data (Oct 2025)</td></tr>
<tr><td>verification</td><td>no determinism requirements</td><td>determinism checklist: angle formula at t=60 s, byte-identical pause frames, scale spot-checks</td></tr>
</table>

<h2>v1 — archive (complete)</h2>

  <table class="sum">
```

**H4:** 12 link swaps (all 12 find-strings unique, one occurrence each): `src="eval/vanilla-overview.png"` → `src="v1/eval/vanilla-overview.png"`; same for `ponytail-overview.png`, `caveman-overview.png`; `href="vanilla/"` → `href="v1/vanilla/"`; same for `vanilla-2/`, `vanilla-3/`, `ponytail/`, `ponytail-2/`, `ponytail-3/`, `caveman/`, `caveman-2/`, `caveman-3/` (the 9 `.run` chips).

**H5 (lines 133–141, one block):** find exactly:
```html
  <div class="row">
    <a class="open" href="eval/blind/">Blind ranking pack (9 anonymized)</a>
    <a class="open ghost" href="eval/AGGREGATE.md">Aggregate report</a>
    <a class="open ghost" href="eval/REPORT.md">Round-1 report</a>
    <a class="open ghost" href="eval/index.html">Visual audit contact sheet</a>
    <a class="open ghost" href="eval/audit-results-all.json">Raw audit JSON</a>
    <a class="open ghost" href="prompt.md">The spec (prompt.md)</a>
    <a class="open ghost" href="prompt-v1.md">v1 baseline spec</a>
  </div>
```
replace with:
```html
  <div class="row">
    <a class="open" href="v1/eval/blind/">Blind ranking pack (9 anonymized)</a>
    <a class="open ghost" href="v1/eval/AGGREGATE.md">Aggregate report</a>
    <a class="open ghost" href="v1/eval/REPORT.md">Round-1 report</a>
    <a class="open ghost" href="v1/eval/index.html">Visual audit contact sheet</a>
    <a class="open ghost" href="v1/eval/audit-results-all.json">Raw audit JSON</a>
    <a class="open ghost" href="v1/eval/SPEC-NOTES.md">v1→v2 spec rationale</a>
    <a class="open ghost" href="v1/prompt.md">v1 spec (archived)</a>
  </div>
```

**H6:** insert after H5's new block's `</div>` and before `<div class="foot">`:
```html
<h2>v2 — live</h2>
<p class="sub">The reproducibility contract — diff table above. 9 builds (3 variants × 3 rounds) + evaluation are pending separate approval; results will land in <a href="v2/eval/">v2/eval/</a> and appear here.</p>
<div class="row">
  <a class="open" href="v2/prompt.md">v2 spec (prompt.md — live)</a>
</div>
```

**H7 (lines 143–147, one block — do NOT include line 148, which is `</div>` closing `.wrap`):** find exactly:
```html
  <div class="foot">
    Served by <code>python3 -m http.server 4173</code> from <code>token-quality/</code>.
    Controls inside each app: drag to orbit · scroll to zoom · click a planet · keys 1–9 / R / Space / H.
    Image metrics are descriptive proxies computed from 4 timed screenshots per app (scene-center crop); see <code>eval/AGGREGATE.md</code> for method, variance and caveats.
  </div>
```
replace with:
```html
  <div class="foot">
    Served by <code>python3 -m http.server 4173</code> from <code>token-quality/</code>.
    Controls inside each app: drag to orbit · scroll to zoom · click a planet · keys 1–9 / R / Space / H.
    Image metrics are descriptive proxies computed from 4 timed screenshots per app (scene-center crop); see <code>v1/eval/AGGREGATE.md</code> for method, variance and caveats.<br>
    URLs are versioned. Moved: <code>/vanilla/ … /caveman-3/</code> → <code>/v1/&lt;app&gt;/</code>, <code>/eval/</code> → <code>/v1/eval/</code>,
    <code>/prompt-v1.md</code> → <code>/v1/prompt.md</code>, <code>/prompt.md</code> → <code>/v2/prompt.md</code>.
    Old unversioned paths now 404; raw audit JSON keeps pre-move URLs as historical records.
  </div>
```

**Gate 3:**
- `grep -c 'href="eval/\|src="eval/' token-quality/index.html` → `0`
- `grep -c 'href="v1/' token-quality/index.html` → `17` (9 run chips + 7 archive-row links + 1 inline SPEC-NOTES link); `grep -c 'src="v1/eval/' token-quality/index.html` → `3`
- `grep -rn 'prompt-v1' token-quality` → exactly 1 line (`index.html` footer mapping); `grep -rn 'prompt-v1' token-quality --exclude=index.html` → 0 lines
- `curl -s http://127.0.0.1:4173/ | grep -c 'What changed v1'` → `1`; `'v1/eval/SPEC-NOTES.md'` → `2` (diff-note link + row link); `'v2/prompt.md'` → `2` (v2 button + footer mapping); `'5,000 stars'` → `1`

Commit 3: `git commit -m "token-quality: hub rewrite — v1 vs v2 version explainer with versioned links" -- token-quality`

## 6. Final verification checklist (after commit 3)
```sh
git status --porcelain -- token-quality                                 # empty
git log --oneline -3                                                    # the 3 subjects above, newest first
git show --name-status --format= --find-renames HEAD~2 | grep -c '^R'   # 162
git show --name-status --format= --find-renames HEAD~2 | grep -cE '^[AMD]'   # 0
find token-quality -type f | wc -l                                      # 168
git ls-files token-quality | wc -l                                      # 168
ls -A token-quality                                                     # .agents index.html skills-lock.json v1 v2
for p in / /v1/ /v1/vanilla/ /v1/vanilla-2/ /v1/vanilla-3/ /v1/ponytail/ /v1/ponytail-2/ /v1/ponytail-3/ /v1/caveman/ /v1/caveman-2/ /v1/caveman-3/ /v1/eval/ /v1/eval/index.html /v1/eval/blind/ /v1/eval/AGGREGATE.md /v1/eval/REPORT.md /v1/eval/SPEC-NOTES.md /v1/prompt.md /v2/prompt.md /v2/eval/ /v2/eval/README.md; do printf '%s ' "$p"; curl -s -o /dev/null -w '%{http_code}\n' "http://127.0.0.1:4173$p"; done   # every line 200
for p in /vanilla/ /eval/ /eval/index.html /prompt.md /prompt-v1.md; do printf '%s ' "$p"; curl -s -o /dev/null -w '%{http_code}\n' "http://127.0.0.1:4173$p"; done   # every line 404
grep -rn --include='*.html' --include='*.md' -e 'href="eval/' -e 'src="eval/' -e 'href="vanilla/' token-quality   # no output (exit 1)
```
Also spot-check in a browser: `/` renders the 3-section hub, a v1 run link, and the blind pack open.

## 7. Locked decisions
- Old unversioned URLs 404 by design: **no redirect stubs** (local-only experiment; hub documents the mapping). `v1/eval/audit-results*.json` untouched — rewriting raw audit output would falsify history.
- `v1/prompt.md` is byte-identical to old `prompt-v1.md`; its line-7 text (`vanilla/` … under `token-quality/`) is a historical artifact — don't edit. `.agents/skills/` + `skills-lock.json` stay at root (shared); pre-existing broken links in `.agents/skills/caveman/README.md` stay — out of scope.
- `v1/eval/hub.png` stays as the archived old-hub screenshot; the new hub doesn't embed it. SPEC-NOTES lives only at `v1/eval/SPEC-NOTES.md` — never duplicate it into `v2/`.

## 8. Next phase contract (v2 runs — structure is ready for this)
- **v2 app slots:** one folder per run directly under `v2/`, same names as v1: `v2/vanilla/`, `v2/vanilla-2/`, `v2/vanilla-3/`, `v2/ponytail/`…`v2/caveman-3/`; URLs `http://127.0.0.1:4173/v2/<app>/`. Do NOT nest under `v2/runs/` or `v2/apps/`. **`v2/prompt.md` path is frozen:** runners read exactly that path; never rename/move it mid-experiment (hub + tooling depend on it).
- **v2 eval artifacts → `v2/eval/`** using v1's exact layout so scripts keep working: `index.html`, `REPORT.md`, `AGGREGATE.md`, `audit-results.json`, `audit-results-all.json`, `sessions.json`, `pixel-metrics.json`, `hub.png`, `<app>-{overview,saturn,mobile}.png`, `blind/` (with `mapping.json` schema unchanged: `"app-a": "<appname>"`), `shots/`, `flags/`.
- **Tooling re-point** (`/private/var/folders/3m/…/tq-eval/`; names verified): `eval.mjs`, `eval-all.mjs`, `metric-shots.mjs`, `flagcheck.mjs`, `hub-shot.mjs` hardcode `token-quality/eval` + `http://127.0.0.1:4173/<app>/`; `overlap-probe.mjs` hardcodes only the URL; `blind.py`, `metrics.py`, `metrics-multi.py` hardcode only the eval dir; `agg.py` builds `ROOT = …/token-quality` + `EVAL = ROOT/eval` **and regenerates AGGREGATE.md with literal `eval/flags/` strings — re-point before any re-run or the stage-2 edits get overwritten.** v1 re-runs → `token-quality/v1/eval` + `/v1/<app>/`; v2 runs → `token-quality/v2/eval` + `/v2/<app>/`. Keep separate OUT dirs per version.
- **Hub flip after v2 approval** (separate commit; leave v1 section + footer mapping untouched): replace the v2 pending paragraph with 3 variant cards (same markup as v1 cards, run links `/v2/…`) and add `v2/eval/index.html` + `v2/eval/AGGREGATE.md` links to the v2 row.
