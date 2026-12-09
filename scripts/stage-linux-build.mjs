#!/usr/bin/env node
/** Copy a completed native CEF build to builds/linux/app with a relative launcher. */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(path.join(repoRoot, "src-tauri", "tauri.conf.json"), "utf8"));
const binaryName = config.mainBinaryName ?? "dragonfruit-desktop";
const targetRoot = process.env.CARGO_TARGET_DIR
  ? path.resolve(repoRoot, "src-tauri", process.env.CARGO_TARGET_DIR)
  : path.join(repoRoot, "src-tauri", "target");
const sourceDir = path.resolve(process.argv[2] ?? process.env.DF_LINUX_BUILD_DIR ?? path.join(
  targetRoot,
  ...(process.env.CARGO_BUILD_TARGET ? [process.env.CARGO_BUILD_TARGET] : []),
  "release",
));
const appDir = path.join(repoRoot, "builds", "linux", "app");

if (process.platform !== "linux") throw new Error("Linux runtime staging requires a Linux host.");
for (const required of [binaryName, "libcef.so", "icudtl.dat", "locales"]) {
  if (!existsSync(path.join(sourceDir, required))) {
    throw new Error(`Incomplete Linux build: ${path.join(sourceDir, required)} is missing.`);
  }
}
if (sourceDir === appDir) throw new Error("Select the Cargo output directory as the staging source.");
mkdirSync(appDir, { recursive: true });

for (const name of readdirSync(sourceDir)) {
  if (name === binaryName || name === "locales" || name === "chrome-sandbox"
    || name === "vk_swiftshader_icd.json" || /\.(so(?:\.[\d.]+)?|pak|bin|dat)$/.test(name)) {
    cpSync(path.join(sourceDir, name), path.join(appDir, name), { recursive: true, force: true });
  }
}

const quoteShell = (value) => `'${value.replaceAll("'", "'\\''")}'`;
writeFileSync(path.join(appDir, "launch.sh"), `#!/bin/sh
set -eu
APP_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
export LD_LIBRARY_PATH="$APP_DIR\${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
exec "$APP_DIR/"${quoteShell(binaryName)} "$@"
`, { mode: 0o755 });
console.log(`[stage-linux-build] Local app: ${appDir}`);
console.log(`[stage-linux-build] Launch: ${path.join(appDir, "launch.sh")}`);
