// Builds the badger emblem assets from the supplied logo (wine ink on a cream plate).
// Ink becomes alpha on black, so CSS masks can recolour it.
import sharp from 'sharp';
const src = process.argv[2];
const out = 'public/img/';

async function inkMask(region, file, erase = []) {
  const { data, info } = await sharp(src).extract(region).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = info.width * info.height;
  const rgba = Buffer.alloc(px * 4);
  for (let i = 0; i < px; i++) {
    const g = data[i * 3 + 1];
    const a = Math.max(0, Math.min(255, ((228 - g) / 190) * 255));
    rgba[i * 4 + 3] = a; // rgb stays black
  }
  // knock out stray bits of neighbouring lettering/rules
  for (const [x0, y0, w, h] of erase)
    for (let y = y0; y < Math.min(info.height, y0 + h); y++)
      for (let x = x0; x < Math.min(info.width, x0 + w); x++) rgba[(y * info.width + x) * 4 + 3] = 0;
  await sharp(await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer())
    .trim({ threshold: 10 }).png().toFile(out + file);
  const m = await sharp(out + file).metadata();
  console.log(file, m.width, m.height);
}

await inkMask({ left: 250, top: 340, width: 750, height: 560 }, 'emblem.png');
await inkMask({ left: 405, top: 530, width: 460, height: 205 }, 'emblem-badger.png', [[0, 0, 44, 16], [410, 0, 50, 20], [410, 175, 50, 30]]);

// favicon: cream badger on wine circle
const badger = await sharp(out + 'emblem-badger.png').resize(150, 150, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
const cream = await sharp({ create: { width: 150, height: 150, channels: 4, background: '#f6ecdd' } }).composite([{ input: badger, blend: 'dest-in' }]).png().toBuffer();
const circle = Buffer.from('<svg width="192" height="192"><circle cx="96" cy="96" r="96" fill="#6e1e2e"/></svg>');
await sharp(circle).composite([{ input: cream, left: 21, top: 21 }]).png().toFile('public/favicon.png');

// wine-coloured emblem for places that show it as an image (gallery tile)
const em = await sharp(out + 'emblem.png').toBuffer();
const { width, height } = await sharp(em).metadata();
await sharp({ create: { width, height, channels: 4, background: '#6e1e2e' } }).composite([{ input: em, blend: 'dest-in' }]).png().toFile(out + 'emblem-wine.png');
