// Generates the PNG icons from public/favicon.svg (the single source of truth for the mark).
//   npm run icons
// Uses `sharp`, which Next.js already installs as an optional dependency.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const root = new URL('..', import.meta.url);
const svg = await readFile(new URL('public/favicon.svg', root), 'utf8');

const PLATE = '<rect id="plate" width="64" height="64" rx="14"';
const EMBLEM = '<g id="emblem" transform="translate(-4 0.5)">';
if (!svg.includes(PLATE) || !svg.includes(EMBLEM)) {
  throw new Error('public/favicon.svg no longer has the #plate / #emblem markers this script relies on.');
}

/** Shrinks the emblem around the centre of the 64x64 canvas. */
const scaled = (source, factor) =>
  source.replace(EMBLEM, `<g id="emblem" transform="translate(32 32) scale(${factor}) translate(-32 -32) translate(-4 0.5)">`);
/** Square plate, no rounded corners: the OS applies its own mask. */
const fullBleed = (source) => source.replace(PLATE, PLATE.replace('rx="14"', 'rx="0"'));

const variants = [
  // "any": the squircle exactly as drawn, transparent corners.
  { file: 'icons/icon-192.png', size: 192, svg },
  { file: 'icons/icon-512.png', size: 512, svg },
  { file: 'icons/favicon-32.png', size: 32, svg },
  // "maskable": full-bleed, with the emblem inside the central 80% safe zone so no mask can crop it.
  { file: 'icons/maskable-192.png', size: 192, svg: scaled(fullBleed(svg), 0.72) },
  { file: 'icons/maskable-512.png', size: 512, svg: scaled(fullBleed(svg), 0.72) },
  // iOS draws its own rounded corners and fills transparency with black, so it needs a full-bleed square.
  { file: 'icons/apple-touch-icon.png', size: 180, svg: scaled(fullBleed(svg), 0.92) },
];

await mkdir(new URL('public/icons/', root), { recursive: true });
for (const { file, size, svg: source } of variants) {
  const png = await sharp(Buffer.from(source), { density: (72 * size) / 64 * 2 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(new URL(`public/${file}`, root), png);
  console.log(`public/${file}  ${size}x${size}  ${(png.length / 1024).toFixed(1)} KB`);
}
