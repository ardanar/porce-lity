import './style.css';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { initGallery } from './gallery';
import { initMix } from './mix';
import { applyLang, lang, pct, resolveSwitchScroll, t, takeSwitchScroll } from './i18n';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

// language first: text splitting and pin measurements depend on the final copy
history.scrollRestoration = 'manual';
applyLang();
const switchScroll = takeSwitchScroll();
if (switchScroll !== null) document.body.classList.add('is-switched', 'is-switching');

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Smooth scroll ---------- */
let lenis: Lenis | null = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
  lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const scrollTo = (target: string) => {
  const el = document.querySelector(target);
  if (!el) return;
  if (lenis) lenis.scrollTo(el as HTMLElement, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else el.scrollIntoView();
};

/* ---------- Nav / menu ---------- */
const burger = $<HTMLButtonElement>('.nav__burger');
const mpanel = $('.mpanel');
const setMenu = (open: boolean) => {
  if (open === document.body.classList.contains('menu-open')) return;
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  mpanel.setAttribute('aria-hidden', String(!open));
  if (lenis) open ? lenis.stop() : lenis.start();
  if (open && !reduce) {
    gsap.fromTo('.mpanel__links a', { x: 40, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.035, duration: 0.9, ease: 'expo.out', delay: 0.2 });
    gsap.fromTo('.mpanel__plates, .mpanel__foot', { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 1, ease: 'expo.out', delay: 0.35 });
  }
};
burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
$('.mpanel__backdrop').addEventListener('click', () => setMenu(false));
window.addEventListener('keydown', (e) => e.key === 'Escape' && !psheet.classList.contains('is-open') && setMenu(false));

// the top bar turns into a solid cream panel once the page leaves the hero
const nav = $('.nav');
const pin = () => nav.classList.toggle('is-pinned', window.scrollY > 40);
pin();
window.addEventListener('scroll', pin, { passive: true });

/* ---------- Plate sheet: side panel with one colour's details ---------- */
const psheet = $('.psheet');
const psImg = $<HTMLImageElement>('.js-ps-img', psheet);
const psOthers = $('.js-ps-others', psheet);
let psOpener: HTMLElement | null = null;
// the collection panels are the source of truth (already in the page language)
const plates = $$('.kol__panel').map((p) => ({
  id: p.dataset.plate!,
  name: $('h3', p).textContent!,
  num: $('.kol__num', p).textContent!,
  line: $('.kol__line', p).textContent!,
  ton: $('dd', p).textContent!,
  img: $<HTMLImageElement>('.kol__plate', p).getAttribute('src')!,
  alt: $<HTMLImageElement>('.kol__plate', p).alt,
  bg: p.dataset.bg!,
  accent: p.dataset.accent!,
}));
psOthers.innerHTML = plates.map((p) => `<button data-plate="${p.id}" style="--c:${p.accent}"><img src="${p.img}" alt="" /><span>${p.name}</span></button>`).join('');

const fillSheet = (id: string) => {
  const p = plates.find((x) => x.id === id);
  if (!p) return;
  psheet.style.setProperty('--ps-bg', p.bg);
  psImg.src = p.img;
  psImg.alt = p.alt;
  $('.js-ps-num', psheet).textContent = p.num;
  $('.js-ps-name', psheet).textContent = p.name;
  $('.js-ps-line', psheet).textContent = p.line;
  $('.js-ps-ton', psheet).textContent = p.ton;
  $<HTMLAnchorElement>('.js-ps-mail', psheet).href =
    `mailto:info@porce-lity.com?subject=${encodeURIComponent(t('sampleSubject'))}&body=${encodeURIComponent(`${t('sampleIntro')}\n\n• ${p.name}`)}`;
  $<HTMLAnchorElement>('.js-ps-studio', psheet).href = `/studio.html?renk=${id}${lang === 'en' ? '&lang=en' : ''}`;
  $$('button', psOthers).forEach((b) => b.hidden = b.dataset.plate === id);
  $('.psheet__sheet', psheet).scrollTop = 0;
  if (!reduce) {
    gsap.fromTo(psImg, { rotate: -50, scale: 0.8, opacity: 0 }, { rotate: 0, scale: 1, opacity: 1, duration: 1.3, ease: 'expo.out' });
    gsap.fromTo($$('.psheet__sheet > :not(.psheet__bar, .psheet__media)', psheet), { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.9, ease: 'expo.out', delay: 0.1 });
  }
};
const openSheet = (id: string, opener: HTMLElement) => {
  setMenu(false);
  fillSheet(id);
  psOpener = opener;
  psheet.classList.add('is-open');
  psheet.setAttribute('aria-hidden', 'false');
  lenis?.stop();
  $<HTMLButtonElement>('.js-ps-close', psheet).focus({ preventScroll: true });
};
const closeSheet = () => {
  if (!psheet.classList.contains('is-open')) return;
  psheet.classList.remove('is-open');
  psheet.setAttribute('aria-hidden', 'true');
  lenis?.start();
  psOpener?.focus({ preventScroll: true });
};
$('.js-ps-close', psheet).addEventListener('click', closeSheet);
$('.psheet__backdrop', psheet).addEventListener('click', closeSheet);
window.addEventListener('keydown', (e) => e.key === 'Escape' && closeSheet());
psOthers.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-plate]');
  if (b) fillSheet(b.dataset.plate!);
});
$$<HTMLButtonElement>('.mpanel__plates button').forEach((b) => b.addEventListener('click', () => openSheet(b.dataset.plate!, burger)));
$$('.kol__panel').forEach((p) =>
  $$('.js-inspect, .kol__plate', p).forEach((el) => el.addEventListener('click', () => openSheet(p.dataset.plate!, $('.js-inspect', p)))),
);

