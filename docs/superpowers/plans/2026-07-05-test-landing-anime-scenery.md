# Test Landing Anime Scenery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an isolated desktop-first PixiJS + GSAP animated anime scenery prototype in `test-landing`.

**Architecture:** `test-landing` is a standalone Vite app outside the root npm workspaces so the production app stays untouched. PixiJS owns the full-screen WebGL canvas, while GSAP and ScrollTrigger control one scroll-linked cinematic timeline. Generated anime assets live under `test-landing/public/assets/scenes` and are loaded through a small manifest.

**Tech Stack:** Vite, plain JavaScript, PixiJS, GSAP, GSAP ScrollTrigger, GSAP PixiPlugin, CSS.

---

## File Structure

- Create: `test-landing/package.json` - standalone npm scripts and dependencies.
- Create: `test-landing/index.html` - minimal Vite entry with canvas host and scroll space.
- Create: `test-landing/src/styles.css` - page reset, fixed canvas shell, scroll container.
- Create: `test-landing/src/main.js` - imports CSS and starts the Pixi scene.
- Create: `test-landing/src/scene/assets.js` - asset manifest and loader.
- Create: `test-landing/src/scene/layout.js` - canvas resize and cover-fit helpers.
- Create: `test-landing/src/scene/app.js` - Pixi application setup and layer composition.
- Create: `test-landing/src/scene/timeline.js` - GSAP ScrollTrigger timeline.
- Create: `test-landing/src/scene/idle.js` - ticker-driven clouds, birds, fire, smoke, and glow motion.
- Create: `test-landing/scripts/verify-assets.mjs` - small Node check that every manifest asset exists.
- Create: `test-landing/public/assets/scenes/*.png` - generated anime assets.
- Modify: `test-landing/.gitkeep` - remove after real files exist.

## Task 1: Standalone Vite Shell

**Files:**
- Create: `test-landing/package.json`
- Create: `test-landing/index.html`
- Create: `test-landing/src/styles.css`
- Create: `test-landing/src/main.js`
- Delete: `test-landing/.gitkeep`

- [ ] **Step 1: Create package metadata**

Write `test-landing/package.json`:

```json
{
  "name": "test-landing",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --host 0.0.0.0",
    "build": "vite build",
    "preview": "vite preview --host 0.0.0.0",
    "verify:assets": "node scripts/verify-assets.mjs"
  },
  "dependencies": {
    "gsap": "^3.13.0",
    "pixi.js": "^8.16.0"
  },
  "devDependencies": {
    "vite": "^8.1.0"
  }
}
```

- [ ] **Step 2: Create the HTML shell**

Write `test-landing/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Anime Scenery Test Landing</title>
  </head>
  <body>
    <main id="experience" aria-label="Animated anime forest to campfire scenery">
      <div id="canvas-root"></div>
      <div id="scroll-track" aria-hidden="true"></div>
    </main>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

- [ ] **Step 3: Create base styles**

Write `test-landing/src/styles.css`:

```css
* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  min-height: 100%;
  background: #08111f;
  overflow-x: hidden;
}

body {
  font-family:
    Inter,
    ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;
}

#experience {
  position: relative;
  min-height: 420vh;
}

#canvas-root {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #76cfff;
}

#canvas-root canvas {
  display: block;
  width: 100%;
  height: 100%;
}

#scroll-track {
  height: 420vh;
}
```

- [ ] **Step 4: Create the JavaScript entry**

Write `test-landing/src/main.js`:

```js
import "./styles.css";

const root = document.querySelector("#canvas-root");

if (!root) {
  throw new Error("Missing #canvas-root");
}

