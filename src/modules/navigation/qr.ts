/**
 * Автономный генератор QR-кодов (ISO/IEC 18004, Byte mode, уровень коррекции M, версии 1–6)
 * с рендером в чистый SVG без внешних зависимостей и сетевых CDN.
 */

const VERSION_CAPACITY_M = [0, 14, 26, 42, 62, 84, 106]; // max bytes at EC level M
const VERSION_EC_M: Array<{ total: number; ecPerBlock: number; blocks: number }> = [
  { total: 0, ecPerBlock: 0, blocks: 0 },
  { total: 26, ecPerBlock: 10, blocks: 1 },
  { total: 44, ecPerBlock: 16, blocks: 1 },
  { total: 70, ecPerBlock: 26, blocks: 1 },
  { total: 100, ecPerBlock: 18, blocks: 2 },
  { total: 134, ecPerBlock: 24, blocks: 2 },
  { total: 172, ecPerBlock: 16, blocks: 4 },
];

const ALIGNMENT_POSITIONS: number[][] = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
];

// GF(256) with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]!;
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!;
}

function rsGenerator(degree: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j] = (next[j]! ^ poly[j]!) & 0xff;
      next[j + 1] = (next[j + 1]! ^ gfMul(poly[j]!, factor)) & 0xff;
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGenerator(ecCount);
  const rem = new Uint8Array(ecCount);
  for (const byte of data) {
    const factor = byte ^ rem[0]!;
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    for (let i = 0; i < ecCount; i++) {
      rem[i] = rem[i]! ^ gfMul(gen[i + 1]!, factor);
    }
  }
  return rem;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  while (version < VERSION_CAPACITY_M.length && bytes.length > VERSION_CAPACITY_M[version]!) {
    version++;
  }
  if (version >= VERSION_CAPACITY_M.length) {
    throw new Error('QR payload exceeds supported length (106 bytes).');
  }

  const spec = VERSION_EC_M[version]!;
  const dataCodewords = spec.total - spec.ecPerBlock * spec.blocks;

  // Encode byte stream: mode 0100, 8-bit length, payload, terminator, pad bytes
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = dataCodewords * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(dataCodewords);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | (bits[i + j] ?? 0);
    data[byteIdx++] = val;
  }
  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < dataCodewords) {
    data[byteIdx++] = pads[padIdx++ % 2]!;
  }

  // Split into equal blocks (versions 1..6 at level M all have equal-sized blocks)
  const blockLen = dataCodewords / spec.blocks;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = data.slice(b * blockLen, (b + 1) * blockLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
  }

  const codewords: number[] = [];
  for (let i = 0; i < blockLen; i++) {
    for (const block of dataBlocks) codewords.push(block[i]!);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const block of ecBlocks) codewords.push(block[i]!);
  }

  const size = version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    modules[r]![c] = dark;
    isFunction[r]![c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFn(r, c, inOuter && (isBorder || isCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const align = ALIGNMENT_POSITIONS[version] ?? [];
  for (const r of align) {
    for (const c of align) {
      if (isFunction[r]![c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFn(r + dr, c + dc, dist !== 1);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Dark module + reserve format info areas
  setFn(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (!isFunction[8]![i]) setFn(8, i, false);
    if (!isFunction[i]![8]) setFn(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, false);
    setFn(size - 1 - i, 8, false);
  }

  // Place data bits in zigzag
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const col = right - j;
        const upward = ((right + 1) & 2) === 0;
        const row = upward ? size - 1 - vert : vert;
        if (!isFunction[row]![col] && bitIndex < totalBits) {
          const cw = codewords[bitIndex >>> 3]!;
          const dark = ((cw >>> (7 - (bitIndex & 7))) & 1) !== 0;
          modules[row]![col] = dark;
          bitIndex++;
        }
      }
    }
  }

  // Apply mask 0 ((r + c) % 2 === 0) and write format bits (EC level M = 00, mask 0 = 000)
  const mask = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunction[r]![c] && (r + c) % 2 === 0) {
        modules[r]![c] = !modules[r]![c];
      }
    }
  }

  const formatBits = computeFormatBits(0b00, mask);
  const fbit = (k: number) => ((formatBits >>> k) & 1) !== 0;
  // Top-left around finder: bit 14 (MSB) at (8,0) -> bit 0 (LSB) at (0,8)
  for (let i = 0; i <= 5; i++) modules[8]![i] = fbit(14 - i);
  modules[8]![7] = fbit(8);
  modules[8]![8] = fbit(7);
  modules[7]![8] = fbit(6);
  for (let i = 0; i <= 5; i++) modules[5 - i]![8] = fbit(5 - i);

  // Bottom-left (bits 14..8) & top-right (bits 7..0)
  for (let i = 0; i < 7; i++) modules[size - 1 - i]![8] = fbit(14 - i);
  for (let i = 0; i < 8; i++) modules[8]![size - 8 + i] = fbit(7 - i);

  return modules;
}

function computeFormatBits(ecBits: number, mask: number): number {
  const data = (ecBits << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

export function renderQrSvg(text: string, options: { quietZone?: number; color?: string; background?: string } = {}): string {
  const matrix = generateQrMatrix(text);
  const quiet = options.quietZone ?? 3;
  const size = matrix.length + quiet * 2;
  const color = options.color ?? '#18181b';
  const background = options.background ?? '#ffffff';

  const rects: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r]!;
    for (let c = 0; c < row.length; c++) {
      if (row[c]) {
        rects.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="${background}"/><path d="${rects.join('')}" fill="${color}"/></svg>`;
}
