import gsap from 'gsap';
import { t } from './i18n';
import type { PlateForm } from './plate3d';

type Colour = { id: string; name: string; hex: string; special?: boolean };
type Item = { form: PlateForm; colour: string };

export const COLOURS: Colour[] = [
  { id: 'karadut', name: 'Karadut', hex: '#2f302f' },
  { id: 'gul', name: 'Gül', hex: '#9a5a63' },
  { id: 'nar', name: 'Nar', hex: '#c4687a' },
  { id: 'mavi', name: 'Mavi Rüya', hex: '#8fb0d8' },
  { id: 'fistik', name: 'Fıstık', hex: '#62774b' },
  { id: 'badem', name: 'Badem', hex: '#b3a596' },
  { id: 'krem', name: '', hex: '#ece3d3', special: true },
];
const FORMS: PlateForm[] = ['flat', 'deep', 'bowl'];
const PAIRINGS: { name: string; colours: string[] }[] = [
  { name: 'Anadolu', colours: ['fistik', 'nar', 'krem'] },
  { name: 'Ege', colours: ['mavi', 'krem'] },
  { name: 'Paris', colours: ['gul', 'karadut'] },
  { name: 'Bohem', colours: ['fistik', 'gul'] },
  { name: 'Modern', colours: ['karadut', 'mavi'] },
];
const SAMPLE_MAX = 6;
const TABLE_MAX = 12;
const STORE = 'porce-studio';

const colour = (id: string) => COLOURS.find((c) => c.id === id)!;
const colourName = (c: Colour) => (c.special ? t('krem') : c.name);
const formName = (f: PlateForm) => t(f === 'flat' ? 'formFlat' : f === 'deep' ? 'formDeep' : 'formBowl');
const formSub = (f: PlateForm) => t(f === 'flat' ? 'subFlat' : f === 'deep' ? 'subDeep' : 'subBowl');

/** Small side-on profile of each form, filled with the current colour. */
const formIcon = (f: PlateForm) => {
  const body = {
    flat: 'M8 26 Q8 20 16 20 L104 20 Q112 20 112 26 Q112 32 100 33 L20 33 Q8 32 8 26 Z',
    deep: 'M10 16 Q10 12 16 12 L104 12 Q110 12 110 16 Q106 36 92 39 L28 39 Q14 36 10 16 Z',
    bowl: 'M22 8 Q22 5 26 5 L94 5 Q98 5 98 8 Q96 38 74 44 L46 44 Q24 38 22 8 Z',
  }[f];
  return `<svg viewBox="0 0 120 50" aria-hidden="true"><ellipse cx="60" cy="47" rx="40" ry="3" fill="rgba(43,7,16,.12)"/><path d="${body}" fill="var(--c)"/><path d="${body}" fill="url(#vg)" opacity=".5"/></svg>`;
};

function load(): { table: Item[]; samples: string[] } {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) || '{}');
    return { table: Array.isArray(v.table) ? v.table : [], samples: Array.isArray(v.samples) ? v.samples : [] };
  } catch {
    return { table: [], samples: [] };
  }
}

