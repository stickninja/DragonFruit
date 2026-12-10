# Fork build versioning

This fork retains a separate installed app identity while integrating upstream code. `package.json` is the source for three distinct values:

- `version` is the monotonic package version. `scripts/sync-app-version.mjs` copies it into the Tauri bundle and Rust package. The current `v0.3.3` (+ PR `#1136`) parity candidate uses `0.4.3`, retaining continuity with earlier `0.4.x` fork packages, including `0.4.2`.
- `upstreamVersion` identifies the upstream code baseline, currently `0.3.3`.
- `forkRevision` identifies a fork design iteration on that baseline, currently `1`. The current candidate UI combines these as `0.3.3 · stickninja r1`.

`next.config.ts` exposes the values to the frontend. `src/config/forkVersion.ts` forms the shared display label used by the About panel and empty-scene welcome screen, while copied build diagnostics retain the internal package version. Bump `version` for each installable upgrade; change `upstreamVersion` only when the baseline changes, and increment `forkRevision` when shipping another fork iteration on the same baseline. Do not let a sync script copy the display version into a package manifest.

On 2026-10-16 the user requested the r2 label and package 0.4.2 to distinguish
the corrected review candidate from older r1 installations. This is an
unreleased test candidate, not phase acceptance or release authorization. Version
metadata alone does not establish that a new build was installed: launch through
the normal shortcut and verify the About label, its build-ref tooltip, and copied
package diagnostics in that running window. Filesystem hashes from a different
launch context do not establish which build the user opened. Keep any package
cache or device-specific paths out of public records.

On 2026-10-17 the user authorized r3/package 0.4.3 for the continued support
geometry correction. Its production frontend and Windows x64/NSIS build passed
from source `07bb38ba`. Native setup completed successfully in the normal
installation; its welcome badge, subsequent native About reading, and executable
identity confirmed installed r3. No build-ref tooltip or copied diagnostics were
captured in that About check; package 0.4.3 is established by build metadata.
The user accepted Support Studio Stages 2/3 together on 2026-10-17, reporting
optimization working; remaining refinement is support-size/auto-support preset
tuning. Earlier r2/package 0.4.2 evidence retains its historical identity. This
remains an unpublished candidate; Phase 0.5 overall is unaccepted, and no public
release or next-stage implementation is authorized.

The bundle uses `io.github.stickninja.dragonfruit`, `DragonFruit (stickninja)`, and `dragonfruit-stickninja`. Its Windows bundle omits official `.voxl` association and COM registration. Updates remain manual through the fork releases page; no upstream updater key or feed is configured. The current Phase 0.5 parity acceptance record is [Upstream 0.3.3 parity acceptance](../upstream-0.3.3-acceptance.md) (superseding the earlier [0.1.17 record](../upstream-0.1.17-acceptance.md)), and the release boundary is in the [fork roadmap](../fork-roadmap.md).

## Local build storage

Store installers, review artifacts, and private build diagnostics in the
repository-local `builds/` directory, which stays untracked. Keep each review's
artifacts together; existing folders are `support-studio-bracing/`,
`support-studio-cluster/`, and `support-studio-grid/`. Record only shareable
verification results in the relevant acceptance document; keep personal paths,
device files, and their contents out of public documentation and commits.

`builds/windows-migration-cache/` archives local Windows dependency and build
caches separately from active dependencies. These archives preserve migration
material; they do not establish a working Linux environment. Store local Linux
builds, synthetic test inputs, exported files, and private diagnostics under
`builds/linux/`; locally installed build tools belong under `builds/toolchains/`.
Neither location adds a profile store or changes the app's existing
[persistence contract](data-storage.md). Historical Windows verification and stage
acceptance records retain their original scope; this workspace cleanup does not
accept Phase 0.5 or authorize the next stage or a release.

## Local Linux candidate

The user authorized bring-up on Fedora 44 x86_64 on 2026-10-25. The candidate
retains package 0.4.3, upstream 0.1.17, stickninja r3, and the fork bundle identity
above. Build and runtime results belong in the [Linux bring-up
record](../linux-port-acceptance.md); a successful local build does not establish
a tested installer or broader distribution support. The fork's update policy
remains manual, with no upstream updater feed enabled.

The [source build guide](../getting-started/building-from-source.md#local-linux-bring-up-fedora)
describes the local CEF workflow and its prerequisites. This backend runs as an
X11 application, including under XWayland on a Wayland desktop; see
[ADR-0040](../adr/0040-linux-cef-windowing-x11.md).

### Linux local staging

Use `scripts/stage-linux-build.mjs` after a native CEF build when you need a
local launch directory for review. It stages the configured
`mainBinaryName` executable, CEF shared libraries, Chromium resources, and
locales into ignored `builds/linux/app/`, then writes `launch.sh`. This directory
is a local review artifact, not an installer or a portable distribution.

```bash
node scripts/stage-linux-build.mjs
builds/linux/app/launch.sh
```

The optional argument is the completed native artifact directory. Without it,
`DF_LINUX_BUILD_DIR` supplies an explicit source directory when set; otherwise
the helper resolves `CARGO_TARGET_DIR` (otherwise `src-tauri/target`), followed by
`CARGO_BUILD_TARGET` when set, then `release`. Pass the directory explicitly if
the build used a command-line target not retained in the environment. Relative
`CARGO_TARGET_DIR` values resolve from `src-tauri`, matching Cargo's build
working directory; an absolute value avoids that ambiguity. The build
wrapper and `scripts/bundle-cef-libs.sh` use the selected target directory and
configured binary name rather than an upstream executable name.

The default native binary is
`src-tauri/target/release/dragonfruit-stickninja`. Cargo's compilation cache can
remain in that ignored target directory; `builds/linux/` holds the staged app,
review outputs, and private diagnostics.

`launch.sh` resolves its own directory and sets `LD_LIBRARY_PATH` for the staged
CEF files. System runtime dependencies and desktop behavior still require
validation on the target system; staging does not change system libraries.

Linux CEF initialization in `src-tauri/src/main.rs` supplies Chromium's
`--no-first-run` argument internally. The pinned CEF build otherwise exits on
first launch with a clean profile; normal local launch does not need a caller
workaround flag.

On Linux, compile-only `--no-bundle` (including the wrapper alias `--bundles none`) still
stages CEF runtime files alongside the compiled native binary but skips
installer/Flatpak packaging. `DF_SKIP_LOCAL_FLATPAK=1` disables the optional
Flatpak step as well. The wrapper never automatically packages the fork with
the upstream Flatpak identifier; those inherited assets require a separate fork
packaging change and validation. See the [source build
guide](../getting-started/building-from-source.md#local-linux-bring-up-fedora)
and [Linux check record](../linux-port-acceptance.md).
