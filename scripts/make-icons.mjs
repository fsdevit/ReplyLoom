import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "public", "icons", "replymosaic.svg");
const outputPath = path.join(root, "public", "icons");
const background = "#1F2937";
const svg = await readFile(sourcePath);
await mkdir(outputPath, { recursive: true });

async function render(size, options = {}) {
  const margin = options.safeZone ? Math.round(size * 0.1) : 0;
  const markSize = size - margin * 2;
  const mark = await sharp(svg).resize(markSize, markSize, { fit: "contain" }).png().toBuffer();
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: options.transparent ? { r: 0, g: 0, b: 0, alpha: 0 } : background,
    },
  })
    .composite([{ input: mark, left: margin, top: margin }])
    .png()
    .toBuffer();
}

const outputs = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["icon-maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, false],
  ["app-icon-1024.png", 1024, false],
];

for (const [filename, size, safeZone] of outputs) {
  const png = await render(size, { safeZone });
  await writeFile(path.join(outputPath, filename), png);
}

const faviconPng = await render(64);
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(1, 4);
icoHeader.writeUInt8(64, 6);
icoHeader.writeUInt8(64, 7);
icoHeader.writeUInt8(0, 8);
icoHeader.writeUInt8(0, 9);
icoHeader.writeUInt16LE(1, 10);
icoHeader.writeUInt16LE(32, 12);
icoHeader.writeUInt32LE(faviconPng.length, 14);
icoHeader.writeUInt32LE(22, 18);
await writeFile(path.join(root, "public", "favicon.ico"), Buffer.concat([icoHeader, faviconPng]));

console.log(`Generated ${outputs.length} app icons and favicon.ico in ${outputPath}`);
