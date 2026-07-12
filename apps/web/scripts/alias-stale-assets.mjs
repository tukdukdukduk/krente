import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";

const assets = path.resolve(import.meta.dirname, "../dist/assets");
const files = await readdir(assets);
const css = files.find((file) => /^index-.*\.css$/.test(file));
const js = files.find((file) => /^index-.*\.js$/.test(file));

if (!css || !js) throw new Error("Web app build assets were not found.");

// Cloudflare can briefly serve an older HTML shell while a new deployment
// propagates. Keep the recent entry filenames alive so those clients still
// receive CSS/JS instead of the SPA HTML fallback.
const oldCss = [
  "index-C8pvSsJ6.css",
  "index-DT3b5K_u.css",
  "index-Bvv1CfkF.css",
  "index-Dih_Iesd.css",
  "index-CFA_fhgE.css",
];
const oldJs = [
  "index-ldvrVGzp.js",
  "index-2733YTgK.js",
  "index-DW8OdP8R.js",
  "index-VcGDJhtW.js",
  "index-HGHjf1Bl.js",
];

const aliases = [
  ...oldCss.filter((file) => file !== css).map((file) => [css, file]),
  ...oldJs.filter((file) => file !== js).map((file) => [js, file]),
];

await Promise.all(
  aliases.map(([source, target]) =>
    copyFile(path.join(assets, source), path.join(assets, target)),
  ),
);