$$<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const href = a.getAttribute('href')!;
    e.preventDefault();
    setMenu(false);
    scrollTo(href === '#top' ? 'body' : href);
  }),
);

/* ---------- Cursor ---------- */
if (finePointer) {
  const cursor = $('.cursor');
  const dot = $('.cursor__dot');
  const ring = $('.cursor__ring');
  const label = $('.cursor__label');
  const dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
  });
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const labelled = t.closest<HTMLElement>('[data-cursor]');
    const hover = t.closest('a, button');
    cursor.classList.toggle('is-label', !!labelled);
    cursor.classList.toggle('is-hover', !labelled && !!hover);
    if (labelled) {
      label.textContent = labelled.dataset.cursor ?? '';
      // brand words are English: keep uppercase "I" undotted on the Turkish page
      label.setAttribute('lang', labelled.dataset.cursorLang ?? document.documentElement.lang);
    }
  });

  // magnetic elements
  $$('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.35);
      my((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

/* ---------- Scroll progress ---------- */
gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

function boot() {
/* ---------- Text splits ---------- */
const lineSplits = $$('.js-split-lines').map((el) => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' }));
const charSplits = $$('.js-split-chars').map((el) => SplitText.create(el, { type: 'chars', charsClass: 'char' }));
const wordSplit = SplitText.create('.js-words', { type: 'words', wordsClass: 'word' });

/* ---------- Loader + hero intro ---------- */
function intro() {
  const heroTitle = lineSplits[0];
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  if (reduce || switchScroll !== null) {
    $('.loader').remove();
    document.body.classList.remove('is-loading');
    lenis?.start();
    return;
  }
  const counter = { v: 0 };
  tl.to(counter, {
    v: 100, duration: 2, ease: 'power2.inOut',
    onUpdate: () => {
      $('.js-count').textContent = String(Math.round(counter.v));
      $('.loader__fill').style.clipPath = `inset(${100 - counter.v}% 0 0 0)`;
    },
  })
    .to('.loader__mark', { scale: 1.12, yPercent: -6, duration: 0.6, ease: 'back.out(3)' })
    .to('.loader__inner', { yPercent: -30, opacity: 0, duration: 0.8, ease: 'power3.in' })
    .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.2, ease: 'expo.inOut' }, '-=0.2')
    .add(() => {
      document.body.classList.remove('is-loading');
      $('.loader').remove();
      lenis?.start();
    })
    .to('.hero__frame', { clipPath: 'inset(0% 0 0 0 round 999px 999px 0 0)', duration: 1.8 }, '-=0.7')
    .to('.hero__frame img', { scale: 1.05, duration: 2.4 }, '<')
    .from(heroTitle.lines, { yPercent: 110, duration: 1.4, stagger: 0.09 }, '<0.2')
    .from('.hero__eyebrow span', { y: 20, opacity: 0, stagger: 0.1, duration: 1 }, '<0.2')
    .from('.hero__pill, .hero__meta > *', { y: 30, opacity: 0, stagger: 0.12, duration: 1.2 }, '<0.3')
    .from('.nav > *', { y: -30, opacity: 0, stagger: 0.06, duration: 1 }, '<')
    .from('.hero__scroll', { opacity: 0, duration: 1 }, '<0.4')
    .from('.hero__float', { scale: 0, rotation: -120, opacity: 0, stagger: 0.15, duration: 1.8, ease: 'expo.out' }, '<-0.6')
    .from('.hero__mark', { opacity: 0, scale: 0.8, duration: 2.4, ease: 'expo.out' }, '<');
}
intro();

/* ---------- Scroll animations ---------- */
const mm = gsap.matchMedia();

mm.add({ desktop: '(min-width: 861px)', mobile: '(max-width: 860px)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
  const { desktop, reduce: r } = ctx.conditions as { desktop: boolean; mobile: boolean; reduce: boolean };
  if (r) return;

  // hero parallax
  gsap.set('.hero__mark', { yPercent: -50 });
  gsap.to('.hero__mark', { rotation: 6, y: -24, duration: 6, ease: 'sine.inOut', repeat: -1, yoyo: true });
  const floatSpeeds = [-60, -140, -220];
  $$('.hero__float').forEach((f, i) =>
    gsap.to(f, { yPercent: floatSpeeds[i], ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }),
  );
  gsap.to('.hero__frame img', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__text', { y: -120, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // marquee driven by scroll velocity
  const marquee = gsap.to('.marquee__track', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => {
      const v = self.getVelocity() / 300;
      gsap.to(marquee, { timeScale: gsap.utils.clamp(-6, 6, 1 + v * (self.direction)), duration: 0.3, overwrite: true });
      gsap.to(marquee, { timeScale: 1, duration: 1.4, delay: 0.3, ease: 'power2.out' });
    },
  });

  // manifesto
  gsap.from('.manifesto__q', { yPercent: 30, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.manifesto__q', start: 'top 85%' } });
  gsap.to(wordSplit.words, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.manifesto__body', start: 'top 80%', end: 'bottom 45%', scrub: true },
  });
  const mpSpeeds = [-260, -140, -380];
  $$('.mp').forEach((img, i) =>
    gsap.fromTo(img, { y: 120, rotate: -25 + i * 18 }, {
      y: mpSpeeds[i], rotate: 25 - i * 10, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: 1 },
    }),
  );

  // kesit (cross-section) pinned storytelling
  const glaze = $<SVGPathElement>('.ks-glaze');
  const clear = $<SVGPathElement>('.ks-clear');
  const outline = $<SVGPathElement>('.ks-outline');
  const outlineLen = outline.getTotalLength();
  const glazeLen = glaze.getTotalLength();
  gsap.set(outline, { strokeDasharray: outlineLen, strokeDashoffset: outlineLen });
  gsap.set(glaze, { strokeDasharray: glazeLen, strokeDashoffset: glazeLen });
  gsap.set(clear, { strokeDasharray: glazeLen, strokeDashoffset: glazeLen });
  gsap.set('.ks-fill', { attr: { y: 145 } });
  gsap.set('.ks-white', { opacity: 0 });
  const steps = $$('.kesit__steps span');
  const labels = $$('.ks-label');
  const setStep = (i: number) => {
    steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
    labels.forEach((l, j) => l.classList.toggle('is-on', i === 0 ? false : j === i - 1));
  };
  const kt = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: '.kesit', start: 'top top', end: '+=2400', scrub: 1, pin: '.kesit__pin',
      onUpdate: (self) => setStep(self.progress < 0.3 ? 0 : self.progress < 0.62 ? 1 : 2),
    },
  });
  kt.to(outline, { strokeDashoffset: 0, duration: 1 })
    .to('.ks-white', { opacity: 1, duration: 0.5 }, '-=0.4')
    .to(glaze, { strokeDashoffset: 0, duration: 1 })
    .to('.kesit__svg', { scale: 1.06, duration: 1 }, '<')
    .to({}, { duration: 0.4 })
    .to(glaze, { opacity: 0, duration: 0.5 })
    .to('.ks-fill', { attr: { y: 50 }, duration: 1.4, ease: 'power3.inOut' }, '<')
    .to(clear, { strokeDashoffset: 0, duration: 0.9 }, '-=0.6')
    .to('.kesit__svg', { scale: 1, duration: 1 }, '<')
    .to({}, { duration: 0.4 });

  // koleksiyon
  const section = $('.koleksiyon');
  const track = $('.kol__track');
  const panels = $$('.kol__panel');
  const dots = $$('.kol__dots i');
  const applyTheme = (p: HTMLElement, i: number) => {
    gsap.to(section, { '--bg': p.dataset.bg, '--fg': p.dataset.fg, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
    dots.forEach((d, j) => d.classList.toggle('is-active', j === i));
    gsap.to('.progress span', { color: p.dataset.accent, duration: 0.6 });
  };
  applyTheme(panels[0], 0);

  if (desktop) {
    const distance = () => track.scrollWidth - window.innerWidth;
    const horizontal = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: () => '+=' + distance(), scrub: 1, pin: '.kol__pin', invalidateOnRefresh: true },
    });
    gsap.to('.kol__intro', { opacity: 0, x: -80, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: '+=500', scrub: true } });

    panels.forEach((p, i) => {
      ScrollTrigger.create({
        trigger: p, containerAnimation: horizontal, start: 'left 55%', end: 'right 55%',
        onToggle: (self) => self.isActive && applyTheme(p, i),
      });
      const plate = $('.kol__plate', p);
      gsap.fromTo(plate, { rotate: -40, xPercent: 30, scale: 0.8 }, {
        rotate: 30, xPercent: -20, scale: 1, ease: 'none',
        scrollTrigger: { trigger: p, containerAnimation: horizontal, start: 'left right', end: 'right left', scrub: true },
      });
      const deco = $$('.kol__swatch, .kol__band', p);
      if (deco.length) gsap.fromTo(deco, { xPercent: -30 }, {
        xPercent: 20, ease: 'none',
        scrollTrigger: { trigger: p, containerAnimation: horizontal, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.from($$('.kol__info > *', p), {
        y: 60, opacity: 0, stagger: 0.08, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: p, containerAnimation: horizontal, start: 'left 60%', toggleActions: 'play none none reverse' },
      });
    });
  } else {
    panels.forEach((p, i) => {
      ScrollTrigger.create({ trigger: p, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && applyTheme(p, i) });
      gsap.fromTo($('.kol__plate', p), { rotate: -30, scale: 0.85 }, {
        rotate: 20, scale: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.from($$('.kol__info > *', p), { y: 40, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 60%' } });
    });
  }

  // kapaklar fan
  const cards = $$('.kap__card');
  const mid = (cards.length - 1) / 2;
  const spread = desktop ? 0.62 : 0.34;
  gsap.set(cards, { xPercent: -50, yPercent: -42, transformOrigin: '50% 130%' });
  gsap.set(cards, { rotation: (i) => (i - mid) * 2.5, y: (i) => i * -3 });
  gsap.timeline({ scrollTrigger: { trigger: '.kapaklar', start: 'top top', end: '+=1600', scrub: 1, pin: '.kap__pin' } })
    .from(cards, { y: () => window.innerHeight, rotation: 0, stagger: 0.08, duration: 1, ease: 'power3.out' })
    .to(cards, {
      rotation: (i) => (i - mid) * (desktop ? 11 : 9),
      x: (i) => (i - mid) * cards[0].offsetWidth * spread,
      y: (i) => Math.abs(i - mid) * Math.abs(i - mid) * 10,
      duration: 1.4, ease: 'power2.inOut',
    })
    .to({}, { duration: 0.4 });

  // mix
  gsap.from('.mix__text > *:not(h2):not(.mix__done)', { y: 40, opacity: 0, stagger: 0.08, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.mix', start: 'top 65%' } });
  gsap.from('.mix__stage', { scale: 0.85, rotation: -12, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.mix', start: 'top 65%' } });

  // saglik
  gsap.from('.saglik__lead', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.saglik', start: 'top 70%' } });
  gsap.from('.saglik__facts li', { y: 80, opacity: 0, stagger: 0.12, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.saglik__facts', start: 'top 85%' } });
  const hundred = { v: 0 };
  const pctEl100 = $('.js-pct100');
  gsap.to(hundred, {
    v: 100, duration: 2, ease: 'power2.out',
    scrollTrigger: { trigger: '.saglik__facts', start: 'top 85%' },
    onUpdate: () => (pctEl100.textContent = pct(hundred.v)),
  });
  gsap.fromTo('.saglik__mark', { yPercent: 20, rotation: -8 }, { yPercent: -20, rotation: 6, ease: 'none', scrollTrigger: { trigger: '.saglik', start: 'top bottom', end: 'bottom top', scrub: true } });


  // malzeme
  $$('.mz__img').forEach((img) =>
    gsap.fromTo(img, { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }),
  );
  gsap.from('.mz', {
    clipPath: 'inset(100% 0 0 0)', duration: 1.6, stagger: 0.15, ease: 'expo.inOut',
    scrollTrigger: { trigger: '.malzeme', start: 'top 70%' },
  });
  gsap.fromTo('.mz--3 img', { rotate: -20, y: 80 }, { rotate: 10, y: -40, ease: 'none', scrollTrigger: { trigger: '.malzeme', start: 'top bottom', end: 'bottom top', scrub: true } });

  // split-line headings (all except hero)
  lineSplits.slice(1).forEach((s) =>
    gsap.from(s.lines, { yPercent: 110, stagger: 0.1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: s.elements[0], start: 'top 85%' } }),
  );
  gsap.from('.malzeme__text p, .hikaye__text p', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.malzeme__text, .hikaye__text', start: 'top 75%' } });

  // hikaye
  const ht = gsap.timeline({ scrollTrigger: { trigger: '.hikaye', start: 'top 65%' } });
  ht.to('.hikaye__circle', { scale: 1, duration: 1.4, ease: 'expo.out' })
    .to('.hikaye__art img', { clipPath: 'inset(0 0 0% 0)', duration: 1.6, ease: 'expo.inOut' }, '-=1.1');
  gsap.to('.hikaye__art', { rotate: -4, y: -60, ease: 'none', scrollTrigger: { trigger: '.hikaye', start: 'top bottom', end: 'bottom top', scrub: true } });

  // iletisim
  charSplits.forEach((s, i) =>
    gsap.from(s.chars, { yPercent: 110, rotate: 8, stagger: 0.035, duration: 1.2, ease: 'expo.out', delay: i * 0.15, scrollTrigger: { trigger: '.iletisim__big', start: 'top 80%' } }),
  );
  gsap.from('.iletisim__row > *', { y: 40, opacity: 0, stagger: 0.12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.iletisim__row', start: 'top 90%' } });

  // footer
  gsap.from('.footer__lockup', { yPercent: 30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
});
}

function restoreSwitchScroll() {
  if (switchScroll === null) return;
  ScrollTrigger.refresh();
  const y = resolveSwitchScroll(switchScroll);
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
  ScrollTrigger.update();
  requestAnimationFrame(() => document.body.classList.remove('is-switching'));
}

// splits and pin distances depend on final font metrics, so wait for load + fonts
const ready = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true }));
Promise.all([ready, document.fonts.ready]).then(() => {
  boot();
  restoreSwitchScroll();
});

/* ---------- Lightbox ---------- */
const lightbox = $('.lightbox');
const openLightbox = (src: string, name: string) => {
  $<HTMLImageElement>('img', lightbox).src = src;
  $('figcaption', lightbox).textContent = name;
  lightbox.classList.add('is-open');
  lightbox.setAttribute('aria-hidden', 'false');
  lenis?.stop();
  $<HTMLButtonElement>('.lightbox__close').focus();
};
const closeLightbox = () => {
  lightbox.classList.remove('is-open');
  lightbox.setAttribute('aria-hidden', 'true');
  lenis?.start();
};
lightbox.addEventListener('click', closeLightbox);
window.addEventListener('keydown', (e) => e.key === 'Escape' && closeLightbox());
$$<HTMLButtonElement>('.kap__card').forEach((c) => c.addEventListener('click', () => openLightbox(c.dataset.full!, c.dataset.name!)));

/* ---------- Mix it ---------- */
const mixSection = $('.mix');
const mixSwatches = $$<HTMLButtonElement>('.mix__swatches button');
const pctEl = $('.js-mix-pct');
pctEl.textContent = pct(0);
const mixer = initMix($<HTMLCanvasElement>('.js-mix'), {
  color: $<HTMLButtonElement>('.mix__swatches .is-active').dataset.color!,
  reduce,
  onProgress: (p) => (pctEl.textContent = pct(p * 100)),
  onDone: () => {
    mixSection.classList.add('is-done');
    gsap.fromTo(pctEl, { scale: 1.3 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
  },
});
const resetMix = (hex?: string) => {
  mixSection.classList.remove('is-done');
  mixer.reset(hex);
};
mixSwatches.forEach((b) =>
  b.addEventListener('click', () => {
    mixSwatches.forEach((x) => {
      x.classList.toggle('is-active', x === b);
      x.setAttribute('aria-checked', String(x === b));
    });
    resetMix(b.dataset.color);
  }),
);
$('.js-mix-auto').addEventListener('click', () => mixer.autoStir());
$('.js-mix-reset').addEventListener('click', () => resetMix());

/* ---------- Gallery ---------- */
const gallery = initGallery($('.galeri'), openLightbox, reduce);
lenis?.on('scroll', (l: Lenis) => gallery.nudge(l.velocity));

/* ---------- Hero mouse parallax ---------- */
if (finePointer && !reduce) {
  const floats = $$('.hero__float').map((f) => ({
    d: Number(f.dataset.depth),
    x: gsap.quickTo(f, 'x', { duration: 1.2, ease: 'power3' }),
    y: gsap.quickTo(f, 'y', { duration: 1.2, ease: 'power3' }),
  }));
  $('.hero').addEventListener('pointermove', (e) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    floats.forEach((f) => { f.x(nx * 60 * f.d); f.y(ny * 60 * f.d); });
  });
}

