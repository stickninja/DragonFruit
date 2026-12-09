import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const linux = { skip: process.platform !== "linux" };

function fixture(t, identifier = "io.github.stickninja.dragonfruit") {
  const root = mkdtempSync(path.join(os.tmpdir(), "dragonfruit-linux-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "scripts"));
  mkdirSync(path.join(root, "src-tauri"));
  mkdirSync(path.join(root, "bin"));
  writeFileSync(path.join(root, "src-tauri", "tauri.conf.json"), JSON.stringify({
    identifier, mainBinaryName: "dragonfruit-stickninja",
  }));
  for (const script of ["tauri-build.mjs", "macos-embed-appex.mjs", "bundle-cef-libs.sh", "stage-linux-build.mjs"]) {
    cpSync(path.join(scriptsDir, script), path.join(root, "scripts", script));
  }
  return root;
}

function executable(file, source) {
  writeFileSync(file, source);
  chmodSync(file, 0o755);
}

function wrapper(t, args, extraEnv = {}) {
  const root = fixture(t, extraEnv.DF_TEST_IDENTIFIER);
  const log = path.join(root, "calls.jsonl");
  const mock = `#!${process.execPath}
import fs from 'node:fs';
fs.appendFileSync(process.env.DF_TEST_LOG, JSON.stringify({cmd:process.argv[1].split('/').pop(),args:process.argv.slice(2),dir:process.env.DF_LINUX_BUILD_DIR})+'\\n');
process.exit(Number(process.env.DF_TEST_EXIT ?? 0));
`;
  // Node recognises the import because these mocks have .mjs filenames behind
  // executable shims; no shell quoting of forwarded arguments is involved.
  writeFileSync(path.join(root, "bin", "mock.mjs"), mock);
  for (const command of ["npx", "bash", "flatpak-builder", "appstreamcli", "desktop-file-validate"]) {
    executable(path.join(root, "bin", command), `#!/bin/sh\nexec '${process.execPath}' '${path.join(root, "bin", "mock.mjs")}' "$@"\n`);
  }
  const result = spawnSync(process.execPath, [path.join(root, "scripts", "tauri-build.mjs"), ...args], {
    cwd: root, encoding: "utf8", env: { ...process.env, PATH: `${path.join(root, "bin")}:${process.env.PATH}`,
      DF_TEST_LOG: log, CARGO_BUILD_TARGET: "", CARGO_TARGET_DIR: "", ...extraEnv },
  });
  return { root, result, calls: existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map(JSON.parse) : [] };
}

test("compile-only shorthand selects CEF and skips bundles/Flatpak", linux, (t) => {
  const { result, calls } = wrapper(t, ["--bundles", "none"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(calls[0].args, ["tauri", "build", "--no-bundle", "--", "--no-default-features", "--features", "custom-protocol,tauri-cef"]);
  assert.equal(calls.length, 2); // Tauri plus runtime staging, no Flatpak.
  assert.deepEqual(calls[1].args, ["scripts/bundle-cef-libs.sh"]);
});

test("Linux staging follows selected target, debug profile and target root", linux, (t) => {
  const { result, calls } = wrapper(t, ["--no-bundle", "--debug", "--target", "x86_64-unknown-linux-gnu"], { CARGO_TARGET_DIR: "/tmp/df-selected-target" });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls[0].dir, "/tmp/df-selected-target/x86_64-unknown-linux-gnu/debug");
  assert.equal(calls[1].dir, calls[0].dir);
});

test("compile-only and explicit skip also suppress upstream Flatpak packaging", linux, (t) => {
  for (const [args, env] of [
    [["--no-bundle"], {}],
    [["--bundles", "rpm"], { DF_SKIP_LOCAL_FLATPAK: "1" }],
  ]) {
    const { result, calls } = wrapper(t, args, { DF_TEST_IDENTIFIER: "org.openresinalliance.dragonfruit", ...env });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(calls.length, 2);
  }
});

test("fork never automatically invokes the official-identity Flatpak recipe", linux, (t) => {
  const { result, calls } = wrapper(t, ["--bundles", "rpm"]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls.length, 2);
  assert.ok(!calls[0].args.includes("--no-bundle"));
});

test("Windows target retains its existing backend and gets no Linux staging", linux, (t) => {
  const { result, calls } = wrapper(t, ["--target", "x86_64-pc-windows-msvc", "--bundles", "nsis"]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls.length, 1);
  assert.ok(!calls[0].args.includes("--no-default-features"));
});

test("non-Linux bundles-none sentinel retains default-bundle behavior", linux, (t) => {
  for (const target of ["x86_64-pc-windows-msvc", "x86_64-apple-darwin"]) {
    const { result, calls } = wrapper(t, ["--target", target, "--bundles", "none"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].args, ["tauri", "build", "--target", target]);
  }
});

test("failed native builds never stage stale output", linux, (t) => {
  const { result, calls } = wrapper(t, ["--no-bundle"], { DF_TEST_EXIT: "7" });
  assert.equal(result.status, 7);
  assert.equal(calls.length, 1);
});

test("CEF staging preserves the linked runtime and never borrows another target", linux, (t) => {
  const root = fixture(t);
  const selected = path.join(root, "selected");
  mkdirSync(selected);
  writeFileSync(path.join(selected, "libcef.so"), "linked CEF");
  const run = () => spawnSync("bash", [path.join(root, "scripts", "bundle-cef-libs.sh")], {
    encoding: "utf8", env: { ...process.env, DF_LINUX_BUILD_DIR: selected },
  });
  assert.equal(run().status, 0);
  assert.equal(readFileSync(path.join(selected, "libcef.so"), "utf8"), "linked CEF");
  rmSync(path.join(selected, "libcef.so"));
  const other = path.join(root, "src-tauri", "target", "other", "release", "build", "cef-dll-sys-old", "out", "cef_linux_x86_64");
  mkdirSync(other, { recursive: true });
  writeFileSync(path.join(other, "libcef.so"), "wrong target");
  assert.equal(run().status, 1);
  assert.equal(existsSync(path.join(selected, "libcef.so")), false);
});

test("local staging copies CEF and launches from any directory with spaced arguments", linux, (t) => {
  const root = fixture(t);
  const source = path.join(root, "Cargo output with spaces");
  mkdirSync(path.join(source, "locales"), { recursive: true });
  for (const file of ["libcef.so", "icudtl.dat", "resources.pak", "locales/en-US.pak"]) {
    writeFileSync(path.join(source, file), file);
  }
  executable(path.join(source, "dragonfruit-stickninja"), '#!/bin/sh\nprintf "%s\\n" "$LD_LIBRARY_PATH" "$@"\n');
  const result = spawnSync(process.execPath, [path.join(root, "scripts", "stage-linux-build.mjs"), source], {
    encoding: "utf8", env: { ...process.env, PATH: `${path.join(root, "bin")}:${process.env.PATH}` },
  });
  assert.equal(result.status, 0, result.stderr);
  const app = path.join(root, "builds", "linux", "app");
  assert.equal(readFileSync(path.join(app, "libcef.so"), "utf8"), "libcef.so");
  assert.equal(readFileSync(path.join(app, "locales", "en-US.pak"), "utf8"), "locales/en-US.pak");
  const launched = spawnSync(path.join(app, "launch.sh"), ["--example", "a file.voxl"], { cwd: os.tmpdir(), encoding: "utf8" });
  assert.equal(launched.status, 0, launched.stderr);
  assert.ok(launched.stdout.split("\n")[0].startsWith(app));
  assert.deepEqual(launched.stdout.trim().split("\n").slice(1), ["--example", "a file.voxl"]);
});
