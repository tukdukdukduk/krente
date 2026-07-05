import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const assets = [
  "forest-day-bg.png",
  "campfire-night-bg.png",
  "clouds.png",
  "birds.png",
  "foreground-trees.png",
  "guy.png",
  "car.png",
  "laptop.png",
  "fire.png",
  "smoke.png",
  "campfire-glow.png",
  "laptop-glow.png"
];

const missing = assets.filter((name) => {
  return !existsSync(join(root, "public", "assets", "scenes", name));
});

if (missing.length > 0) {
  console.error(`Missing assets:\n${missing.map((name) => `- ${name}`).join("\n")}`);
  process.exit(1);
}

console.log(`Verified ${assets.length} scene assets.`);