root.innerHTML = '<div style="color:white;padding:24px">Anime scenery shell ready.</div>';
```

- [ ] **Step 5: Install dependencies**

Run:

```bash
npm install --prefix test-landing
```

Expected: `test-landing/package-lock.json` is created and npm exits with code 0.

- [ ] **Step 6: Verify the shell builds**

Run:

```bash
npm run build --prefix test-landing
```

Expected: Vite reports a successful production build and creates `test-landing/dist`.

- [ ] **Step 7: Commit**

Run:

```bash
git add test-landing/package.json test-landing/package-lock.json test-landing/index.html test-landing/src/styles.css test-landing/src/main.js test-landing/.gitkeep
git rm test-landing/.gitkeep
git commit -m "Create standalone anime scenery sandbox"
```

Expected: commit succeeds and includes only `test-landing` shell files.

## Task 2: Generate Anime Scene Assets

**Files:**
- Create: `test-landing/public/assets/scenes/forest-day-bg.png`
- Create: `test-landing/public/assets/scenes/campfire-night-bg.png`
- Create: `test-landing/public/assets/scenes/clouds.png`
- Create: `test-landing/public/assets/scenes/birds.png`
- Create: `test-landing/public/assets/scenes/foreground-trees.png`
- Create: `test-landing/public/assets/scenes/guy.png`
- Create: `test-landing/public/assets/scenes/car.png`
- Create: `test-landing/public/assets/scenes/laptop.png`
- Create: `test-landing/public/assets/scenes/fire.png`
- Create: `test-landing/public/assets/scenes/smoke.png`
- Create: `test-landing/public/assets/scenes/campfire-glow.png`
- Create: `test-landing/public/assets/scenes/laptop-glow.png`

- [ ] **Step 1: Generate the day forest background**

Use the image generator with this prompt and save the resulting PNG as `test-landing/public/assets/scenes/forest-day-bg.png`:

```text
Wide 16:9 desktop anime background, bright colorful 2D anime forest clearing in morning daylight, layered trees with a clear central path, vivid blue sky, soft warm sunlight, clean cel-shaded painting, high detail, no text, no people, no vehicles, no logos.
```

- [ ] **Step 2: Generate the night campfire background**

Use the image generator with this prompt and save the resulting PNG as `test-landing/public/assets/scenes/campfire-night-bg.png`:

```text
Wide 16:9 desktop anime background, colorful 2D anime forest clearing at night, starry blue sky, open space in the lower center for a campfire, readable silhouettes of trees, cozy cinematic mood, clean cel-shaded painting, no text, no people, no vehicles, no laptops, no logos.
```

- [ ] **Step 3: Generate transparent overlay assets**

Use the image generator for each prompt below. Save each image to the matching path. Each overlay must have a transparent background.

```text
clouds.png: Transparent PNG overlay, bright 2D anime fluffy white clouds, several separated cloud clusters, soft cel shading, no sky, no text.
birds.png: Transparent PNG overlay, small 2D anime bird silhouettes in a few wing positions, dark blue shapes, separated across the image, no background, no text.
foreground-trees.png: Transparent PNG overlay, close foreground anime tree trunks and leafy branches framing left and right edges, vivid greens, central area mostly open, no background, no text.
guy.png: Transparent PNG overlay, seated young adult guy in cozy outdoor clothes, 2D anime style, side view, relaxed posture for working near a campfire, no background, no text.
car.png: Transparent PNG overlay, compact adventure car parked at night, 2D anime style, three-quarter view, clean silhouette, no background, no text.
laptop.png: Transparent PNG overlay, open laptop with glowing screen, 2D anime style, angled view, no background, no text.
fire.png: Transparent PNG overlay, stylized 2D anime campfire flame with logs, warm orange and yellow cel shading, no background, no text.
smoke.png: Transparent PNG overlay, soft translucent anime smoke wisps rising upward, light gray blue, no background, no text.
campfire-glow.png: Transparent PNG overlay, radial warm orange campfire light bloom, soft edges, no background, no text.
laptop-glow.png: Transparent PNG overlay, cyan blue rectangular laptop screen glow with soft bloom, no background, no text.
```

- [ ] **Step 4: Verify image dimensions manually**

Open the generated files and confirm:

```text
forest-day-bg.png: landscape image, wide enough for desktop cover.
campfire-night-bg.png: landscape image, wide enough for desktop cover.
Overlay files: transparent background visible in the image viewer or editor.
```

- [ ] **Step 5: Commit**

Run:

```bash
git add test-landing/public/assets/scenes
git commit -m "Add generated anime scenery assets"
```

Expected: commit succeeds with the generated PNG assets only.

## Task 3: Asset Manifest And Verification

**Files:**
- Create: `test-landing/src/scene/assets.js`
- Create: `test-landing/scripts/verify-assets.mjs`

- [ ] **Step 1: Write the manifest**

Write `test-landing/src/scene/assets.js`:

```js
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
  return Assets.load(sceneAssets);
}
```

- [ ] **Step 2: Write the manifest filesystem check**

Write `test-landing/scripts/verify-assets.mjs`:

```js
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
```

- [ ] **Step 3: Run the asset check**

Run:

```bash
npm run verify:assets --prefix test-landing
```

Expected: `Verified 12 scene assets.`

- [ ] **Step 4: Commit**

Run:

```bash
git add test-landing/src/scene/assets.js test-landing/scripts/verify-assets.mjs
git commit -m "Add scenery asset manifest"
```

Expected: commit succeeds with manifest and verification script.

## Task 4: Pixi Application And Responsive Layout

**Files:**
- Create: `test-landing/src/scene/layout.js`
- Create: `test-landing/src/scene/app.js`
- Modify: `test-landing/src/main.js`

- [ ] **Step 1: Create layout helpers**

Write `test-landing/src/scene/layout.js`:

```js
export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

