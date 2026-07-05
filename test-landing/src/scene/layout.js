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
