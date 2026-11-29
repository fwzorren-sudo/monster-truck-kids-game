export const TAU = Math.PI * 2;

export function rand(a, b) { return a + Math.random() * (b - a); }
export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

import { spr, blit, blitRotated, tileBg } from './sprites.js';

export const PALETTE = [
  { name: 'Red', hex: '#e8442e' },
  { name: 'Blue', hex: '#2e6fe8' },
  { name: 'Yellow', hex: '#f4b400' },
  { name: 'Green', hex: '#2ea44f' },
  { name: 'Orange', hex: '#f07720' },
  { name: 'Purple', hex: '#8e44c8' },
];

export function paletteKey(hex) {
  const p = PALETTE.find((c) => c.hex.toLowerCase() === String(hex).toLowerCase());
  return p ? p.name.toLowerCase() : null;
}

export function tileBackground(ctx, name, W, H, offset) {
  if (tileBg(ctx, name, W, H, offset || 0)) return true;
  return false;
}

/* ---------- sound ---------- */

class Sound {
  ctx = null;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) this.ctx = new AC();
  }

  tone(f0, f1, dur, type = 'sine', vol = 0.2) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  noise(dur, cutoff = 800) {
    if (!this.ctx) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    src.buffer = buf;
    src.connect(filter);
    filter.connect(this.ctx.destination);
    src.start();
  }

  rev() { this.tone(90, 55, 0.5, 'sawtooth', 0.15); }
  ding() { this.tone(660, 990, 0.3, 'triangle', 0.22); }
  pop() { this.tone(420, 60, 0.18, 'square', 0.18); this.noise(0.1, 1200); }
  splash() { this.noise(0.25, 600); }
  cheer() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.12, 'triangle', 0.18), i * 90)); }
  boop() { this.tone(300, 180, 0.22, 'triangle', 0.15); }
}

export const sound = new Sound();

/* ---------- speech ---------- */

let voice = null;

export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  if (!voice) {
    const voices = speechSynthesis.getVoices();
    voice = voices.find((v) => /^en-US/i.test(v.lang)) || voices.find((v) => v.lang.startsWith('en')) || voices[0] || null;
  }
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.rate = 1.05;
  u.pitch = 1.25;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

/* ---------- stars ---------- */

let starCount = 0;
try { starCount = Number(localStorage.getItem('truckparty-stars')) || 0; } catch { /* private mode */ }
let starsListener = null;

export function onStars(fn) { starsListener = fn; fn(starCount); }

export function addStar() {
  starCount += 1;
  try { localStorage.setItem('truckparty-stars', String(starCount)); } catch { /* private mode */ }
  if (starsListener) starsListener(starCount);
}

/* ---------- particles ---------- */

export class Particles {
  parts = [];

  burst(x, y, color, n = 16, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = speed * rand(0.3, 1);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, life: rand(0.4, 0.9), r: rand(3, 9), color });
    }
  }

  puff(x, y, color, n = 6) { this.burst(x, y, color, n, 70); }

  update(dt) {
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.life -= dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  clear() { this.parts = []; }
}

/* ---------- canvas fit (responsive + retina) ---------- */

export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(200, Math.floor(rect.height));
  const pw = Math.floor(w * dpr), ph = Math.floor(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W: w, H: h };
}

/* ---------- drawing helpers ---------- */

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function drawCar(ctx, x, y, s, cfg = {}, spin = 0) {
  const color = cfg.color || '#e8442e';
  const wheelR = s * (cfg.bigWheels ? 1.05 : 0.62);
  const bodyW = s * 3.1;
  const bodyH = s * 1.3;

  // Sprite path: body + wheels + decals if the assets have arrived.
  const key = paletteKey(color);
  const wheelName = cfg.bigWheels ? 'wheel-big' : 'wheel-small';
  if (key && spr('body-' + key) && spr(wheelName)) {
    const sh = s * 1.5;
    blit(ctx, 'body-' + key, x, y - wheelR - sh / 2 + wheelR * 0.4, bodyW, sh);
    if (cfg.flames) blit(ctx, 'decal-flames', x - s * 0.5, y - wheelR - sh * 0.55, s * 1.7, s * 0.9);
    if (cfg.spoiler) blit(ctx, 'decal-wing', x - s * 1.35, y - wheelR - sh - s * 0.2, s * 1.4, s * 1.2);
    for (const wx of [x - bodyW * 0.33, x + bodyW * 0.33]) {
      blitRotated(ctx, wheelName, wx, y, wheelR * 2, wheelR * 2, spin);
    }
    return;
  }

  // Programmatic fallback until assets arrive.

  // body
  roundRect(ctx, x - bodyW / 2, y - wheelR - bodyH, bodyW, bodyH + wheelR * 0.4, s * 0.4);
  ctx.fillStyle = color;
  ctx.fill();

  // cabin / window
  roundRect(ctx, x - bodyW * 0.18, y - wheelR - bodyH - s * 0.85, bodyW * 0.5, s * 1.0, s * 0.3);
  ctx.fillStyle = color;
  ctx.fill();
  roundRect(ctx, x - bodyW * 0.12, y - wheelR - bodyH - s * 0.72, bodyW * 0.36, s * 0.7, s * 0.2);
  ctx.fillStyle = '#cfe9f4';
  ctx.fill();

  // flames decal
  if (cfg.flames) {
    ctx.fillStyle = '#ff7a2e';
    for (let i = 0; i < 3; i++) {
      const fx = x + bodyW * 0.38 - i * s * 0.5;
      ctx.beginPath();
      ctx.moveTo(fx, y - wheelR - bodyH * 0.2);
      ctx.lineTo(fx - s * 0.45, y - wheelR - bodyH * 0.55);
      ctx.lineTo(fx - s * 0.2, y - wheelR - bodyH * 0.05);
      ctx.closePath();
      ctx.fill();
    }
  }

  // spoiler
  if (cfg.spoiler) {
    ctx.fillStyle = '#22304d';
    ctx.fillRect(x - bodyW * 0.46, y - wheelR - bodyH - s * 0.55, s * 0.22, s * 0.85);
    ctx.fillRect(x - bodyW * 0.52, y - wheelR - bodyH - s * 0.7, s * 0.7, s * 0.22);
  }

  // wheels
  for (const wx of [x - bodyW * 0.33, x + bodyW * 0.33]) {
    circle(ctx, wx, y, wheelR, '#1d232c');
    circle(ctx, wx, y, wheelR * 0.5, '#cfd6dd');
    ctx.strokeStyle = '#7c8894';
    ctx.lineWidth = Math.max(2, s * 0.12);
    for (let i = 0; i < 4; i++) {
      const a = spin + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(wx, y);
      ctx.lineTo(wx + Math.cos(a) * wheelR * 0.45, y + Math.sin(a) * wheelR * 0.45);
      ctx.stroke();
    }
  }
}
