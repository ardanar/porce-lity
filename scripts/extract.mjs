import sharp from 'sharp';
const S = process.argv[2];
const out = 'public/img/';
const masked = [['002','003','gul'],['004','005','mavi'],['006','007','karadut'],['009','010','nar'],['011','012','fistik']];
for (const [img, mask, name] of masked) {
  const alpha = await sharp(`${S}/p-${mask}.png`).extractChannel(0).raw().toBuffer();
  const { data, info } = await sharp(`${S}/p-${img}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  await sharp(data, { raw: info }).joinChannel(alpha, { raw: { width: info.width, height: info.height, channels: 1 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(`${out}plate-${name}.webp`);
}
const plain = [['000','cover',1600],['001','gul-texture',1200],['008','nar-texture',1200],['013','badger',900]];
await sharp(`${S}/p-001.png`).extract({ left: 0, top: 0, width: 500, height: 1448 }).webp({ quality: 84 }).toFile(`${out}gul-powder.webp`);
for (const [img, name, w] of plain) await sharp(`${S}/p-${img}.png`).resize({ width: w, withoutEnlargement: true }).webp({ quality: 84 }).toFile(`${out}${name}.webp`);
console.log('done');
