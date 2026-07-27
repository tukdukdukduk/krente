import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const assets = path.resolve(import.meta.dirname, "../dist/assets");
const files = await readdir(assets);
const liveAssets = new Set(files);
const liveApp = "https://app.centralee.com";
const knownMissingAssets = ["FreelancerTypePage-Oyz4Ov5r.js"];

async function keepLiveAsset(name) {
  if (liveAssets.has(name)) return;
  liveAssets.add(name);

  const response = await fetch(`${liveApp}/assets/${name}`);
  if (!response.ok || response.headers.get("content-type")?.includes("text/html")) {
    const match = name.match(/^(.*)-[A-Za-z0-9_-]{8}\.(js|css)$/);
    const replacement = match
      ? files.find((file) => file !== name && file.startsWith(`${match[1]}-`) && file.endsWith(`.${match[2]}`))
      : undefined;
    if (!replacement) throw new Error(`Could not preserve or replace live asset ${name}`);
    const contents = await readFile(path.join(assets, replacement));
    await writeFile(path.join(assets, name), contents);
    if (name.endsWith(".js")) {
      const imports = new TextDecoder().decode(contents).matchAll(/(?:["']\.\/|assets\/)([A-Za-z0-9_-]+\.(?:js|css))/g);
      await Promise.all([...imports].map((importMatch) => keepLiveAsset(importMatch[1])));
    }
    return;
  }

  const contents = await response.arrayBuffer();
  await writeFile(path.join(assets, name), new Uint8Array(contents));

  if (!name.endsWith(".js")) return;
  const imports = new TextDecoder().decode(contents).matchAll(/(?:["']\.\/|assets\/)([A-Za-z0-9_-]+\.(?:js|css))/g);
  await Promise.all([...imports].map((match) => keepLiveAsset(match[1])));
}

const response = await fetch(liveApp);
if (!response.ok) throw new Error("Could not read the live app before deployment.");
const html = await response.text();
const entries = [...html.matchAll(/(?:src|href)="\/assets\/([^"?]+)"/g)];
if (!entries.length) throw new Error("The live app did not expose any build assets.");
await Promise.all([
  ...knownMissingAssets.map(keepLiveAsset),
  ...entries.map((match) => keepLiveAsset(match[1]))
]);
