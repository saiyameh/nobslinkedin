import { build, context } from "esbuild";
import { cpSync, mkdirSync, rmSync, watchFile } from "node:fs";

const watching = process.argv.includes("--watch");
const staticAssets = [
  ["manifest.json", "dist/manifest.json"],
  ["src/content.css", "dist/content.css"],
  ["src/popup/popup.html", "dist/popup.html"],
  ["src/popup/popup.css", "dist/popup.css"],
  ["icons/icon16.png", "dist/icons/icon16.png"],
  ["icons/icon48.png", "dist/icons/icon48.png"],
  ["icons/icon128.png", "dist/icons/icon128.png"],
];

const options = {
  entryPoints: {
    content: "src/content.ts",
    popup: "src/popup/popup.ts",
  },
  outdir: "dist",
  bundle: true,
  format: "iife",
  target: "chrome110",
  sourcemap: watching ? "inline" : false,
  minify: !watching,
  logLevel: "info",
};

function copyStaticAssets() {
  mkdirSync("dist", { recursive: true });
  for (const [source, destination] of staticAssets) {
    cpSync(source, destination, { recursive: true });
  }
}

if (watching) {
  const ctx = await context(options);
  await ctx.watch();
  copyStaticAssets();
  for (const [source] of staticAssets) watchFile(source, { interval: 250 }, copyStaticAssets);
  console.log("Watching for changes...");
} else {
  rmSync("dist", { force: true, recursive: true });
  await build(options);
  copyStaticAssets();
  console.log("Build complete.");
}
