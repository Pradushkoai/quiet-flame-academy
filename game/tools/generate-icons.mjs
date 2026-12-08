// Генератор иконок PWA без внешних зависимостей: PNG (RGBA) пишется вручную,
// сжатие — node:zlib. Знак — «искра» в стиле проекта (тёмная бирюза, латунь, янтарь).
//
// Запуск: node game/tools/generate-icons.mjs
// Результат: game/assets/icons/{icon-192,icon-512,maskable-512,apple-touch-icon-180}.png

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const OUT_DIR = fileURLToPath(new URL("../assets/icons/", import.meta.url));

const TEAL_DEEP = [4, 19, 24];
const TEAL_MID = [10, 42, 48];
const AMBER = [255, 179, 71];
const AMBER_SOFT = [255, 215, 154];
const BRASS = [192, 138, 62];
const PARCHMENT = [246, 233, 207];

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function mix(a, b, t) {
  const k = clamp(t);
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k
  ];
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/* ---------- рисунок ---------- */

function shade(nx, ny, variant) {
  const maskable = variant === "maskable";
  const star = 0.42;
  const ringRadius = maskable ? 0.6 : 0.605;
  const ringWidth = maskable ? 0.024 : 0.022;

  let color = mix(TEAL_DEEP, TEAL_MID, clamp((ny + 1) / 2));

  const glow = clamp(1 - Math.hypot(nx, ny + 0.04) / 0.95);
  color = mix(color, AMBER, 0.3 * glow * glow);

  const ring = Math.abs(Math.hypot(nx, ny) - ringRadius);
  color = mix(color, BRASS, 0.85 * (1 - smoothstep(ringWidth * 0.5, ringWidth, ring)));

  const sx = Math.abs(nx) / star;
  const sy = Math.abs(ny) / star;
  const shape = Math.cbrt(sx) ** 2 + Math.cbrt(sy) ** 2;

  if (shape > 1) {
    const halo = clamp(1 - (shape - 1) / 0.75);
    color = mix(color, AMBER, 0.24 * halo * halo);
  } else {
    const t = clamp((ny / star + 1) / 2);
    color = mix(AMBER_SOFT, AMBER, t);
    const core = Math.hypot(nx, ny + 0.02) / (star * 0.62);
    const highlight = clamp(1 - core);
    color = mix(color, PARCHMENT, 0.32 * highlight * highlight);
  }

  return color;
}

function coverage(nx, ny, radius) {
  if (radius <= 0) return 1;
  const qx = Math.abs(nx) - (1 - radius);
  const qy = Math.abs(ny) - (1 - radius);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
  return outside <= 0 ? 1 : 0;
}

function render(size, variant) {
  const radius = variant === "maskable" || variant === "apple" ? 0 : 0.22;
  const samples = size >= 512 ? 2 : 3;
  const rgba = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let alpha = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const px = (((x + (sx + 0.5) / samples) / size) * 2 - 1);
          const py = (((y + (sy + 0.5) / samples) / size) * 2 - 1);
          const cover = coverage(px, py, radius);
          if (!cover) continue;
          const color = shade(px, py, variant);
          r += color[0];
          g += color[1];
          b += color[2];
          alpha += 1;
        }
      }

      const index = (y * size + x) * 4;
      if (alpha > 0) {
        const total = samples * samples;
        rgba[index] = Math.round(r / alpha);
        rgba[index + 1] = Math.round(g / alpha);
        rgba[index + 2] = Math.round(b / alpha);
        rgba[index + 3] = Math.round((alpha / total) * 255);
      }
    }
  }

  return rgba;
}

/* ---------- PNG ---------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePNG(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // бит на канал
  header[9] = 6; // RGBA
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

/* ---------- сборка ---------- */

const targets = [
  { file: "icon-192.png", size: 192, variant: "any" },
  { file: "icon-512.png", size: 512, variant: "any" },
  { file: "maskable-512.png", size: 512, variant: "maskable" },
  { file: "apple-touch-icon-180.png", size: 180, variant: "apple" }
];

mkdirSync(OUT_DIR, { recursive: true });

for (const target of targets) {
  const png = encodePNG(target.size, render(target.size, target.variant));
  writeFileSync(`${OUT_DIR}${target.file}`, png);
  console.log(`${target.file}: ${target.size}×${target.size}, ${png.length} байт`);
}
