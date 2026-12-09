#!/bin/bash
# Stage the selected Linux build's CEF runtime beside its configured binary.
# Used by Tauri's bundle hook and by tauri-build.mjs after compile-only builds.
set -euo pipefail

cd "$(dirname "$0")/.."
BINARY_NAME=$(node -p "require('./src-tauri/tauri.conf.json').mainBinaryName || 'dragonfruit-desktop'")
BINARY_DIR="${DF_LINUX_BUILD_DIR:-${CARGO_TARGET_DIR:-src-tauri/target}/${CARGO_BUILD_TARGET:+${CARGO_BUILD_TARGET}/}release}"

if [ ! -d "$BINARY_DIR" ]; then
    echo "[bundle-cef-libs] Build directory not found: $BINARY_DIR" >&2
    exit 1
fi

# cef-dll-sys already copies its exact linked runtime into the build directory.
# Preserve that copy rather than replacing it from a different cached version.
if [ ! -f "$BINARY_DIR/libcef.so" ]; then
    # Older cef-dll-sys versions only leave the distribution in their OUT_DIR.
    # Search this build tree only: another target/profile may use a different CEF.
    CEF_OUT=$(find "$BINARY_DIR/build" -path '*/cef-dll-sys-*/out/*/libcef.so' -type f -print0 2>/dev/null \
        | xargs -0 -r ls -t 2>/dev/null | head -1) || true
    if [ -z "${CEF_OUT:-}" ]; then
        echo "[bundle-cef-libs] No CEF runtime found in $BINARY_DIR" >&2
        exit 1
    fi
    CEF_OUT=$(dirname "$CEF_OUT")
    shopt -s nullglob
    for file in "$CEF_OUT"/*.so "$CEF_OUT"/*.bin "$CEF_OUT"/*.dat "$CEF_OUT"/*.pak \
        "$CEF_OUT"/vk_swiftshader_icd.json "$CEF_OUT"/chrome-sandbox; do
        [ -f "$file" ] && cp -a "$file" "$BINARY_DIR/"
    done
    if [ -d "$CEF_OUT/locales" ]; then
        cp -a "$CEF_OUT/locales" "$BINARY_DIR/"
    fi
fi

echo "[bundle-cef-libs] CEF runtime ready beside $BINARY_DIR/$BINARY_NAME"