export function coverRect(viewWidth, viewHeight, textureWidth, textureHeight) {
  const scale = Math.max(viewWidth / textureWidth, viewHeight / textureHeight);
  const width = textureWidth * scale;
  const height = textureHeight * scale;

  return {
    x: (viewWidth - width) / 2,
    y: (viewHeight - height) / 2,
    width,
    height,
    scale
  };
}

export function placeSprite(sprite, x, y, width, height) {
  sprite.position.set(x, y);
  sprite.width = width;
  sprite.height = height;
}
```

- [ ] **Step 2: Create the Pixi app**

Write `test-landing/src/scene/app.js`:

```js
import { Application, Container, Sprite } from "pixi.js";
import { loadSceneTextures } from "./assets.js";
import { coverRect, placeSprite } from "./layout.js";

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

  app.stage.addChild(stage);
  stage.addChild(day, night, overlays);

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

  return {
    app,
    day,
    night,
    overlays,
    sprites,
    destroy() {
      window.removeEventListener("resize", resize);
      app.destroy(true, { children: true, texture: false });
    }
  };
}
```

- [ ] **Step 3: Start the Pixi scene from the entry file**

Replace `test-landing/src/main.js`:

```js
import "./styles.css";
import { createScene } from "./scene/app.js";

const root = document.querySelector("#canvas-root");

if (!root) {
  throw new Error("Missing #canvas-root");
}

createScene(root).catch((error) => {
  console.error(error);
  root.innerHTML = '<div style="color:white;padding:24px">Scene failed to load.</div>';
});
```

- [ ] **Step 4: Verify the build**

Run:

```bash
npm run build --prefix test-landing
```

Expected: Vite reports a successful production build.

- [ ] **Step 5: Commit**

Run:

```bash
git add test-landing/src/main.js test-landing/src/scene/layout.js test-landing/src/scene/app.js
git commit -m "Render anime scenery in Pixi"
```

Expected: commit succeeds with Pixi scene setup.

## Task 5: Idle Animation Loop

**Files:**
- Create: `test-landing/src/scene/idle.js`
- Modify: `test-landing/src/scene/app.js`

- [ ] **Step 1: Create idle animation helper**

Write `test-landing/src/scene/idle.js`:

```js
export function attachIdleMotion(app, sprites) {
  let elapsed = 0;

  const tick = (ticker) => {
    elapsed += ticker.deltaTime / 60;

    sprites.clouds.x += 0.08 * ticker.deltaTime;
    if (sprites.clouds.x > 16) {
      sprites.clouds.x = -24;
    }

    sprites.birds.x += 0.42 * ticker.deltaTime;
    sprites.birds.y += Math.sin(elapsed * 2.2) * 0.16;

    if (sprites.birds.x > app.screen.width * 0.75) {
      sprites.birds.x = -app.screen.width * 0.18;
    }

    sprites.fire.rotation = Math.sin(elapsed * 18) * 0.012;
    sprites.fire.alpha = 0.88 + Math.sin(elapsed * 22) * 0.12;

    sprites.campfireGlow.alpha = 0.42 + Math.sin(elapsed * 12) * 0.08;
    sprites.laptopGlow.alpha = 0.34 + Math.sin(elapsed * 5) * 0.1;
    sprites.smoke.y -= 0.09 * ticker.deltaTime;
    sprites.smoke.alpha = 0.42 + Math.sin(elapsed * 3) * 0.08;

    if (sprites.smoke.y < app.screen.height * 0.25) {
      sprites.smoke.y = app.screen.height * 0.32;
    }

    sprites.guy.skew.x = Math.sin(elapsed * 2.5) * 0.01;
  };

  app.ticker.add(tick);

  return () => {
    app.ticker.remove(tick);
  };
}
```

- [ ] **Step 2: Attach idle motion in the scene**

Modify `test-landing/src/scene/app.js`:

```js
import { Application, Container, Sprite } from "pixi.js";
import { loadSceneTextures } from "./assets.js";
import { attachIdleMotion } from "./idle.js";
import { coverRect, placeSprite } from "./layout.js";
```

Add after `window.addEventListener("resize", resize);`:

```js
  const stopIdleMotion = attachIdleMotion(app, sprites);
