# Upstream 0.3.3 (+ PR #1136) parity acceptance

Phase 0.5 is in progress. Upstream `0.1.17` integration was superseded by upstream `v0.3.3` (+ PR `#1136`) parity, targeting package `0.4.3`, `upstreamVersion` `0.3.3`, and `forkRevision` `1` (`0.3.3 · stickninja r1`). The current candidate is awaiting Phase 6 native verification and explicit user acceptance. Do not publish a release or start the next roadmap phase until these checks are completed and the user explicitly accepts this phase.

Support Studio Stages 1–3 acceptance and the local Linux bring-up scope remain preserved; see [the fork roadmap](fork-roadmap.md), the [0.1.17 candidate record](upstream-0.1.17-acceptance.md), and the [Linux bring-up record](linux-port-acceptance.md) for historical evidence from earlier candidates.

## Required checks

| Area | Acceptance check | Status |
| --- | --- | --- |
| Native plates | Add, rename, select, hide, move, and delete plates; verify model assignment and saved VOXL scene round trips on `v0.3.3` parity. | Pending Phase 6 native verification |
| Slicing | Slice the current plate and all populated plates; verify each plate's bounds, geometry, thumbnail, progress, and Printing handoff. | Pending Phase 6 native verification |
| Filenames | Existing saved patterns load; placeholder chips and mm/µm control edit the pattern; preview matches the selected printer, material, plate, and extension. Batch names stay unique, unsafe characters are adjusted, unknown placeholders block saving, and one job can override its proposed name. | Pending Phase 6 native verification |
| Export | Individual and all-plate exports use the intended names and locations; existing files trigger an overwrite decision before a batch writes. | Pending Phase 6 native verification |
| Fork features | Material color variants, resin conversions, CTB timing, range motion and PWM, Support Studio Stages 1–3, and the existing encoded layer inspector round trip through `v0.3.3` (+ PR `#1136`). | Pending Phase 6 native verification |
| Installer and bundle boundary | The fork keeps `io.github.stickninja.dragonfruit`, `DragonFruit (stickninja)`, and `dragonfruit-stickninja`, leaves official file associations and COM thumbnail registration alone, and offers manual fork updates. | Pending Phase 6 native verification |
| Build and checks | Install dependencies and run TypeScript, unit tests, lint, i18n, docs, plugin guards, Cargo lock/lint checks, CLI scene-slice check, and production frontend/native builds on the integrated tree. | **Passed** (automated build, Rust/TS suites, and repository gates; see below) |
| Native Linux runtime | Native Fedora 44 x86_64 CEF build, staging, launch, About identity (`0.3.3 · stickninja r1`), slicing, and CTB export/inspector readback. | **Partially verified** (release CEF build, staging, `ldd`, and clean-profile launch/ANGLE/window creation passed; interactive UI, About, slicing, and CTB readback pending) |
| Native Windows runtime | Windows x64/NSIS build, upgrade/install, About identity (`0.3.3 · stickninja r1`), slicing, and file-association boundary checks. | Pending Phase 6 native Windows verification |
| Physical printer behavior | Verify real-machine CTB output and print behavior on supported hardware separately from encoded-file checks. | Pending Phase 6 physical printer verification |

## Checks actually performed

Performed on 2026-12-10 on Fedora 44 x86_64 (`codex/upstream-0.3.3-beta-parity`, package `0.4.3`, upstream `v0.3.3` + PR `#1136`):

- **Dependencies & toolchains:** Installed `rustup` toolchain `1.97.1-x86_64-unknown-linux-gnu` (`rustfmt`, `clippy`) and refreshed `node_modules` via `npm ci`.
- **Frontend production build & TypeScript:** `npm run build:tauri` passed (Next.js 16.4.6 Turbopack, TypeScript 0 errors, 15/15 static pages, `src-tauri/frontend-dist` staged).
- **Repository gates:** `npm run check:i18n-literals` (128 paths, 278 files), `npm run check:lint` (85 directories clean), `npm run check:compiler-skips` (8 listed skipped functions across 1,028 files), `npm run check:rust-lint` (9 directories clean), `npm run check:cargo-locks`, `npm run check:plugin-allowlist`, `npm run guard:plugin-boundaries`, `npm run check:generated-plugin-registry`, and `npm run check:docs` (201 documents) all passed.
- **Test suites:**
  - `npm test -- --test-concurrency=4`: 2,811 passed, 1 skipped (`CBX_CORPUS` unset), 0 failed across 125 suites.
  - `node --test scripts/tauri-linux.test.mjs`: 9/9 passed.
  - `cargo test --manifest-path src-tauri/Cargo.toml --no-default-features --features custom-protocol,tauri-cef`: 167 passed, 0 failed, 3 ignored.
  - `npm run check:scene-slice` (with release `dragonfruit-cli`): passed (one cube 667 layers; two plates saved/sliced).
- **Native Linux CEF build, staging & smoke launch:** `npm run tauri:build -- --no-bundle` and `node scripts/stage-linux-build.mjs` built and staged `builds/linux/app/launch.sh`; `ldd` resolved all shared libraries for `dragonfruit-stickninja` and `libcef.so`. Launching `builds/linux/app/launch.sh` against an isolated temporary profile initialized package `0.4.3`, created the main window, attached the frontend logger, initialized ANGLE OpenGL 4.6 / WebGL2, and revealed the main window without a caller `--no-first-run` flag.

Interactive desktop UI checks (multi-plate editing, filename pattern preview, material color variants, CTB export/encoded inspector, About label, Support Studio Stages 1–3), Windows x64/NSIS build/install, and physical printer behavior remain pending.
