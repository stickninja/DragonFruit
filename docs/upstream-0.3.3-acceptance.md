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
| Build and checks | Install dependencies and run TypeScript, unit/DOM tests, lint, i18n, docs, plugin guards, Cargo lock/lint checks, and production frontend/native builds on the integrated tree. | Pending Phase 6 verification |
| Native Linux runtime | Native Fedora 44 x86_64 CEF build, staging, launch, About identity (`0.3.3 · stickninja r1`), slicing, and CTB export/inspector readback. | Pending Phase 6 native Linux verification |
| Native Windows runtime | Windows x64/NSIS build, upgrade/install, About identity (`0.3.3 · stickninja r1`), slicing, and file-association boundary checks. | Pending Phase 6 native Windows verification |
| Physical printer behavior | Verify real-machine CTB output and print behavior on supported hardware separately from encoded-file checks. | Pending Phase 6 physical printer verification |

## Checks actually performed

No Phase 6 verification checks have been recorded yet for `0.3.3 · stickninja r1`. Record completed checks here only after they are performed. Physical printer behavior remains separate from encoded-file verification.
