import { build, context } from "esbuild";
import { cpSync, mkdirSync } from "node:fs";

const watch = process.argv.includes("--watch");

const options = {
  entryPoints: {
    content: "src/content.ts",
    popup: "src/popup/popup.ts",
  },
  outdir: "dist",
  bundle: true,
  format: "iife",
  target: "chrome110",
  sourcemap: watch ? "inline" : false,
  minify: !watch,
  logLevel: "info",
};

function copyStaticAssets() {
  mkdirSync("dist", { recursive: true });
  cpSync("manifest.json", "dist/manifest.json");
  cpSync("src/content.css", "dist/content.css");
  cpSync("src/popup/popup.html", "dist/popup.html");
  cpSync("src/popup/popup.css", "dist/popup.css");
  cpSync("icons", "dist/icons", { recursive: true });
}

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  copyStaticAssets();
  console.log("Watching for changes...");
} else {
  await build(options);
  copyStaticAssets();
  console.log("Build complete.");
}
