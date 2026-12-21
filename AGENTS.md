# AGENTS.md — trees

## What this is

A procedurally generated low-poly cherry blossom tree on a grassy hill under a sky, swaying in the wind, with a time-of-day setting, explored with WASD and the mouse. It runs locally with `npm run dev`; there is no hosting.

- **Stack:** Vite + TypeScript + Three.js, no framework; lil-gui for the panel; vitest for unit tests; Playwright (preinstalled globally, not a dependency) for `scripts/shots.mjs`. Node 24 (`.nvmrc`, `package.json` `engines` `>=24`), the fleet baseline.
- **Non-goals:** hosting or publishing, other species, seasons, realistic rendering, mobile touch controls (`docs/work/0_first-tree/plan.md`).
- **Repo rules:** [`docs/policies/local-rules.md`](docs/policies/local-rules.md).

<!-- FLEET-CANON:BEGIN sha=8b44e3e9b42d generated from ../fleet/FLEET.md by `npm run sync-canon` — do not edit inside this block; this repo's own rules go in docs/policies/local-rules.md -->
## Fleet constitution

Local rules cannot weaken `../fleet/FLEET.md`. [R13]

- Main agent owns delivery. Use subagents for independent work when they save main-thread tokens or improve speed or quality. Summarize bulky results. Keep small or tightly coupled tasks local. [R2, R3]
- `main` in primary checkout only. No side branches or linked worktrees. Check status first. Commit only your paths. Never revert or overwrite others' work. [R7]
- Push small coherent commits directly to `main`. Ask before force-pushing, history rewrites, deploying/publishing, major architecture/dependency/format/security changes, external actions or rule edits (propose in `../fleet/canon-candidates.md`). [R8, R14]
- Pass fast checks on intermediate commits. Pass full gates and inspect outgoing commits before push. Follow CI to completion. [R14, R15]
- Batch independent reads. Script routine work or lower effort. Back off after empty polls. At milestones trim stale context, keep evidence. [R5, R6]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop only unless specified. Verify visuals headlessly at full resolution. Stop after 5 failed attempts per root cause. [R11, R16]
- Test or lint invariants and owner defects. Log owner defects in `docs/learning/defect-register.md`. Gitignore raw output. No binaries >512 KiB, files >1 MiB or `docs/devlog/`. Keep multi-session plans/reviews in `docs/work/`. [R9, R17, R23, R24]
- Node 24 baseline; plain words, one line per paragraph. Reviewers never hardcode CLI versions or model IDs; use the latest flagship model at highest thinking effort with fallback per `../fleet/docs/skills/multi-cli-review.md`. [R25, R28, R29]
<!-- FLEET-CANON:END -->

## Gates

Run on the tree that is handed back or lands, from the repo root. Node 24 is the declared version, but there is no CI: the local agent machine ran these gates on Node 22.22, so Node 24 is not CI-proven, and `engines` is advisory there.

- `npm run build` — `tsc --noEmit` then `vite build`; must pass with no type errors.
- `npm test` — vitest over `tests/`.
- `npm run shots -- --label <name>` — renders 8 fixed and 3 random views into `shots/<name>/` from the built `dist/` (run `npm run build` first) with SwiftShader software WebGL, and fails on any page error, console error or console warning. It shows the picture, not the look on a real GPU or the frame rate. Read the PNGs at native resolution for any visual change. Add `--input` to drive the camera and panel through real key, mouse, wheel and click events; it fails unless each step moves the camera or changes the params, and it checks that a half-typed seed applies nothing and that Space on a focused button does not move the camera. Use `--port` when another worker holds 4173.
- `npm audit --audit-level=high` — dependency audit; also with `--omit=dev`.

## Invariants & boundaries

- `src/contracts.ts` is the shared interface between modules and changes only through the coordinator. `src/main.ts` wires modules and owns `window.__trees`, the shots hook. Feature modules (`src/tree/`, `src/foliage/`, `src/scene/`, `src/ui/`) cross-communicate only through `src/contracts.ts` and shared `src/random.ts` / `src/shading/` (`tests/architecture-hygiene.test.ts`).
- `src/shading/` is shared code owned by the coordinator: every shader patch edits three.js chunks through `replaceChunk`, verified against real `ShaderLib` sources by `tests/shading.test.ts`.
- Generation is a pure function of `TreeParams`: every random draw in `src/{tree,foliage,scene}/` uses seeded `src/random.ts`, never `Math.random` (`tests/architecture-hygiene.test.ts`).

## Conventions

- Low-poly look: flat shading (`flatShading: true`), visible facets, colour gradients rather than textures.
- Units are metres; the trunk base is at the origin and the ground near it is at `y = 0`.
- Pure math lives in DOM-free files so vitest can test it in node (jsdom is not installed).
- Shots go in `shots/` (gitignored).
