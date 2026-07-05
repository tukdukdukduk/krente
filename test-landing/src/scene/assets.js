import { Assets } from "pixi.js";

export const sceneAssets = {
  forestDayBg: "/assets/scenes/forest-day-bg.png",
  campfireNightBg: "/assets/scenes/campfire-night-bg.png",
  clouds: "/assets/scenes/clouds.png",
  birds: "/assets/scenes/birds.png",
  foregroundTrees: "/assets/scenes/foreground-trees.png",
  guy: "/assets/scenes/guy.png",
  car: "/assets/scenes/car.png",
  laptop: "/assets/scenes/laptop.png",
  fire: "/assets/scenes/fire.png",
  smoke: "/assets/scenes/smoke.png",
  campfireGlow: "/assets/scenes/campfire-glow.png",
  laptopGlow: "/assets/scenes/laptop-glow.png"
};

export async function loadSceneTextures() {
  return Assets.load(
    Object.entries(sceneAssets).map(([alias, src]) => {
      return { alias, src };
    })
  );
}
