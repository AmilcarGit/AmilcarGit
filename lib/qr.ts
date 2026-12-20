// Generador de códigos QR sin dependencias (modo bytes, corrección de errores M, versiones 1 a 6: hasta 106 caracteres).
// Devuelve la matriz de módulos (true = oscuro). Verificado con un lector real en tests/qr.test.mjs.

// [bytes de corrección por bloque, bloques, bytes de datos por bloque] para el nivel M
const BLOCKS: Record<number, [number, number, number]> = {
  1: [10, 1, 16], 2: [16, 1, 28], 3: [26, 1, 44], 4: [18, 2, 32], 5: [24, 2, 43], 6: [16, 4, 27],
};
const ALIGN: Record<number, number[]> = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };

const EXP = new Array<number>(512);
const LOG = new Array<number>(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
})();

const mul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

function reedSolomon(data: number[], ecLen: number): number[] {
  let gen = [1];
  for (let i = 0; i < ecLen; i += 1) {
    const next = new Array<number>(gen.length + 1).fill(0);
    gen.forEach((coef, j) => {
      next[j] ^= coef;
      next[j + 1] ^= mul(coef, EXP[i]);
    });
    gen = next;
  }
  const result = new Array<number>(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ result[0];
    result.shift();
    result.push(0);
    for (let i = 0; i < ecLen; i += 1) result[i] ^= mul(gen[i + 1], factor);
  }
  return result;
}

function utf8(text: string): number[] {
  return Array.from(new TextEncoder().encode(text));
}

function buildCodewords(bytes: number[], version: number): number[] {
  const [ecLen, blocks, perBlock] = BLOCKS[version];
  const total = blocks * perBlock;
  const bits: number[] = [];
  const put = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  put(0b0100, 4);
  put(bytes.length, 8);
  bytes.forEach((byte) => put(byte, 8));
  put(0, Math.min(4, total * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0xec; data.length < total; pad ^= 0xec ^ 0x11) data.push(pad);

  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  for (let b = 0; b < blocks; b += 1) {
    const chunk = data.slice(b * perBlock, (b + 1) * perBlock);
    dataBlocks.push(chunk);
    ecBlocks.push(reedSolomon(chunk, ecLen));
  }
  const out: number[] = [];
  for (let i = 0; i < perBlock; i += 1) dataBlocks.forEach((block) => out.push(block[i]));
  for (let i = 0; i < ecLen; i += 1) ecBlocks.forEach((block) => out.push(block[i]));
  return out;
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function formatBits(mask: number): number {
  const data = (0b00 << 3) | mask; // nivel M = 00
  let rem = data << 10;
  for (let i = 14; i >= 10; i -= 1) if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  return ((data << 10) | rem) ^ 0x5412;
}

function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;
  for (let pass = 0; pass < 2; pass += 1) {
    const get = (i: number, j: number) => (pass === 0 ? m[i][j] : m[j][i]);
    for (let i = 0; i < n; i += 1) {
      let run = 1;
      for (let j = 1; j < n; j += 1) {
        if (get(i, j) === get(i, j - 1)) {
          run += 1;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
      for (let j = 0; j + 10 < n; j += 1) {
        const pat = (s: number[]) => s.every((v, k) => get(i, j + k) === !!v);
        if (pat([1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0]) || pat([0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1])) score += 40;
      }
    }
  }
  for (let i = 0; i < n - 1; i += 1)
    for (let j = 0; j < n - 1; j += 1) if (m[i][j] === m[i][j + 1] && m[i][j] === m[i + 1][j] && m[i][j] === m[i + 1][j + 1]) score += 3;
  const dark = m.flat().filter(Boolean).length;
  score += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  return score;
}

export function qrMatrix(text: string): boolean[][] {
  const bytes = utf8(text);
  let version = 1;
  while (version <= 6 && bytes.length > BLOCKS[version][1] * BLOCKS[version][2] - 2) version += 1;
  if (version > 6) throw new Error("Texto demasiado largo para el QR (máximo 106 caracteres)");

  const size = 17 + version * 4;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = dark;
    reserved[r][c] = true;
  };

  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r += 1)
      for (let c = -1; c <= 7; c += 1) {
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = inside && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        set(r0 + r, c0 + c, dark);
      }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  const positions = ALIGN[version];
  positions.forEach((r) =>
    positions.forEach((c) => {
      if (reserved[r][c]) return; // se cruza con un finder
      for (let dr = -2; dr <= 2; dr += 1)
        for (let dc = -2; dc <= 2; dc += 1) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }),
  );
  for (let i = 8; i < size - 8; i += 1) {
    if (!reserved[6][i]) set(6, i, i % 2 === 0);
    if (!reserved[i][6]) set(i, 6, i % 2 === 0);
  }
  set(size - 8, 8, true); // módulo oscuro fijo
  for (let i = 0; i < 9; i += 1) {
    if (!reserved[8][i]) set(8, i, false);
    if (!reserved[i][8]) set(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    if (!reserved[8][size - 1 - i]) set(8, size - 1 - i, false);
    if (!reserved[size - 1 - i][8]) set(size - 1 - i, 8, false);
  }

  const codewords = buildCodewords(bytes, version);
  const stream: number[] = [];
  codewords.forEach((byte) => {
    for (let i = 7; i >= 0; i -= 1) stream.push((byte >>> i) & 1);
  });

  const place = (mask: number) => {
    const result = modules.map((row) => row.slice());
    let index = 0;
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col -= 1;
      for (let step = 0; step < size; step += 1) {
        const r = upward ? size - 1 - step : step;
        for (let k = 0; k < 2; k += 1) {
          const c = col - k;
          if (reserved[r][c]) continue;
          const bit = index < stream.length ? stream[index] === 1 : false;
          index += 1;
          result[r][c] = bit !== MASKS[mask](r, c);
        }
      }
      upward = !upward;
    }
    const bits = formatBits(mask);
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i += 1) result[i][8] = bit(i);
    result[7][8] = bit(6);
    result[8][8] = bit(7);
    result[8][7] = bit(8);
    for (let i = 9; i < 15; i += 1) result[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i += 1) result[8][size - 1 - i] = bit(i);
    for (let i = 8; i < 15; i += 1) result[size - 15 + i][8] = bit(i);
    result[size - 8][8] = true;
    return result;
  };

  let best = place(0);
  let bestScore = penalty(best);
  for (let mask = 1; mask < 8; mask += 1) {
    const candidate = place(mask);
    const score = penalty(candidate);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}
