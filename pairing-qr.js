'use strict';

// Numeric QR Model 2, version 1-L. Eight digits fit in one data block.
function relayPairingQr(canvas, code) {
  const size = 21;
  const modules = Array.from({length: size}, () => Array(size).fill(null));
  const set = (x, y, dark) => { modules[y][x] = Boolean(dark); };
  const bits = [];
  const append = (value, length) => {
    for (let bit = length - 1; bit >= 0; bit--) bits.push((value >>> bit) & 1);
  };

  append(1, 4);
  append(code.length, 10);
  const groups = code.match(/\d{1,3}/g);
  for (const group of groups) append(Number(group), [0, 4, 7, 10][group.length]);
  append(0, 4);
  while (bits.length % 8) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    data.push(bits.slice(i, i + 8).reduce((byte, bit) => (byte << 1) | bit, 0));
  }
  for (let i = 0; data.length < 19; i++) data.push(i % 2 ? 0x11 : 0xec);

  // Seven Reed–Solomon check bytes over the QR field with primitive polynomial 0x11d.
  function multiply(a, b) {
    let result = 0;
    while (b) {
      if (b & 1) result ^= a;
      a = (a << 1) ^ (a & 0x80 ? 0x11d : 0);
      b >>>= 1;
    }
    return result;
  }

  let generator = [1];
  for (let degree = 0, root = 1; degree < 7; degree++, root = multiply(root, 2)) {
    const next = [...generator, 0];
    generator.forEach((value, i) => { next[i + 1] ^= multiply(value, root); });
    generator = next;
  }
  const remainder = [...data, 0, 0, 0, 0, 0, 0, 0];
  data.forEach((_, i) => {
    const factor = remainder[i];
    generator.forEach((coefficient, j) => { remainder[i + j] ^= multiply(coefficient, factor); });
  });
  const codewords = [...data, ...remainder.slice(data.length)];

  for (const [cx, cy] of [[3, 3], [17, 3], [3, 17]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= size || y < 0 || y >= size) continue;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, ring !== 2 && ring !== 4);
      }
    }
  }

  for (let i = 8; i < 13; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }

  // Precomputed format word for error correction L and mask 0.
  const format = 0x77c4;
  const formatBit = i => (format >>> i) & 1;
  for (let i = 0; i < 6; i++) set(8, i, formatBit(i));
  set(8, 7, formatBit(6));
  set(8, 8, formatBit(7));
  set(7, 8, formatBit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, formatBit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, formatBit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, formatBit(i));
  set(8, size - 8, true);

  let offset = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let i = 0; i < size; i++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (modules[y][x] !== null) continue;
        const bit = (codewords[offset >>> 3] >>> (7 - (offset & 7))) & 1;
        set(x, y, bit ^ ((x + y) % 2 === 0));
        offset++;
      }
    }
  }

  const scale = 8;
  canvas.width = canvas.height = (size + 8) * scale;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#131c34';
  modules.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) context.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
  }));
}
