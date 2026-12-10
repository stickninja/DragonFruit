# Building from Source

This guide is for contributors and power users who want the latest bleeding-edge DragonFruit code.

If you only want to use DragonFruit, use prebuilt releases from the [Installation](installation.md) page.

## Prerequisites

Install the following before building:

- **Git**
- **Node.js** 22.23.2 or later in the 22.x series and `npm`, matching `package.json`. Local Linux bring-up uses Node 22.23.2/npm 10.9.8.
- **Rust toolchain** 1.97.0 via `rustup`, matching `rust-toolchain.toml`. On Windows, install the MSVC target, Visual Studio C++ Build Tools, a Windows SDK, and CMake.
- **Platform-specific Tauri system dependencies**

<<<<<<< HEAD
On Windows, run the build from a normal user terminal with Node, Rust, and the Visual Studio C++ environment on that terminal's `PATH`.

!!! tip
      If desktop build steps fail early, the most common cause is missing Tauri system dependencies on your OS.
=======
> [!TIP]
> If desktop build steps fail early, the most common cause is missing Tauri system dependencies on your OS.
>>>>>>> 968a73d9

## 1) Clone the repository

1. Clone `Open-Resin-Alliance/DragonFruit`.
2. Enter the repository root.

## 2) Install JavaScript dependencies

Install frontend/tooling dependencies:

- `npm ci`

## 3) Optional: initialize plugin submodules

Some complex plugin integrations may be included as submodules under `plugins/`.

If you are working on those integrations, initialize/update submodules.
If not, DragonFruit can still run/build with available plugins and skips missing ones.

## 4) Run desktop development mode

Start the Tauri desktop app in development mode:

- `npm run tauri:dev`

This launches the desktop runtime and enables iterative frontend + backend development.

## 5) Build production artifacts

To create a release-style desktop build for your current OS:

- `npm run tauri:build`

Common outputs by platform:

- **Windows:** `.exe` (NSIS)
- **macOS:** `.dmg`
- **Linux:** local native CEF build for this fork; see the Fedora workflow below. The inherited upstream Flatpak recipe is not a validated fork package.

### First stickninja fork package (Windows)

The fork's `0.1.0` package is a manual, unsigned Windows x64 NSIS release. Use Node **22.23.1** to match the release CI version, along with the Windows Rust/MSVC, C++ Build Tools, SDK, and CMake prerequisites above. In the fork checkout, `npm version <version> --no-git-tag-version` updates the npm package and lockfile and runs the repository's version sync for Tauri and Cargo. Review those changes before building; do not create a Git tag as part of this command.

On a supported Windows x64 build host, `npx tauri build --bundles nsis` produces the installer for the default host target. The fork uses a separate app identity and app data. Its first installer does not register `.voxl` file associations or COM thumbnails, and it does not migrate profiles automatically. Updates are manual from the fork's releases until a fork-specific signed updater is available.

The inherited macOS and Flatpak recipes describe the upstream project. The original-repository-only release, nightly, and docs workflows intentionally skip publishing in this fork. The 0.1.0 Windows x64 optimized build and silent installation check passed; validate artifacts after any local change.

### Local Linux bring-up (Fedora)

The user authorized local Fedora 44 x86_64 bring-up of package 0.4.3 /
stickninja r3, based on upstream 0.1.17. This is an unpublished candidate;
consult the [Linux check record](../linux-port-acceptance.md) for what has
actually passed. It does not establish support for other Linux distributions
or a tested installation package.

This build deliberately uses CEF, rather than WebKitGTK. The native wrapper
selects the CEF feature set automatically. CEF requires an X11 display and runs
through XWayland in a Wayland desktop session; see
[ADR-0040](../adr/0040-linux-cef-windowing-x11.md).

Install the Fedora compiler and development prerequisites:

```bash
sudo dnf install gcc gcc-c++ make cmake pkgconf-pkg-config gtk3-devel openssl-devel
```

Use Node 22.23.2/npm 10.9.8 and the Linux host Rust 1.97.0 toolchain on your
terminal's `PATH`. To select the host toolchain without installing the Apple
targets listed in the repository toolchain file:

```bash
rustup toolchain install 1.97.0 --profile minimal
export RUSTUP_TOOLCHAIN=1.97.0-x86_64-unknown-linux-gnu
npm ci
```

Compile without creating an installer, then stage and launch the local app:

```bash
CARGO_BUILD_JOBS=4 npm run tauri:build -- --no-bundle
node scripts/stage-linux-build.mjs
builds/linux/app/launch.sh
```

The staging step copies the fork executable and CEF runtime files together. Its
launcher sets the library search path for that local copy. See the [staging
contract](../dev/fork-builds.md#linux-local-staging) for target-path options.

The default native output is `src-tauri/target/release/dragonfruit-stickninja`.
Keep staged app copies, review outputs, and diagnostics under ignored `builds/linux/` and
locally installed tools under `builds/toolchains/`; see [fork build
storage](../dev/fork-builds.md#local-build-storage). Keep the candidate's package
and display versions unchanged. Its identifier remains
`io.github.stickninja.dragonfruit`, product name `DragonFruit (stickninja)`, and
binary name `dragonfruit-stickninja`. Updates remain manual; no upstream update
feed is configured.

On Linux, the wrapper treats `--bundles none` as `--no-bundle`; both skip installers and
Flatpak packaging while retaining CEF runtime staging. `DF_SKIP_LOCAL_FLATPAK=1`
also suppresses the optional Flatpak step. Automatic Flatpak packaging is
disabled for the fork identifier because the inherited Flatpak metadata uses
the upstream identity. Do not use that upstream package as a fork installer.

## 6) Useful verification commands

Run checks before opening a PR:

- `npm run check:lint`
- `npm run test`
- `npm run check:docs`

The full `npm run lint` still reports pre-existing problems; the scoped
`check:lint` command is the repository gate.

## Common build issues

If a source build fails:

1. Re-check Tauri prerequisites for your platform.
2. Confirm Rust and Node are installed and on `PATH`.
3. Remove stale dependency/build caches, then reinstall.
4. Search existing reports or open a new issue:
   - https://github.com/Open-Resin-Alliance/DragonFruit/issues

## Next steps

- For user install paths and release channels, see [Installation](installation.md).
- For architecture and internals, continue to the Developer Guide.
