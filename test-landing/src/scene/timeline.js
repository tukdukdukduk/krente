import gsap from "gsap";
import { PixiPlugin } from "gsap/PixiPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as PIXI from "pixi.js";

gsap.registerPlugin(PixiPlugin, ScrollTrigger);
PixiPlugin.registerPIXI(PIXI);

export function attachScrollTimeline(scene) {
  const { day, night, nightWash, sprites } = scene;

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
    .to(nightWash, { pixi: { alpha: 1 } }, 0.32)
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
