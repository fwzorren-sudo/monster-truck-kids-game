import { PALETTE, drawCar, tileBackground } from '../engine.js';

export default function garage(env) {
  const cfg = { color: PALETTE[0].hex, name: PALETTE[0].name, bigWheels: true, flames: false, spoiler: false };
  let driveT = 0;
  let spin = 0;

  const ui = env.ui;

  function buildUi() {
    for (const c of PALETTE) {
      const b = document.createElement('button');
      b.className = 'swatch';
      b.style.background = c.hex;
      b.setAttribute('aria-label', c.name);
      b.addEventListener('click', () => {
        cfg.color = c.hex;
        cfg.name = c.name;
        highlight(b);
        env.sound.boop();
      });
      ui.appendChild(b);
    }

    for (const key of ['bigWheels', 'flames', 'spoiler']) {
      const labels = { bigWheels: 'Big wheels', flames: 'Flames', spoiler: 'Wing' };
      const b = document.createElement('button');
      b.textContent = labels[key];
      b.addEventListener('click', () => {
        cfg[key] = !cfg[key];
        b.classList.toggle('active', cfg[key]);
        env.sound.boop();
      });
      ui.appendChild(b);
    }

    const go = document.createElement('button');
    go.id = 'go';
    go.textContent = 'GO!';
    go.addEventListener('click', () => {
      driveT = 4;
      env.sound.rev();
      env.speak('Vroom vroom! Your ' + cfg.name + ' truck!');
      env.addStar();
    });
    ui.appendChild(go);

    ui.querySelector('.swatch').classList.add('active');
  }

  function highlight(b) {
    for (const el of ui.querySelectorAll('.swatch')) el.classList.remove('active');
    b.classList.add('active');
  }

  function pointer() {
    env.sound.rev();
  }

  function update(dt) {
    if (driveT > 0) {
      driveT -= dt;
      spin += dt * 8;
    }
  }

  function draw() {
    const ctx = env.ctx, W = env.W, H = env.H;
    if (!tileBackground(ctx, 'bg-garage', W, H)) {
      ctx.fillStyle = '#dfe8f2';
      ctx.fillRect(0, 0, W, H);
    }

    if (driveT > 0) {
      // test-drive strip
      ctx.fillStyle = '#3a4a63';
      ctx.fillRect(0, H * 0.66, W, H * 0.16);
      ctx.strokeStyle = '#f4b400';
      ctx.lineWidth = 4;
      ctx.setLineDash([26, 22]);
      ctx.beginPath();
      ctx.moveTo(0, H * 0.74);
      ctx.lineTo(W, H * 0.74);
      ctx.stroke();
      ctx.setLineDash([]);
      drawCar(ctx, W * 0.4, H * 0.66 - 2, env.s, cfg, spin);
    } else {
      drawCar(ctx, W / 2, H * 0.62, env.s, cfg, 0);
    }
  }

  function cleanup() {
    ui.innerHTML = '';
  }

  buildUi();
  return { update, pointer, draw, cleanup };
}
