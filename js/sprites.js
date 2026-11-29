/* Sprite loader. Games call spr()/blit() every frame; if an asset file is
   missing, the draw helpers return false and the caller falls back to the
   programmatic drawing code, so the game runs fine before assets arrive. */

export const SPRITE_NAMES = [
  'logo',
  'card-rally', 'card-garage', 'card-colors', 'card-smash',
  'body-red', 'body-blue', 'body-yellow', 'body-green', 'body-orange', 'body-purple',
  'wheel-big', 'wheel-small', 'decal-flames', 'decal-wing',
  'bg-rally', 'bg-garage', 'bg-colors', 'bg-smash',
  'ob-crate', 'ob-cone', 'ob-balloon', 'ob-ramp',
  'orb-red', 'orb-blue', 'orb-yellow', 'orb-green', 'orb-orange', 'orb-purple',
  'icon-star', 'icon-home', 'pow-burst',
];

const loaded = {};
let readyHook = null;

export function onSpritesReady(fn) { readyHook = fn; }

export function loadSprites() {
  for (const name of SPRITE_NAMES) {
    const img = new Image();
    img.onload = () => {
      loaded[name] = img;
      if (readyHook) readyHook(name);
    };
    img.onerror = () => { /* missing asset: fallback drawing covers it */ };
    img.src = 'assets/' + name + '.png';
  }
}

export function spr(name) { return loaded[name] || null; }

export function blit(ctx, name, cx, cy, w, h) {
  const im = loaded[name];
  if (!im) return false;
  ctx.drawImage(im, Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), Math.round(h));
  return true;
}

export function blitRotated(ctx, name, cx, cy, w, h, angle) {
  const im = loaded[name];
  if (!im) return false;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

/* Tiles a seamless background left-to-right, scaled to canvas height. */
export function tileBg(ctx, name, W, H, offset = 0) {
  const im = loaded[name];
  if (!im) return false;
  const dw = Math.round(H * (im.width / im.height));
  let x = -(((offset % dw) + dw) % dw);
  while (x < W) {
    ctx.drawImage(im, x, 0, dw, H);
    x += dw;
  }
  return true;
}
