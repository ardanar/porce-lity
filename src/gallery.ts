import gsap from 'gsap';
import { t } from './i18n';

type Tile = { src: string; name: string; bg?: string; kind?: 'plate' | 'mark'; en?: boolean };

const ITEMS: Tile[] = [
  { src: '/img/plate-gul.webp', name: 'Gül', bg: '#e9cfc9', kind: 'plate' },
  { src: '/img/kapak-1.webp', name: 'Porcelity', en: true },
  { src: '/img/plate-mavi.webp', name: 'Mavi Rüya', bg: '#213e92', kind: 'plate' },
  { src: '/img/gul-powder.webp', name: t('pigment') },
  { src: '/img/plate-karadut.webp', name: 'Karadut', bg: '#3a3a3e', kind: 'plate' },
  { src: '/img/badger.webp', name: t('porsuk') },
  { src: '/img/plate-nar.webp', name: 'Nar', bg: '#8e3346', kind: 'plate' },
  { src: '/img/nar-texture.webp', name: t('doku') },
  { src: '/img/plate-fistik.webp', name: 'Fıstık', bg: '#3f4a33', kind: 'plate' },
  { src: '/img/logo-badger.svg', name: 'Porce-lity', bg: '#e7a8b3', kind: 'mark', en: true },
  { src: '/img/kapak-3.webp', name: 'Mavi Rüya' },
  { src: '/img/kapak-6.webp', name: 'Fıstık' },
];

const COLS = 6;
const ROWS = 4;

/** Infinite, draggable, wrap-around image wall. Calls onOpen when a tile is clicked (not dragged). */
export function initGallery(root: HTMLElement, onOpen: (src: string, name: string) => void, reduce: boolean) {
  const grid = root.querySelector<HTMLElement>('.galeri__grid')!;
  const tiles = Array.from({ length: COLS * ROWS }, (_, i) => {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    const item = ITEMS[(c * 5 + r * 7) % ITEMS.length];
    const el = document.createElement('figure');
    el.className = 'gt' + (item.kind ? ` gt--${item.kind}` : '');
    if (item.bg) el.style.setProperty('--bg', item.bg);
    el.innerHTML = `<img src="${item.src}" alt="${item.name}" loading="lazy" draggable="false" /><figcaption${item.en ? ' lang="en"' : ''}>${item.name}</figcaption>`;
    grid.appendChild(el);
    return { el, c, r, item };
  });

  let cellW = 0;
  let cellH = 0;
  let wrapX = gsap.utils.wrap(0, 1);
  let wrapY = gsap.utils.wrap(0, 1);
  const layout = () => {
    const w = gsap.utils.clamp(200, 360, window.innerWidth * 0.21);
    const h = w * 1.28;
    const gap = w * 0.09;
    cellW = w + gap;
    cellH = h + gap;
    wrapX = gsap.utils.wrap(-cellW, COLS * cellW - cellW);
    wrapY = gsap.utils.wrap(-cellH, ROWS * cellH - cellH);
    tiles.forEach(({ el }) => { el.style.width = `${w}px`; el.style.height = `${h}px`; });
  };
  layout();
  window.addEventListener('resize', layout);

  let x = 0;
  let y = 0;
  let vx = reduce ? 0 : -0.35;
  let vy = 0;
  let dragging = false;
  let moved = 0;
  let px = 0;
  let py = 0;

  root.addEventListener('pointerdown', (e) => {
    dragging = true;
    moved = 0;
    px = e.clientX;
    py = e.clientY;
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - px;
    const dy = e.pointerType === 'mouse' ? e.clientY - py : 0;
    px = e.clientX;
    py = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    vx = dx;
    vy = dy;
  });
  const release = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (moved < 6) {
      root.releasePointerCapture(e.pointerId);
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gt');
      const tile = tiles.find((t) => t.el === hit);
      if (tile) onOpen(tile.item.src, tile.item.name);
    }
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', () => (dragging = false));

  /** Page scroll nudges the wall vertically for a parallax feel. */
  const nudge = (velocity: number) => { vy -= velocity * 0.04; };

  let visible = false;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(root);

  gsap.ticker.add(() => {
    if (!visible) return;
    x += vx;
    y += vy;
    if (!dragging) {
      vx += ((reduce ? 0 : -0.35) - vx) * 0.05;
      vy *= 0.92;
    }
    const skew = gsap.utils.clamp(-8, 8, vx * 0.25);
    tiles.forEach(({ el, c, r }) => {
      const tx = wrapX(c * cellW + x);
      const ty = wrapY(r * cellH + y + (c % 2 ? cellH / 2 : 0));
      el.style.transform = `translate3d(${tx}px, ${ty}px, 0) skewX(${skew}deg)`;
    });
  });

  return { nudge };
}