```

Update the returned `destroy()` function:

```js
    destroy() {
      stopIdleMotion();
      window.removeEventListener("resize", resize);
      app.destroy(true, { children: true, texture: false });
    }
```

- [ ] **Step 3: Verify the build**

Run:

```bash
npm run build --prefix test-landing
```

Expected: Vite reports a successful production build.

- [ ] **Step 4: Commit**

Run:

```bash
git add test-landing/src/scene/app.js test-landing/src/scene/idle.js
git commit -m "Add ambient scenery motion"
```

Expected: commit succeeds with idle animation code.

## Task 6: GSAP Scroll Timeline

**Files:**
- Create: `test-landing/src/scene/timeline.js`
- Modify: `test-landing/src/scene/app.js`

- [ ] **Step 1: Create timeline helper**

Write `test-landing/src/scene/timeline.js`:

```js
import gsap from "gsap";
import { PixiPlugin } from "gsap/PixiPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as PIXI from "pixi.js";

gsap.registerPlugin(PixiPlugin, ScrollTrigger);
PixiPlugin.registerPIXI(PIXI);

export function attachScrollTimeline(scene) {
  const { day, night, sprites } = scene;

  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: "#experience",
      start: "top top",
      end: "bottom bottom",
      scrub: 1
    }
  });

  timeline
    .to(sprites.foregroundTrees, { pixi: { scale: "+=0.18", x: "-=120", y: "-=48" } }, 0)
    .to(sprites.clouds, { pixi: { x: "+=180" } }, 0)
    .to(day, { pixi: { alpha: 0.12 } }, 0.42)
    .to(night, { pixi: { alpha: 1 } }, 0.42)
    .fromTo(
      [sprites.guy, sprites.car, sprites.laptop, sprites.fire],
      { pixi: { y: "+=44", alpha: 0 } },
      { pixi: { y: "-=44", alpha: 1 }, stagger: 0.04 },
      0.58
    )
    .fromTo(
      [sprites.campfireGlow, sprites.laptopGlow, sprites.smoke],
      { pixi: { alpha: 0 } },
      { pixi: { alpha: 1 }, stagger: 0.05 },
      0.7
    );

  return () => {
    timeline.scrollTrigger?.kill();
    timeline.kill();
  };
}
```

- [ ] **Step 2: Attach the timeline in the scene**

Modify `test-landing/src/scene/app.js` imports:

```js
import { Application, Container, Sprite } from "pixi.js";
import { loadSceneTextures } from "./assets.js";
import { attachIdleMotion } from "./idle.js";
import { coverRect, placeSprite } from "./layout.js";
import { attachScrollTimeline } from "./timeline.js";
```

Add after `const stopIdleMotion = attachIdleMotion(app, sprites);`:

```js
  const stopScrollTimeline = attachScrollTimeline({ day, night, sprites });
```

Update the returned `destroy()` function:

```js
    destroy() {
      stopScrollTimeline();
      stopIdleMotion();
      window.removeEventListener("resize", resize);
      app.destroy(true, { children: true, texture: false });
    }
