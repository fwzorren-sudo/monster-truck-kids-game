/* Flood-fills the background color (sampled from the corner) and keys it to
   transparent alpha. Diffusion models can't emit real alpha, so generated
   sprites are run through this before they go into assets/. Usage:
   node tests/key-bg.js <png> [output-png] */

const fs = require('fs');
const zlib = require('zlib');

const CRC_TABLE = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

const input = process.argv[2];
const output = process.argv[3] || input;

const buf = fs.readFileSync(input);
let p = 8, w = 0, h = 0, idat = null;
while (p + 8 <= buf.length) {
  const len = buf.readUInt32BE(p);
  const type = buf.slice(p + 4, p + 8).toString('ascii');
  const data = buf.slice(p + 8, p + 8 + len);
  if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); }
  // IDAT chunks together form one zlib stream, so concatenate them.
  if (type === 'IDAT') idat = idat ? Buffer.concat([idat, data]) : data;
  p += 12 + len;
}

if (!idat) { console.log('no IDAT'); process.exit(1); }

// Unfilter to RGBA pixels.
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
    // Per the PNG spec, the left neighbor is 0 when x < bpp and the top
    // neighbor is 0 on the first row.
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

// Background color from corner pixels.
const bg = [px[0], px[1], px[2]];
const tol = Number(process.argv[4]) || 40;

// Flood fill from all border pixels whose color is within tolerance of bg.
const visited = new Uint8Array(w * h);
const stack = [];
function pushIfBorder(x, y) {
  const i = y * w + x;
  if (!visited[i]) { visited[i] = 1; stack.push(i); }
}
for (let x = 0; x < w; x++) { pushIfBorder(x, 0); pushIfBorder(x, h - 1); }
for (let y = 0; y < h; y++) { pushIfBorder(0, y); pushIfBorder(w - 1, y); }

while (stack.length) {
  const i = stack.pop();
  const o = i * bpp;
  if (Math.abs(px[o] - bg[0]) <= tol && Math.abs(px[o + 1] - bg[1]) <= tol && Math.abs(px[o + 2] - bg[2]) <= tol) {
    px[o + 3] = 0;
    const x = i % w, y = (i / w) | 0;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && !visited[ny * w + nx]) {
        visited[ny * w + nx] = 1;
        stack.push(ny * w + nx);
      }
    }
  }
}

// Re-encode (filter 0 per row).
const outRaw = Buffer.alloc(h * (1 + stride));
for (let y = 0; y < h; y++) {
  outRaw[y * (1 + stride)] = 0;
  px.copy(outRaw, y * (1 + stride) + 1, y * stride, (y + 1) * stride);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(w, 0);
ihdr.writeUInt32BE(h, 4);
ihdr[8] = 8;
ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from('89504e470d0a1a0a', 'hex'),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(outRaw)),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(output, png);

let transparent = 0;
for (let i = 3; i < px.length; i += 4) if (px[i] === 0) transparent++;
console.log('keyed', transparent, 'pixels to transparent ->', output, 'bg color:', bg.join(','));
