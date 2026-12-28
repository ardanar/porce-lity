import sharp from 'sharp';
const src = process.argv[2];
const out = 'public/img/';
await sharp(src).trim().png().toFile(out + 'logo-full.png');
const cut = Buffer.from('<svg width="580" height="805"><rect x="395" y="372" width="185" height="433" fill="#000"/></svg>');
await sharp(await sharp(await sharp(src).extract({ left: 0, top: 0, width: 580, height: 805 }).png().toBuffer()).composite([{ input: cut, blend: 'dest-out' }]).png().toBuffer()).trim().png().toFile(out + 'logo-mark.png');
const cutW = Buffer.from('<svg width="920" height="168"><rect x="0" y="0" width="140" height="52" fill="#000"/></svg>');
await sharp(await sharp(await sharp(src).extract({ left: 405, top: 340, width: 920, height: 168 }).png().toBuffer()).composite([{ input: cutW, blend: 'dest-out' }]).png().toBuffer()).trim().png().toFile(out + 'logo-word.png');
// favicon: cream mark on wine circle
const mark = await sharp(out + 'logo-mark.png').resize(150, 150, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
const cream = await sharp({ create: { width: 150, height: 150, channels: 4, background: '#f6ecdd' } }).composite([{ input: mark, blend: 'dest-in' }]).png().toBuffer();
const circle = Buffer.from('<svg width="192" height="192"><circle cx="96" cy="96" r="96" fill="#2b0710"/></svg>');
await sharp(circle).composite([{ input: cream, left: 24, top: 22 }]).png().toFile('public/favicon.png');
for (const f of ['logo-full', 'logo-mark', 'logo-word']) { const m = await sharp(out + f + '.png').metadata(); console.log(f, m.width, m.height); }
