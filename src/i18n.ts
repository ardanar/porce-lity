import { EN } from './i18n-en';

export type Lang = 'tr' | 'en';

const STORE_KEY = 'porce-lang';
const SWITCH_KEY = 'porce-switch-scroll';

const safe = <T>(fn: () => T, fallback: T): T => {
  try { return fn(); } catch { return fallback; }
};

function detect(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'tr' || q === 'en') return q;
  const stored = safe(() => localStorage.getItem(STORE_KEY), null);
  if (stored === 'tr' || stored === 'en') return stored;
  return navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export const lang: Lang = detect();

/** Strings used only from scripts (the HTML strings live in i18n-en.ts). */
const JS = {
  pigment: { tr: 'Pigment', en: 'Pigment' },
  doku: { tr: 'Doku', en: 'Texture' },
  porsuk: { tr: 'Porsuk', en: 'Badger' },
  seeBase: { tr: 'Altını gör', en: 'See the base' },
  formFlat: { tr: 'Düz tabak', en: 'Dinner plate' },
  formDeep: { tr: 'Derin tabak', en: 'Deep plate' },
  formBowl: { tr: 'Kase', en: 'Bowl' },
  subFlat: { tr: 'Alçak kenar', en: 'Low rim' },
  subDeep: { tr: 'Yüksek kenar', en: 'High rim' },
  subBowl: { tr: 'Derin form', en: 'Deep form' },
  krem: { tr: 'Krem (özel)', en: 'Cream (special)' },
  remove: { tr: 'Kaldır', en: 'Remove' },
  addedTable: { tr: 'Sofranıza eklendi.', en: 'Added to your table.' },
  tableFull: { tr: 'Sofranız dolu: en fazla 12 parça.', en: 'Your table is full: up to 12 pieces.' },
  addedSample: { tr: 'Numune kutunuza eklendi.', en: 'Added to your sample box.' },
  sampleDup: { tr: 'Bu renk zaten kutunuzda.', en: 'This colour is already in your box.' },
  sampleFull: { tr: 'Numune kutunuz dolu: en fazla 6 renk.', en: 'Your sample box is full: up to 6 colours.' },
  quoteSubject: { tr: 'Porcelity sofra teklifi', en: 'Porcelity table quote' },
  quoteIntro: { tr: 'Merhaba, aşağıdaki sofra için teklif almak istiyorum:', en: 'Hello, I would like a quote for this table:' },
  sampleSubject: { tr: 'Porcelity numune talebi', en: 'Porcelity sample request' },
  sampleIntro: { tr: 'Merhaba, aşağıdaki renklerden numune istiyorum:', en: 'Hello, I would like samples of these colours:' },
  seeTop: { tr: 'Üstünü gör', en: 'See the top' },
  title: { tr: 'Porcelity — TURKISH DELIGHT Serisi', en: 'Porcelity — TURKISH DELIGHT Series' },
  description: {
    tr: 'Rengini sırından değil, kendi bünyesinden alan porselen. Porcelity TURKISH DELIGHT renkli bünye koleksiyonu.',
    en: 'Porcelain that takes its colour from its own body, not its glaze. The Porcelity TURKISH DELIGHT colour-body collection.',
  },
} satisfies Record<string, Record<Lang, string>>;

export const t = (key: keyof typeof JS) => JS[key][lang];
export const pct = (v: number) => (lang === 'tr' ? `%${Math.round(v)}` : `${Math.round(v)}%`);

const ATTRS = ['alt', 'aria-label', 'cursor'] as const;

/** Swap DOM copy to English (Turkish is the authored default). Runs before text splitting. */
export function applyLang() {
  document.documentElement.lang = lang;
  document.title = t('title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('description'));

  if (lang === 'en') {
    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const v = EN[el.dataset.i18n!];
      if (v) el.innerHTML = v;
    });
    ATTRS.forEach((attr) => {
      document.querySelectorAll<HTMLElement>(`[data-i18n-${attr}]`).forEach((el) => {
        const v = EN[el.getAttribute(`data-i18n-${attr}`)!];
        if (v) el.setAttribute(attr === 'cursor' ? 'data-cursor' : attr, v);
      });
    });
  }

  document.querySelectorAll<HTMLElement>('.js-lang').forEach((b) => {
    b.textContent = lang === 'tr' ? 'EN' : 'TR';
    b.setAttribute('aria-label', lang === 'tr' ? 'Switch to English' : 'Türkçeye geç');
    b.addEventListener('click', switchLang);
  });
}

function switchLang() {
  const next: Lang = lang === 'tr' ? 'en' : 'tr';
  safe(() => localStorage.setItem(STORE_KEY, next), undefined);
  // remember the block in view (pin spacers included) rather than raw pixels: layout is identical in both languages
  const blocks = [...document.querySelectorAll('main > *')];
  const mid = window.innerHeight / 2;
  const i = Math.max(0, blocks.findIndex((b) => { const r = b.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }));
  const off = window.scrollY - (blocks[i].getBoundingClientRect().top + window.scrollY);
  safe(() => sessionStorage.setItem(SWITCH_KEY, JSON.stringify({ i, off })), undefined);
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  document.body.classList.add('is-switching');
  setTimeout(() => location.replace(url), 550);
}

/** Position saved by a language switch, consumed once; null on a normal visit. */
export function takeSwitchScroll(): { i: number; off: number } | null {
  const v = safe(() => sessionStorage.getItem(SWITCH_KEY), null);
  if (v === null) return null;
  safe(() => sessionStorage.removeItem(SWITCH_KEY), undefined);
  return safe(() => JSON.parse(v), { i: 0, off: 0 });
}

/** Scroll target for a saved position, measured against the current (pinned) layout. */
export function resolveSwitchScroll(pos: { i: number; off: number }) {
  const el = document.querySelectorAll('main > *')[pos.i];
  return el ? el.getBoundingClientRect().top + window.scrollY + pos.off : 0;
}