export function initStudio(
  root: HTMLElement,
  api: () => { setColor(hex: string): void; setForm(f: PlateForm): void } | null,
) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const state = { form: 'flat' as PlateForm, colour: 'gul', ...load() };
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ table: state.table, samples: state.samples })); } catch { /* private mode */ } };

  // shared gradient for the form icons
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="vg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs></svg>');

  /* ---- vitrin (forms) ---- */
  const vitrin = $('.js-vitrin');
  vitrin.innerHTML = FORMS.map((f) => `
    <button class="vitrin__card" data-form="${f}" aria-pressed="${f === state.form}">
      ${formIcon(f)}<b>${formName(f)}</b><small>${formSub(f)}</small>
    </button>`).join('');

  /* ---- colours ---- */
  const list = $('.js-renkler');
  list.innerHTML = COLOURS.filter((c) => !c.special).map((c, i) => `
    <li><button role="radio" aria-checked="${c.id === state.colour}" data-colour="${c.id}" style="--c:${c.hex}">
      <i></i><span>${c.name}</span><small>${String(i + 1).padStart(2, '0')}</small></button></li>`).join('');

  /* ---- pairings ---- */
  $('.js-eslesme').innerHTML = PAIRINGS.map((p) => `
    <div class="eslesme__card">
      <span class="eslesme__strip">${p.colours.map((id) => `<i style="--c:${colour(id).hex}"></i>`).join('')}</span>
      <b>${p.name}</b><div>${p.colours.map((id) => {
      const c = colour(id);
      return `<button data-colour="${id}" style="--c:${c.hex}"><i></i>${colourName(c)}</button>`;
    }).join('')}</div></div>`).join('');

  const nameEl = $('.js-plate-name');
  const watermark = root.querySelector<HTMLElement>('.js-watermark');
  const render = () => {
    const c = colour(state.colour);
    root.style.setProperty('--plate', c.hex);
    vitrin.querySelectorAll<HTMLElement>('.vitrin__card').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === state.form)));
    list.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.colour === state.colour)));
    root.querySelectorAll<HTMLElement>('.eslesme button').forEach((b) => b.classList.toggle('is-on', b.dataset.colour === state.colour));
    nameEl.textContent = `${formName(state.form)} · ${colourName(c)}`;
    if (watermark) watermark.textContent = colourName(c);
    renderTable();
    renderSamples();
  };

  const setColour = (id: string) => {
    if (id === state.colour) return;
    state.colour = id;
    api()?.setColor(colour(id).hex);
    gsap.fromTo(nameEl, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
    if (watermark) gsap.fromTo(watermark, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', delay: 0.05 });
    render();
  };
  const setForm = (f: PlateForm) => {
    if (f === state.form) return;
    state.form = f;
    api()?.setForm(f);
    render();
  };
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-colour], [data-form]');
    if (!el || !root.contains(el)) return;
    if (el.dataset.colour && !el.closest('.sofra, .numune')) setColour(el.dataset.colour);
    if (el.dataset.form && el.classList.contains('vitrin__card')) setForm(el.dataset.form as PlateForm);
  });

  /* ---- toast ---- */
  const toastEl = $('.js-toast');
  let toastTimer = 0;
  const toast = (msg: string) => {
    toastEl.textContent = msg;
    gsap.fromTo(toastEl, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out' });
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => gsap.to(toastEl, { opacity: 0, duration: 0.5 }), 2600);
  };
  const bump = (sel: string) => gsap.fromTo(root.querySelector(sel), { scale: 1.6 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)' });

  /* ---- my table ---- */
  const mini = (item: Item, i: number) => `
    <figure class="mini mini--${item.form}" style="--c:${colour(item.colour).hex}">
      <span class="mini__plate"></span>
      <figcaption><b>${formName(item.form)}</b>${colourName(colour(item.colour))}</figcaption>
      <button class="mini__x" data-remove="${i}" aria-label="${t('remove')}">×</button>
    </figure>`;
  const mail = (subject: string, lines: string[]) =>
    `mailto:info@porce-lity.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;

  function renderTable() {
    $('.js-sofra-list').innerHTML = state.table.map(mini).join('');
    $('.js-sofra-empty').hidden = state.table.length > 0;
    $('.js-sofra-count').textContent = String(state.table.length);
    $<HTMLAnchorElement>('.js-sofra-mail').href = mail(t('quoteSubject'), [
      t('quoteIntro'), '', ...state.table.map((it) => `• ${formName(it.form)} · ${colourName(colour(it.colour))}`),
    ]);
  }
  function renderSamples() {
    const slots = Array.from({ length: SAMPLE_MAX }, (_, i) => {
      const id = state.samples[i];
      if (!id) return '<div class="numune__slot"></div>';
      const c = colour(id);
      return `<div class="numune__slot is-full" style="--c:${c.hex}"><i></i><span>${colourName(c)}</span><button class="mini__x" data-unsample="${i}" aria-label="${t('remove')}">×</button></div>`;
    });
    $('.js-numune-list').innerHTML = slots.join('');
    $('.js-numune-count').textContent = String(state.samples.length);
    $('.js-numune-n').textContent = String(state.samples.length);
    $<HTMLAnchorElement>('.js-numune-mail').href = mail(t('sampleSubject'), [
      t('sampleIntro'), '', ...state.samples.map((id) => `• ${colourName(colour(id))}`),
    ]);
  }

  $('.js-add-sofra').addEventListener('click', () => {
    if (state.table.length >= TABLE_MAX) return toast(t('tableFull'));
    state.table.push({ form: state.form, colour: state.colour });
    save(); render(); bump('.js-sofra-count');
    toast(t('addedTable'));
  });
  $('.js-add-numune').addEventListener('click', () => {
    if (state.samples.includes(state.colour)) return toast(t('sampleDup'));
    if (state.samples.length >= SAMPLE_MAX) return toast(t('sampleFull'));
    state.samples.push(state.colour);
    save(); render(); bump('.js-numune-count');
    toast(t('addedSample'));
  });
  root.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (el.dataset.remove) { state.table.splice(Number(el.dataset.remove), 1); save(); render(); }
    if (el.dataset.unsample) { state.samples.splice(Number(el.dataset.unsample), 1); save(); render(); }
  });
  $('.js-sofra-clear').addEventListener('click', () => { state.table = []; save(); render(); });
  $('.js-numune-clear').addEventListener('click', () => { state.samples = []; save(); render(); });

  /* ---- tabs ---- */
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.studio__tabs button')];
  const ink = root.querySelector<HTMLElement>('.studio__tabs-ink');
  const moveInk = (tab: HTMLElement) => {
    if (!ink) return;
    ink.style.width = `${tab.offsetWidth}px`;
    ink.style.transform = `translateX(${tab.offsetLeft}px)`;
  };
  requestAnimationFrame(() => moveInk(tabs.find((x) => x.classList.contains('is-active')) ?? tabs[0]));
  window.addEventListener('resize', () => moveInk(tabs.find((x) => x.classList.contains('is-active')) ?? tabs[0]));
  const views = [...root.querySelectorAll<HTMLElement>('.studio__view')];
  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      tabs.forEach((x) => { x.classList.toggle('is-active', x === tab); x.setAttribute('aria-selected', String(x === tab)); });
      moveInk(tab);
      views.forEach((v) => v.classList.toggle('is-active', v.dataset.view === tab.dataset.tab));
      const view = views.find((v) => v.dataset.view === tab.dataset.tab)!;
      gsap.fromTo(view.children, { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.7, ease: 'expo.out' });
      window.dispatchEvent(new Event('resize'));
    }),
  );

  window.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || (e.target as HTMLElement).closest('input, textarea')) return;
    if (!root.querySelector('.studio__view[data-view="tabak"].is-active')) return;
    const ids = COLOURS.filter((c) => !c.special).map((c) => c.id);
    const i = Math.max(0, ids.indexOf(state.colour));
    setColour(ids[(i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length]);
  });

  render();
  return {
    initial: () => ({ hex: colour(state.colour).hex, form: state.form }),
    /** Pick a colour from outside the studio (the plate sheet's "try in the studio"). */
    select: (id: string) => { if (COLOURS.some((c) => c.id === id)) setColour(id); },
  };
}
