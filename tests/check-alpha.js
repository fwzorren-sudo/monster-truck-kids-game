/* Reports a PNG's size and whether it actually has transparent pixels.
   Usage: node tests/check-alpha.js <path> */

const fs = require('fs');
const zlib = require('zlib');

const buf = fs.readFileSync(process.argv[2]);
let p = 8;
let w = 0, h = 0, colorType = 0;
let idat = null;

while (p + 8 <= buf.length) {
  const len = buf.readUInt32BE(p);
  const type = buf.slice(p + 4, p + 8).toString('ascii');
  const data = buf.slice(p + 8, p + 8 + len);
  if (type === 'IHDR') {
    w = data.readUInt32BE(0);
    h = data.readUInt32BE(4);
    colorType = data[9];
  }
  // Multiple IDAT chunks form one zlib stream.
  if (type === 'IDAT') idat = idat ? Buffer.concat([idat, data]) : data;
  p += 12 + len;
}

console.log('size:', w + 'x' + h, 'colorType:', colorType, colorType === 6 ? '(RGBA - alpha channel present)' : '(no alpha)');

if (colorType !== 6 || !idat) {
  console.log('No true transparency possible.');
  process.exit(0);
}

// Unfilter scanlines (PNG filters 0-4) to inspect pixel alphas.
const raw = zlib.inflateSync(idat);
const bpp = 4, stride = w * bpp;
const px = Buffer.alloc(h * stride);
let rp = 0;
for (let y = 0; y < h; y++) {
  const filter = raw[rp++];
  const row = raw.slice(rp, rp + stride);
  rp += stride;
  for (let x = 0; x < stride; x++) {
    let val = row[x];
    // Left/top neighbors are 0 at the row start and on the first scanline.
    const left = x >= bpp ? px[y * stride + x - bpp] : 0;
    const top = y > 0 ? px[(y - 1) * stride + x] : 0;
    if (filter === 1) val = (val + left) & 255;
    else if (filter === 2) val = (val + top) & 255;
    else if (filter === 3) val = (val + ((left + top) >> 1)) & 255;
    else if (filter === 4) {
      const a = y > 0 ? px[(y - 1) * stride + x - bpp] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= bpp ? px[y * stride + x - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = (pa < pb && pa < pc) ? a : (pb < pc) ? b : c;
      val = (val + pred) & 255;
    }
    px[y * stride + x] = val;
  }
}

let transparent = 0, opaque = 0;
let minA = 255, maxA = 0;
for (let i = 3; i < px.length; i += 4) {
  const a = px[i];
  if (a === 0) transparent++;
  else if (a === 255) opaque++;
  if (a < minA) minA = a;
  if (a > maxA) maxA = a;
}

console.log('alpha pixels: fully transparent ' + transparent + ', fully opaque ' + opaque + ', range ' + minA + '-' + maxA);
console.log(transparent > 0 ? 'HAS real transparent pixels' : 'NO transparent pixels - model painted a fake background');
