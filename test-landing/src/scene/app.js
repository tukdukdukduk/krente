import { Application, Container, Graphics, Sprite } from "pixi.js";
import { loadSceneTextures } from "./assets.js";
import { attachIdleMotion } from "./idle.js";
import { coverRect, placeSprite } from "./layout.js";
import { attachScrollTimeline } from "./timeline.js";

export async function createScene(root) {
  const app = new Application();

  await app.init({
    background: "#76cfff",
    resizeTo: window,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true
  });

  root.replaceChildren(app.canvas);

  const textures = await loadSceneTextures();
  const stage = new Container();
  const day = new Container();
  const night = new Container();
  const overlays = new Container();
  const nightWash = new Graphics();

  app.stage.addChild(stage);
  stage.addChild(day, night, overlays);
  overlays.addChild(nightWash);
  nightWash.alpha = 0;

  const sprites = {
    forestDayBg: new Sprite(textures.forestDayBg),
    campfireNightBg: new Sprite(textures.campfireNightBg),
    clouds: new Sprite(textures.clouds),
    birds: new Sprite(textures.birds),
    foregroundTrees: new Sprite(textures.foregroundTrees),
    guy: new Sprite(textures.guy),
    car: new Sprite(textures.car),
    laptop: new Sprite(textures.laptop),
    fire: new Sprite(textures.fire),
    smoke: new Sprite(textures.smoke),
    campfireGlow: new Sprite(textures.campfireGlow),
    laptopGlow: new Sprite(textures.laptopGlow)
  };

  day.addChild(sprites.forestDayBg, sprites.clouds, sprites.birds, sprites.foregroundTrees);
  night.addChild(
    sprites.campfireNightBg,
    sprites.car,
    sprites.campfireGlow,
    sprites.fire,
    sprites.guy,
    sprites.laptop,
    sprites.laptopGlow,
    sprites.smoke
  );

  night.alpha = 0;
  overlays.alpha = 1;

  function resize() {
    const viewWidth = app.renderer.width / app.renderer.resolution;
    const viewHeight = app.renderer.height / app.renderer.resolution;

    nightWash.clear();
    nightWash.rect(0, 0, viewWidth, viewHeight);
    nightWash.fill({ color: 0x071329, alpha: 0.42 });

    for (const key of ["forestDayBg", "campfireNightBg"]) {
      const sprite = sprites[key];
      const rect = coverRect(viewWidth, viewHeight, sprite.texture.width, sprite.texture.height);
      placeSprite(sprite, rect.x, rect.y, rect.width, rect.height);
    }

    placeSprite(sprites.clouds, -viewWidth * 0.05, viewHeight * 0.02, viewWidth * 1.1, viewHeight * 0.36);
    placeSprite(sprites.birds, viewWidth * 0.1, viewHeight * 0.12, viewWidth * 0.28, viewHeight * 0.16);
    placeSprite(sprites.foregroundTrees, -viewWidth * 0.08, -viewHeight * 0.02, viewWidth * 1.16, viewHeight * 1.08);
    placeSprite(sprites.car, viewWidth * 0.58, viewHeight * 0.57, viewWidth * 0.28, viewHeight * 0.22);
    placeSprite(sprites.campfireGlow, viewWidth * 0.31, viewHeight * 0.47, viewWidth * 0.34, viewHeight * 0.36);
    placeSprite(sprites.fire, viewWidth * 0.43, viewHeight * 0.62, viewWidth * 0.1, viewHeight * 0.13);
    placeSprite(sprites.guy, viewWidth * 0.34, viewHeight * 0.55, viewWidth * 0.14, viewHeight * 0.28);
    placeSprite(sprites.laptop, viewWidth * 0.45, viewHeight * 0.62, viewWidth * 0.08, viewHeight * 0.06);
    placeSprite(sprites.laptopGlow, viewWidth * 0.43, viewHeight * 0.57, viewWidth * 0.14, viewHeight * 0.13);
    placeSprite(sprites.smoke, viewWidth * 0.39, viewHeight * 0.32, viewWidth * 0.2, viewHeight * 0.34);
  }

  resize();
  window.addEventListener("resize", resize);
  const stopIdleMotion = attachIdleMotion(app, sprites);
  const stopScrollTimeline = attachScrollTimeline({ day, night, nightWash, sprites });

  return {
    app,
    day,
    night,
    nightWash,
    overlays,
    sprites,
    destroy() {
      stopScrollTimeline();
      stopIdleMotion();
      window.removeEventListener("resize", resize);
      app.destroy(true, { children: true, texture: false });
    }
  };
}
