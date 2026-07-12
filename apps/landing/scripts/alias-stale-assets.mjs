import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";

const assets = path.resolve(import.meta.dirname, "../dist/assets");
const files = await readdir(assets);
const css = files.find((file) => /^index-.*\.css$/.test(file));
const js = files.find((file) => /^index-.*\.js$/.test(file));

if (!css || !js) throw new Error("Landing build assets were not found.");

const oldCss = [
  "index-CFR_lzD9.css",
  "index-C9Ia6XeN.css",
  "index-D9_xmOHu.css",
  "index-DCELIyT1.css",
  "index-WoJ7CpHX.css",
  "index-yxYU9zyw.css",
  "index-D_M0k-3m.css",
  "index-Dl2ECIA6.css",
  "index-CTfocyw1.css",
];
const oldJs = [
  "index-4zvR0S35.js",
  "index-CMHDDRcE.js",
  "index-Dcof7LM0.js",
  "index-DrAI0Eur.js",
  "index-DdVkxdhk.js",
  "index-kBISf2fh.js",
  "index-p87YxVWy.js",
  "index-2dKNBk1e.js",
  "index-DojGhjcG.js",
  "index-w-an8jX_.js",
];

await Promise.all([
  ...oldCss.map((file) => copyFile(path.join(assets, css), path.join(assets, file))),
  ...oldJs.map((file) => copyFile(path.join(assets, js), path.join(assets, file))),
]);