```

- [ ] **Step 3: Verify the build**

Run:

```bash
npm run build --prefix test-landing
```

Expected: Vite reports a successful production build.

- [ ] **Step 4: Commit**

Run:

```bash
git add test-landing/src/scene/app.js test-landing/src/scene/timeline.js
git commit -m "Add scroll-driven scene transition"
```

Expected: commit succeeds with GSAP timeline code.

## Task 7: Visual Polish And Performance Guardrails

**Files:**
- Modify: `test-landing/src/scene/app.js`
- Modify: `test-landing/src/scene/timeline.js`
- Modify: `test-landing/src/styles.css`

- [ ] **Step 1: Add a subtle night color wash using Pixi graphics**

Modify the Pixi import in `test-landing/src/scene/app.js`:

```js
import { Application, Container, Graphics, Sprite } from "pixi.js";
```

Add after `const overlays = new Container();`:

```js
  const nightWash = new Graphics();
```

Add after `stage.addChild(day, night, overlays);`:

```js
  overlays.addChild(nightWash);
  nightWash.alpha = 0;
```

Add inside `resize()` after `const viewHeight = ...`:

```js
    nightWash.clear();
    nightWash.rect(0, 0, viewWidth, viewHeight);
    nightWash.fill({ color: 0x071329, alpha: 0.42 });
```

Add `nightWash` to the returned object:

```js
    nightWash,
```

- [ ] **Step 2: Animate the night wash**

Modify `test-landing/src/scene/timeline.js`:

```js
  const { day, night, nightWash, sprites } = scene;
```

Modify the timeline attachment in `test-landing/src/scene/app.js`:

```js
  const stopScrollTimeline = attachScrollTimeline({ day, night, nightWash, sprites });
```

Add to the timeline after the foreground tree animation:

```js
    .to(nightWash, { pixi: { alpha: 1 } }, 0.32)
```

- [ ] **Step 3: Improve fixed canvas rendering styles**

Append to `test-landing/src/styles.css`:

```css
@media (prefers-reduced-motion: reduce) {
  #experience,
  #scroll-track {
    min-height: 160vh;
    height: 160vh;
  }
}
```

- [ ] **Step 4: Verify the build**

Run:

```bash
npm run build --prefix test-landing
```

Expected: Vite reports a successful production build.

- [ ] **Step 5: Commit**

Run:

```bash
git add test-landing/src/scene/app.js test-landing/src/scene/timeline.js test-landing/src/styles.css
git commit -m "Polish scenery transition lighting"
```

Expected: commit succeeds with lighting and CSS polish.

## Task 8: Browser Verification

**Files:**
- No required file changes.

- [ ] **Step 1: Start the dev server**

Run:

```bash
npm run dev --prefix test-landing
```

Expected: Vite prints a local URL such as `http://localhost:5173/`.

- [ ] **Step 2: Verify manually in the browser**

Open the Vite URL and check:

```text
The canvas fills the viewport.
The first view is a bright anime day forest.
Clouds drift.
Birds move.
Scrolling pushes through the forest.
The color palette shifts from day to night.
The night campfire scene appears.
The guy, car, laptop, fire, smoke, and glows are visible.
Fire and glow animate.
The browser console has no uncaught errors.
```

- [ ] **Step 3: Build and asset check**

Run:

```bash
npm run verify:assets --prefix test-landing
npm run build --prefix test-landing
```

Expected:

```text
Verified 12 scene assets.
Vite production build completes successfully.
```

- [ ] **Step 4: Confirm production files were not touched**

Run:

```bash
git status --short
```

Expected: new or modified paths are only under `test-landing`, except for existing unrelated worktree changes that were present before this implementation.

- [ ] **Step 5: Final commit**

Run:

```bash
git add test-landing
git commit -m "Complete anime scenery test landing"
```

Expected: commit succeeds with final sandbox changes.

## Self-Review

- Spec coverage: The plan covers isolated `test-landing` setup, PixiJS canvas rendering, GSAP scroll control, generated bright 2D anime assets, day forest, day-to-night transition, night campfire, desktop-first behavior, and manual verification.
- Scope: The plan builds only the first two-scene cinematic prototype and avoids marketing copy, React integration, mobile art direction, and raw shader work.
- Type consistency: Scene objects are named consistently across `assets.js`, `app.js`, `idle.js`, and `timeline.js`.
