import { fitCanvas, speak, sound, addStar, onStars, Particles, drawCar, circle, roundRect } from './engine.js';
import { loadSprites, spr, onSpritesReady } from './sprites.js';
import rally from './games/rally.js';
import garage from './games/garage.js';
import colors from './games/colors.js';
import smash from './games/smash.js';

const GAMES = [
  { title: 'Mud Rally', make: rally, icon: 'rally' },
  { title: 'Garage', make: garage, icon: 'garage' },
  { title: 'Color Race', make: colors, icon: 'colors' },
  { title: 'Smash!', make: smash, icon: 'smash' },
];

const $ = (id) => document.getElementById(id);
const menuEl = $('menu');
const gameEl = $('game');
const canvas = $('stage');
const uiEl = $('ui');
const starsEl = $('stars');
const homeEl = $('home');
const titleEl = $('title');

const env = { ui: uiEl, particles: new Particles(), s: 24, current: null };
env.sound = sound;
env.speak = speak;
env.addStar = addStar;

let current = null;
let last = 0;

let currentStars = 0;
const iconCanvases = [];

function renderStars(n) {
  currentStars = n;
  starsEl.textContent = '';
  if (spr('icon-star')) {
    const img = document.createElement('img');
    img.src = 'assets/icon-star.png';
    starsEl.appendChild(img);
  } else {
    starsEl.textContent = '⭐';
  }
  starsEl.append(' ' + n);
}
onStars(renderStars);

function swapIcon(el, name) {
  const im = spr(name);
  if (!im) return;
  el.textContent = '';
  const img = document.createElement('img');
  img.src = 'assets/' + name + '.png';
  el.appendChild(img);
}

onSpritesReady((name) => {
  for (const c of iconCanvases) drawIcon(c, c.dataset.kind);
  if (name === 'icon-home') swapIcon(homeEl, 'icon-home');
  if (name === 'icon-star') renderStars(currentStars);
});

/* ---------- menu ---------- */

function drawIcon(c, kind) {
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  if (spr('card-' + kind)) {
    ctx.drawImage(spr('card-' + kind), 0, 0, c.width, c.height);
    return;
  }

  ctx.fillStyle = '#bfe6f7';
  ctx.fillRect(0, 0, c.width, c.height);
  const s = 12;
  const y = c.height * 0.72;

  if (kind === 'rally') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(0, y, c.width, c.height - y);
    drawCar(ctx, c.width * 0.55, y - s * 0.9, s, { color: '#e8442e', bigWheels: true }, 0.5);
  } else if (kind === 'garage') {
    drawCar(ctx, c.width * 0.55, y - s * 0.5, s, { color: '#2e6fe8', flames: true, spoiler: true }, 0);
  } else if (kind === 'colors') {
    const cols = ['#e8442e', '#2e6fe8', '#f4b400'];
    for (let i = 0; i < 3; i++) circle(ctx, c.width * (0.25 + i * 0.25), c.height * 0.55, s * 1.2, cols[i]);
  } else {
    drawCar(ctx, c.width * 0.3, y - s * 0.8, s, { color: '#e8442e', bigWheels: true }, 0);
    roundRect(ctx, c.width * 0.72, y - s * 2, s * 2, s * 2, 4);
    ctx.fillStyle = '#a8722f';
    ctx.fill();
  }
}

function buildMenu() {
  const cards = $('cards');
  for (const g of GAMES) {
    const card = document.createElement('button');
    card.className = 'card';
    const c = document.createElement('canvas');
    c.width = 140;
    c.height = 100;
    c.dataset.kind = g.icon;
    iconCanvases.push(c);
    drawIcon(c, g.icon);
    const label = document.createElement('span');
    label.textContent = g.title;
    card.appendChild(c);
    card.appendChild(label);
    card.addEventListener('click', () => startGame(g));
    cards.appendChild(card);
  }
}

/* ---------- game switching ---------- */

function startGame(g) {
  current = g.make(env);
  env.current = current;
  titleEl.textContent = g.title;
  menuEl.hidden = true;
  gameEl.hidden = false;
  homeEl.hidden = false;
  speak("Let's play " + g.title + '!');
}

function goHome() {
  if (current && current.cleanup) current.cleanup();
  env.particles.clear();
  current = null;
  env.current = null;
  uiEl.innerHTML = '';
  gameEl.hidden = true;
  menuEl.hidden = false;
  homeEl.hidden = true;
  titleEl.textContent = 'Truck & Racer Party';
}

homeEl.addEventListener('click', goHome);

window.addEventListener('pointerdown', () => sound.unlock());

canvas.addEventListener('pointerdown', (e) => {
  if (!current) return;
  const r = canvas.getBoundingClientRect();
  current.pointer(e.clientX - r.left, e.clientY - r.top);
});

/* ---------- main loop ---------- */

function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  const fit = fitCanvas(canvas);
  env.ctx = fit.ctx;
  env.W = fit.W;
  env.H = fit.H;
  env.s = Math.max(18, Math.min(env.W, env.H) * 0.06, 34);

  if (current) {
    current.update(dt);
    env.particles.update(dt);
    env.ctx.clearRect(0, 0, env.W, env.H);
    current.draw();
    env.particles.draw(env.ctx);
  }
  requestAnimationFrame(loop);
}

loadSprites();
buildMenu();
requestAnimationFrame(loop);
