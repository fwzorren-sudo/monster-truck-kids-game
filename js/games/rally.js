import { rand, drawCar, tileBackground } from '../engine.js';
import { blit, spr } from '../sprites.js';

export default function rally(env) {
  let dist = 0;
  let speed = 130;
  let boost = 0;
  let carY = 0;
  let vy = 0;
  let airborne = false;
  let spin = 0;
  let nextRamp = 350;
  const ramps = [];

  function roadY() {
    return env.H * 0.68 + Math.sin((dist + env.W * 0.3) / 300) * env.H * 0.09;
  }

  function pointer() {
    boost = 0.5;
    env.sound.rev();
    env.sound.splash();
    env.particles.puff(env.W * 0.3 - env.s * 1.4, carY, '#8a6a3f', 7);
  }

  function update(dt) {
    const cur = speed * (1 + boost * 1.2);
    dist += cur * dt;
    spin += cur * dt / 30;

    if (airborne) {
      vy += 900 * dt;
      carY += vy * dt;
      const ground = roadY();
      if (carY >= ground) {
        carY = ground;
        airborne = false;
        vy = 0;
        env.particles.burst(env.W * 0.3, carY, '#8a6a3f', 18, 220);
        env.sound.splash();
        env.sound.ding();
        env.speak('Boom!');
        env.addStar();
      }
    } else {
      carY = roadY();
      if (dist >= nextRamp) {
        ramps.push(nextRamp);
        nextRamp = dist + rand(350, 600);
        airborne = true;
        vy = -340;
        env.sound.rev();
      }
    }
  }

  function draw() {
    const ctx = env.ctx, W = env.W, H = env.H;
    if (!tileBackground(ctx, 'bg-rally', W, H, dist)) {
      ctx.fillStyle = '#bfe6f7';
      ctx.fillRect(0, 0, W, H);
      // mud ground under the road line
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let sx = 0; sx <= W; sx += 20) {
        const screenY = env.H * 0.68 + Math.sin((dist + sx) / 300) * env.H * 0.09;
        ctx.lineTo(sx, screenY);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    }

    // ramps
    for (const d of ramps) {
      const sx = W * 0.3 + (d - dist);
      if (sx < -60 || sx > W + 60) continue;
      const gy = env.H * 0.68 + Math.sin((dist + sx) / 300) * env.H * 0.09;
      if (!spr('ob-ramp')) {
        ctx.fillStyle = '#5b3d22';
        ctx.beginPath();
        ctx.moveTo(sx, gy);
        ctx.lineTo(sx + 45, gy);
        ctx.lineTo(sx + 45, gy - 30);
        ctx.closePath();
        ctx.fill();
      } else {
        blit(ctx, 'ob-ramp', sx + 22, gy - 12, 48, 24);
      }
    }

    drawCar(ctx, W * 0.3, carY, env.s, { color: '#e8442e', bigWheels: true, flames: true }, spin);
  }

  return { update, pointer, draw };
}
