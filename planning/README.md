# token-quality planning artifacts

Four-round plan → adversarial fix ("engine") chain that produced the executed plans for the v1/v2
restructure and the v2 experiment launch. Not agent-facing; kept for transparency and the blog.

- `struct-r1-plan.md` / `struct-r1-fixed.md` — restructure plan, round 1 + adversarial fix pass
- `struct-r2-plan.md` / `struct-r2-fixed.md` — round 2 + final fix pass → FINAL-EXECUTABLE (executed for the v1/v2 split)
- `launch-r1-plan.md` / `launch-r1-fixed.md` — v2 experiment launch plan, round 1 + fix pass
- `launch-r2-plan.md` / `launch-r2-fixed.md` — round 2 + final fix pass → FINAL-EXECUTABLE (executed for the 9 v2 runs)

Planning agents were read-only on the repo; plans were verified against the live tree (and the restructure plan
was dry-run on a throwaway clone). This directory lives outside `token-quality/` on purpose so the plans'
file-count gates (167 files) remain valid during execution.
