import { PALETTE, pick, rand, circle, TAU, paletteKey, tileBackground } from '../engine.js';
import { blit, spr } from '../sprites.js';

export default function colors(env) {
  const orbs = [];
  let target = PALETTE[0];
  let pulse = 0;

  function layout() {
    orbs.length = 0;
    const W = env.W, H = env.H;
    const targetSlot = Math.floor(Math.random() * 6);
    for (let i = 0; i < 6; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const x = W * (0.2 + col * 0.3);
      const y = H * (0.42 + row * 0.34);
      const c = i === targetSlot ? target : pick(PALETTE);
      orbs.push({ x, y, r: Math.min(W, H) * 0.11, color: c.hex, name: c.name, phase: rand(0, TAU) });
    }
  }

  function newRound() {
    target = pick(PALETTE);
    layout();
    env.speak('Find ' + target.name + '!');
  }

  function pointer(x, y) {
    for (const o of orbs) {
      const dx = x - o.x, dy = y - o.y;
      if (dx * dx + dy * dy <= o.r * o.r) {
        env.particles.burst(o.x, o.y, o.color, 14, 160);
        env.sound.pop();
        if (o.color === target.hex) {
          env.sound.ding();
          env.sound.cheer();
          env.speak('You got ' + target.name + '!');
          env.addStar();
          setTimeout(() => { if (env.current === inst) newRound(); }, 1200);
        } else {
          env.sound.boop();
          env.speak('That is ' + o.name + '. Find ' + target.name + '!');
        }
        return;
      }
    }
  }

  function update(dt) {
    pulse += dt * 3;
    for (const o of orbs) o.phase += dt * 2;
  }

  function draw() {
    const ctx = env.ctx, W = env.W, H = env.H;
    if (!tileBackground(ctx, 'bg-colors', W, H)) {
      ctx.fillStyle = '#f6f1e5';
      ctx.fillRect(0, 0, W, H);
    }

    // target chip
    const tr = Math.min(W, H) * 0.07 + Math.sin(pulse) * 3;
    if (!blit(ctx, 'orb-' + paletteKey(target.hex), W / 2, H * 0.14, tr * 2, tr * 2)) {
      circle(ctx, W / 2, H * 0.14, tr, target.hex);
      ctx.strokeStyle = '#22304d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.14, tr + 5, 0, TAU);
      ctx.stroke();
    }

    for (const o of orbs) {
      const bob = Math.sin(o.phase) * 4;
      if (!blit(ctx, 'orb-' + paletteKey(o.color), o.x, o.y + bob, o.r * 2, o.r * 2)) {
        circle(ctx, o.x, o.y + bob, o.r, o.color);
      }
    }
  }

  function cleanup() {
    orbs.length = 0;
  }

  const inst = { update, pointer, draw, cleanup };
  newRound();
  return inst;
}
