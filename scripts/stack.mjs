// Renders the collection images (two plates, the upper one turned over) through scripts/stack.html
// in headless Chrome, then trims them to public/img/plate-<name>-ikili.webp.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { createServer } from 'vite';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// [name, body colour sampled from the photos, turn of the upper plate in degrees]
const PLATES = [['gul', '8f5859', -30], ['mavi', '8fb0d8', 20], ['karadut', '3d403b', -60], ['nar', 'a8606c', 40], ['fistik', '677353', -10]];

const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen();
const tmp = mkdtempSync(join(tmpdir(), 'stack-'));
try {
  for (const [name, color, turn] of PLATES) {
    const png = join(tmp, `${name}.png`);
    // async, so this process keeps serving the page to Chrome
    await promisify(execFile)(CHROME, [
      '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
      '--default-background-color=00000000', '--window-size=1800,1480', '--virtual-time-budget=8000',
      `--user-data-dir=${join(tmp, 'chrome')}`, `--screenshot=${png}`,
      `http://localhost:5199/scripts/stack.html?c=${color}&turn=${turn}`,
    ]);
    await sharp(png).trim().webp({ quality: 88, alphaQuality: 90 }).toFile(`public/img/plate-${name}-ikili.webp`);
    console.log(name);
  }
} finally {
  await server.close();
  rmSync(tmp, { recursive: true, force: true });
}
