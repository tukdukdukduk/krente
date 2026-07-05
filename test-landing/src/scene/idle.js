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
