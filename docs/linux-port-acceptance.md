# Local Linux bring-up record

Status: **local candidate available for review; not accepted**. On 2026-10-25 the user authorized Linux
porting “at least for this system”. The scope is the existing unpublished
package **0.4.3**, upstream **0.1.17**, **stickninja r3** candidate on Fedora 44
x86_64 in a GNOME Wayland session. The CEF backend uses X11/XWayland as described
in [ADR-0040](adr/0040-linux-cef-windowing-x11.md).

This authorization does not accept Phase 0.5, change accepted Support Studio
Stages 1–3, authorize Stage 4, or authorize a version bump or release. Windows
verification remains Windows evidence. See the [roadmap](fork-roadmap.md),
[build identity and storage rules](dev/fork-builds.md), and [source build
instructions](getting-started/building-from-source.md#local-linux-bring-up-fedora).

## Checks performed on 2026-10-25

| Check | Result and limits |
| --- | --- |
| Build tools | Official Node 22.23.2 archive checksum verified; Node 22.23.2/npm 10.9.8 and host Rust 1.97.0 installed locally. No shell profile changes. |
| Fedora development prerequisites | GCC/G++, Make, CMake, pkg-config, GTK 3 development files, and OpenSSL development files installed and verified. |
| JavaScript dependencies | `npm ci` passed, installing 646 packages without changing the lockfile. Linux SWC, Tauri CLI, and esbuild binaries were confirmed. |
| Frontend production build and type checking | `npm run build:tauri` passed: Next compilation, TypeScript checking, all 15 static pages, and frontend staging completed. Archived local build artifacts are excluded from the application TypeScript input. |
| Focused frontend tests | 110/110 passed. These do not exercise native CEF or desktop interactions. |
| Full frontend unit suite | Passed with concurrency limited to 4: 1,999 passed, 1 skipped, 0 failed (2,000 total tests; 68 suites). Chitubox corpus/fixture checks requiring absent local inputs were not performed. |
| Repository gates | `npm run check:lint` passed across 43 directories with no errors or warnings. `npm run check:plugin-allowlist`, `npm run guard:plugin-boundaries`, and `npm run check:generated-plugin-registry` passed. |
| Linux build/staging script tests | `node --test scripts/tauri-linux.test.mjs` passed 9/9 fixture tests, covering CEF/compile-only selection, target paths, fork Flatpak guard and explicit packaging suppression, unchanged Windows backend selection and non-Linux sentinel behavior, failure/stale-output handling, CEF staging, and the local launcher. These are fixture checks, not native runtime evidence. Node and Bash syntax checks passed. |
| Documentation accuracy | `npm run check:docs` passed: 170 documents match the codebase. |
| Native CEF compilation | `npm run tauri:build -- --no-bundle` passed through the full frontend/native pipeline, both initially and after the first-run startup fix. The final release native compilation completed in 2 minutes 43 seconds with existing warnings. No installer was produced. |
| Fork binary name and adjacent CEF runtime files | Built `src-tauri/target/release/dragonfruit-stickninja` as an ELF 64-bit x86_64 executable. `node scripts/stage-linux-build.mjs` passed and produced `builds/linux/app/launch.sh`; loader checks on the staged executable and `libcef.so` resolved every shared-library dependency. The final corrected executable is staged: source/staged binary hashes match, and all 232 staged CEF/resource/locale files independently match the current release output. |
| Native first-run startup and identity | Initial clean-profile CEF launch exited with code 28. The corrected final executable then launched from its release directory with a brand-new isolated profile and no caller-supplied `--no-first-run` flag. Its native log identified package 0.4.3; the native main window, frontend logger, and hardware-accelerated ANGLE initialized, and the welcome screen showed `0.1.17 · stickninja r3`. Closing through the app UI exited with code 0. |
| Native UI and About | With the external `--no-first-run` flag on the initial staged build, onboarding completed, an official Saturn 2 preset and default material were added in an isolated test profile, and a synthetic embedded VOXL scene rendered using hardware-accelerated ANGLE. Settings/About showed `0.1.17 · stickninja r3`; this About identity was subsequently confirmed again in the corrected final staged app. |
| Local desktop entry | The installed, validated current-user fork application-menu entry launched the final corrected staged executable through GIO from outside the repository with a fresh isolated profile and no caller first-run flag. Its binary hash matched the final build; native package 0.4.3, main-window creation, frontend logger, and ANGLE initialization were confirmed. Graceful close was not established by this menu-launch check; the separate app-UI close checks above passed. This does not establish a distributable package install or upgrade. |
| Native open/save dialogs | Slice to File opened the native portal Save dialog; the user saved the CTB output and export completed. A native Open dialog has not been checked. |
| Synthetic scene slice, CTB export, and encoded layer inspector | The synthetic box exported as a 189,588-byte encrypted CTB V5 file with 40 layers at 7680 × 4320, 0.05 mm layer height, and 5 bottom layers. Printing showed a nonempty preview and layer 1/40. The encoded inspector showed layer 1 at Z 0.05 mm/exposure 25 seconds and layer 40 at Z 2 mm/exposure 2 seconds. Standalone STL/model-file import was not checked. |
| Independent CTB readback | A separate Python/OpenSSL reader based on the pinned plugin format implementation parsed/decrypted all 40 layer settings: 600 numeric comparisons passed, and 30/30 first/last-layer inspector values matched. All 40 raster RLE payloads fully decoded to 7680 × 4320 pixels with 123,201 lit pixels each; both embedded previews decoded, and 93 container ranges were valid and nonoverlapping. This was a separately implemented reader of the same format specification, not UVtools or another external decoder. |
| Profile persistence and scene save/reload | The native Save Scene → Overwrite Loaded Scene flow saved the synthetic VOXL, which parsed with one embedded mesh. After closing through the app UI (exit 0), the full staging helper ran and the corrected staged launcher reopened the saved VOXL in the same isolated profile without a caller first-run flag. The box, 40 layers, 0.20 mL estimate, active Saturn 2 printer/default material, and completed onboarding persisted. The stored profile JSON string was exactly identical before/after restart. This verifies only the synthetic local workflow. |
| Autosave recovery and launcher working directory | The corrected staged launcher started successfully from outside the repository, showing the recent file and synthetic autosave recovery dialog. Restore loaded the one-box scene with 40 layers and a 0.20 mL estimate. Closing through the UI and discarding synthetic changes exited with code 0. |
| Physical printer behavior | Not performed. |
| Distributable Linux package install/upgrade | Not performed. |

## Remaining local acceptance checks

- Exercise the native Open dialog and standalone model-file import.

The single synthetic CTB/VOXL workflow does not verify the full format, printer,
or profile matrix, or physical printer behavior.

Keep logs, screenshots, synthetic fixtures, and exported review artifacts in
ignored `builds/linux/`. Public evidence must omit personal paths, device files,
and private scenes. Record incomplete or blocked checks explicitly; automated
checks do not establish manual desktop or physical printer behavior.
