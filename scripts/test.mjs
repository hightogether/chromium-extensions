import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "esbuild";

const root = path.resolve(import.meta.dirname, "..");
const extensionsDir = path.join(root, "extensions");

/** Every extensions/<name>/test/*.test.ts. */
async function listTests() {
  const tests = [];
  for (const name of await readdir(extensionsDir)) {
    const testDir = path.join(extensionsDir, name, "test");
    if (!existsSync(testDir)) continue;
    const files = await readdir(testDir);
    tests.push(...files.filter((file) => file.endsWith(".test.ts")).map((file) => path.join(testDir, file)));
  }
  return tests;
}

// The tests are bundled first because Node cannot follow the imports without extension.
const outdir = await mkdtemp(path.join(tmpdir(), "extension-tests-"));
try {
  const entryPoints = await listTests();
  const { metafile } = await build({
    entryPoints,
    outdir,
    outbase: extensionsDir,
    outExtension: { ".js": ".mjs" },
    bundle: true,
    platform: "node",
    format: "esm",
    sourcemap: "inline",
    metafile: true,
    absWorkingDir: root,
  });
  const files = Object.keys(metafile.outputs).map((file) => path.resolve(root, file));
  const { status } = spawnSync(process.execPath, ["--enable-source-maps", "--test", ...files], { stdio: "inherit" });
  process.exitCode = status ?? 1;
} finally {
  await rm(outdir, { recursive: true, force: true });
}
