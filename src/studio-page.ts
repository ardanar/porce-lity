import './style.css';
import { applyLang, t } from './i18n';
import { initStudio } from './studio';

applyLang();
document.title = 'Porcelity Studio';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;

/* ---------- Studio (3D plate, lazy) ---------- */
let plateApi: Awaited<ReturnType<typeof import('./plate3d').initPlate>> | null = null;
const studio = initStudio($('.studio'), () => plateApi);
// "Try it in the Studio" from the plate sheet arrives with ?renk=<colour>
const renk = new URLSearchParams(location.search).get('renk');
if (renk) studio.select(renk);

const canvas = $<HTMLCanvasElement>('.js-plate3d');
import('./plate3d').then(({ initPlate }) => {
  const start = studio.initial();
  plateApi = initPlate(canvas, start.hex);
  if (start.form !== 'flat') plateApi.setForm(start.form);
});

const flipLabel = $('.js-flip-label');
flipLabel.textContent = t('seeBase');
$('.js-flip').addEventListener('click', () => {
  if (!plateApi) return;
  flipLabel.textContent = plateApi.toggleBase() ? t('seeTop') : t('seeBase');
});

// the drag hint bows out after the first turn of the plate
canvas.addEventListener('pointerdown', () => $('.js-hint').classList.add('is-gone'), { once: true });
