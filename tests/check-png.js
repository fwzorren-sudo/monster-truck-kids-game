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

const file = process.argv[2];
const buf = fs.readFileSync(file);
let p = 8;
while (p + 8 <= buf.length) {
  const len = buf.readUInt32BE(p);
  if (p + 12 + len > buf.length) { console.log('malformed chunk at ' + p + ', len ' + len); break; }
  const type = buf.slice(p + 4, p + 8).toString('ascii');
  const data = buf.slice(p + 8, p + 8 + len);
  const storedCrc = buf.readUInt32BE(p + 8 + len);
  const computed = crc32(Buffer.concat([Buffer.from(type, 'ascii'), data]));
  console.log(type, 'len=' + len, 'crc=' + storedCrc.toString(16), storedCrc === computed ? 'OK' : 'BAD (computed ' + computed.toString(16) + ')');
  if (type === 'IHDR') {
    console.log('  w=' + data.readUInt32BE(0), 'h=' + data.readUInt32BE(4), 'bitDepth=' + data[8], 'colorType=' + data[9]);
  }
  if (type === 'IDAT') {
    try {
      const raw = zlib.inflateSync(data);
      const w = data.length; // placeholder
      console.log('  inflate OK, rawSize=' + raw.length);
    } catch (e) {
      console.log('  inflate FAILED: ' + e.message);
    }
  }
  p += 12 + len;
}
