import { pick, rand, roundRect, circle, TAU, drawCar, tileBackground, paletteKey } from '../engine.js';
import { blit, spr } from '../sprites.js';

const WORDS = ['Boom!', 'Smash!', 'Wham!', 'Pow!'];
const COLORS = ['#e8442e', '#2e6fe8', '#f4b400', '#8e44c8'];

export default function smash(env) {
  let obstacles = [];
  let state = 'idle';
  let t = 0;
  let carX = 0;
  let spin = 0;
  let pow = null;

  function spawn() {
    obstacles.push({
      d: 380 + obstacles.length * 220,
      kind: pick(['crate', 'cone', 'balloon']),
      color: pick(COLORS),
      hit: false,
    });
  }

  spawn();
  spawn();

  function pointer(x, y) {
    const ground = env.H * 0.68;
    for (const o of obstacles) {
      if (o.hit) continue;
      const sx = env.W * 0.25 + o.d;
      const oy = ground - env.s * 1.2;
      if (Math.abs(x - sx) < env.s * 1.4 && Math.abs(y - oy) < env.s * 1.6) {
        state = 'zoom';
        t = 0;
        env.sound.rev();
        o.pendingHit = true;
        return;
      }
    }
    env.sound.rev();
  }

  function update(dt) {
    spin += dt * 4;
    if (pow) pow.t -= dt;
    if (state === 'zoom') {
      t += dt;
      const o = obstacles.find((ob) => ob.pendingHit);
      const target = env.W * 0.25 + o.d - env.s * 1.2;
      carX = env.W * 0.25 + Math.min(target - env.W * 0.25, t * 1600);
      if (carX >= target) {
        o.hit = true;
        o.pendingHit = false;
        pow = { x: env.W * 0.25 + o.d, y: env.H * 0.68 - env.s * 1.2, t: 0.7 };
        env.particles.burst(env.W * 0.25 + o.d, env.H * 0.68 - env.s * 1.2, o.color, 20, 240);
        env.sound.pop();
        env.sound.ding();
        env.speak(WORDS[Math.floor(Math.random() * WORDS.length)]);
        env.addStar();
        state = 'return';
        t = 0;
        const live = obstacles.filter((ob) => !ob.hit && !ob.pendingHit);
        obstacles = live;
        spawn();
      }
    } else if (state === 'return') {
      t += dt;
      if (t > 0.5) { state = 'idle'; carX = env.W * 0.25; }
      else carX = env.W * 0.25 + (1 - t / 0.5) * 160;
    } else {
      carX = env.W * 0.25;
    }
  }

  function drawObstacle(ctx, o) {
    if (o.hit) return;
    const sx = env.W * 0.25 + o.d;
    if (sx > env.W + 40) return;
    const ground = env.H * 0.68;
    const oy = ground - env.s * 1.2;

    if (spr('ob-' + o.kind)) {
      blit(ctx, 'ob-' + o.kind, sx, oy, env.s * 2.4, env.s * 2.4);
      return;
    }

    if (o.kind === 'crate') {
      roundRect(ctx, sx - env.s, oy - env.s, env.s * 2, env.s * 2, 6);
      ctx.fillStyle = '#a8722f';
      ctx.fill();
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - env.s, oy - env.s);
      ctx.lineTo(sx + env.s, oy + env.s);
      ctx.moveTo(sx + env.s, oy - env.s);
      ctx.lineTo(sx - env.s, oy + env.s);
      ctx.stroke();
    } else if (o.kind === 'cone') {
      ctx.fillStyle = '#f07720';
      ctx.beginPath();
      ctx.moveTo(sx, oy - env.s * 1.2);
      ctx.lineTo(sx + env.s, oy + env.s);
      ctx.lineTo(sx - env.s, oy + env.s);
      ctx.closePath();
      ctx.fill();
    } else {
      circle(ctx, sx, oy, env.s, o.color);
      ctx.strokeStyle = '#22304d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, oy + env.s);
      ctx.lineTo(sx + env.s * 0.4, oy + env.s * 2);
      ctx.stroke();
    }
  }

  function draw() {
    const ctx = env.ctx, W = env.W, H = env.H;
    if (tileBackground(ctx, 'bg-smash', W, H)) {
      for (const o of obstacles) drawObstacle(ctx, o);
      drawCar(ctx, carX, H * 0.68, env.s, { color: '#e8442e', bigWheels: true }, spin);
      if (pow && pow.t > 0) blit(ctx, 'pow-burst', pow.x, pow.y, env.s * 3, env.s * 1.5);
      return;
    }

    ctx.fillStyle = '#c9e4f5';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#4a5a73';
    ctx.fillRect(0, H * 0.68, W, H * 0.2);
    ctx.strokeStyle = '#f4b400';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.78);
    ctx.lineTo(W, H * 0.78);
    ctx.stroke();

    for (const o of obstacles) drawObstacle(ctx, o);

    drawCar(ctx, carX, H * 0.68, env.s, { color: '#e8442e', bigWheels: true }, spin);
  }

  return { update, pointer, draw };
}
