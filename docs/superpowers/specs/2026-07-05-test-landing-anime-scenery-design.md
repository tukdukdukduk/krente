# Test Landing Anime Scenery Design

## Goal

Build an isolated desktop-first prototype in `test-landing` for a cinematic 2D anime scenery experience. The main site stays untouched. The page is not a marketing landing page; it is a scroll-driven animated scene.

## Direction

Use a full-screen Canvas/WebGL scene powered by PixiJS, with GSAP controlling scroll-linked animation timelines. The visual style is bright, colorful 2D anime.

The first prototype covers two scene segments:

1. A daytime anime forest with birds, clouds, and foreground trees.
2. A nighttime campfire scene with a guy, car, laptop, fire, smoke, and lighting overlays.

The transition between them should feel like a smooth cinematic camera move, not a hard section jump.

## Technical Approach

Use Vite with plain JavaScript inside `test-landing`. Avoid React for this prototype because the page is a single animation canvas and does not need component state.

Core libraries:

- PixiJS for the full-screen GPU-rendered 2D scene.
- GSAP for timelines.
- GSAP ScrollTrigger for binding animation progress to scroll.
- GSAP PixiPlugin if it simplifies animating Pixi object transforms and tint values.

The DOM should stay minimal:

- A fixed full-viewport canvas host.
- A scroll container that provides enough vertical scroll distance for the cinematic timeline.
- Optional debug controls only during development.

## Scene Composition

### Segment 1: Day Forest

Assets:

- Main anime forest day background.
- Cloud overlay layers.
- Bird sprite or simple bird silhouette sequence.
- Foreground tree and leaf overlays for depth.
- Optional sunlight or warm color wash.

Motion:

- Clouds drift slowly.
- Birds cross the scene in looping paths.
- Foreground trees move faster than the background to create parallax.
- Subtle background scale creates a camera push.

### Transition: Day To Night

Motion:

- Camera pushes through the forest.
- Foreground trees slide toward and past the viewer.
- Warm daylight grading fades into cooler night grading.
- Scene darkens without becoming muddy; the anime color palette should remain vivid.
- Day forest elements reduce or fade as the campfire composition becomes visible.

### Segment 2: Night Campfire

Assets:

- Main anime night/campfire background.
- Guy overlay.
- Car overlay.
- Laptop overlay.
- Fire overlay or small fire sprite sequence.
- Smoke overlay.
- Laptop glow and campfire light overlays.

Motion:

- Fire flickers.
- Smoke drifts upward.
- Laptop glow pulses subtly.
- Campfire light warms the nearby guy, laptop, and car.
- Character can have minimal breathing or idle motion if the asset supports it.

## Asset Generation

Generate custom anime-style images for the prototype instead of using stock placeholders.

Required first-pass assets:

- `forest-day-bg`
- `campfire-night-bg`
- `clouds`
- `birds`
- `foreground-trees`
- `guy`
- `car`
- `laptop`
- `fire`
- `smoke`
- `campfire-glow`
- `laptop-glow`

Backgrounds should be wide desktop compositions suitable for full-screen cover behavior. Overlay assets should use transparent backgrounds where possible.

## Performance Notes

Prefer transform, opacity, tint, and scale animation over expensive filters. Use heavy blur sparingly because Pixi filter effects can reduce frame rate.

Keep the first version small:

- Two main backgrounds.
- A limited number of overlay sprites.
- One primary scroll timeline.
- A small render loop for idle effects such as birds, fire, smoke, and cloud drift.

## Responsiveness

Desktop-first only for the initial prototype. The canvas should resize cleanly with the browser window, but mobile-specific composition can wait until the desktop scene feels right.

## Testing

Manual verification is enough for the first prototype:

- The scene loads without console errors.
- The canvas fills the viewport.
- Scrolling advances the scene smoothly.
- Day-to-night transition is visible.
- Birds, clouds, fire, smoke, and glow animate.
- Existing main landing app files are not modified.

## Out Of Scope

- Marketing copy, CTA sections, forms, or navigation.
- Mobile art direction.
- React integration.
- Multi-scene story beyond the first forest-to-campfire sequence.
- Raw WebGL shader work unless PixiJS cannot achieve a needed effect.
