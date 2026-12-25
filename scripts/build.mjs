import { existsSync } from "node:fs";
import { cp, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";

const root = path.resolve(import.meta.dirname, "..");
const extensionsDir = path.join(root, "extensions");
const distDir = path.join(root, "dist");

async function listExtensions() {
  const entries = await readdir(extensionsDir, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

async function listEntryPoints(srcDir) {
  if (!existsSync(srcDir)) return [];
  const entries = await readdir(srcDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts"))
    .map((entry) => path.join(srcDir, entry.name));
}

async function buildExtension(name) {
  const sourceDir = path.join(extensionsDir, name);
  const outDir = path.join(distDir, name);
  const manifest = path.join(sourceDir, "manifest.json");
  const publicDir = path.join(sourceDir, "public");

  if (!existsSync(manifest)) {
    throw new Error(`Missing manifest.json in extensions/${name}/`);
  }

  await rm(outDir, { recursive: true, force: true });

  if (existsSync(publicDir)) {
    await cp(publicDir, outDir, { recursive: true });
  }
  await cp(manifest, path.join(outDir, "manifest.json"));

  const entryPoints = await listEntryPoints(path.join(sourceDir, "src"));
  if (entryPoints.length > 0) {
    await build({ entryPoints, outdir: outDir, bundle: true, format: "iife" });
  }

  console.log(`Built ${name} -> dist/${name}`);
}

async function main() {
  const [requested] = process.argv.slice(2);
  const available = await listExtensions();

  if (requested !== undefined && !available.includes(requested)) {
    throw new Error(
      `Extension "${requested}" not found. Available: ${available.join(", ") || "none"}`,
    );
  }

  const names = requested === undefined ? available : [requested];
  if (names.length === 0) {
    console.log("No extensions to build.");
  }
  for (const name of names) {
    await buildExtension(name);
  }
}

try {
  await main();
} catch (error) {
  console.error(`Build failed: ${error.message}`);
  process.exitCode = 1;
}
