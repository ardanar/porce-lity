import gsap from 'gsap';

/*
 * "Mix it" — pigment powder on a disc of white porcelain clay. Stirring drags the grains around and
 * every moving grain stamps a faint trail onto a tint layer, so the clay marbles (like ebru) until it
 * is one solid colour; then the disc turns into a glazed plate. All geometry is in disc units
 * (radius 1, origin at the centre); one world transform maps it onto the canvas.
 */

type Grain = { x: number; y: number; vx: number; vy: number; s: number };
type RGB = { r: number; g: number; b: number };

const COUNT = 1500;
const REACH = 0.36;
const EFFORT = 26; // stirring distance (disc units) for a full mix
const CLAY: RGB = { r: 241, g: 234, b: 223 };

const rgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};
const css = (c: RGB, k = 1, a = 1) =>
  `rgba(${Math.min(255, c.r * k) | 0},${Math.min(255, c.g * k) | 0},${Math.min(255, c.b * k) | 0},${a})`;
const lerp = (a: RGB, b: RGB, t: number): RGB => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

export function initMix(
  canvas: HTMLCanvasElement,
  opts: { color: string; reduce: boolean; onProgress: (p: number) => void; onDone: () => void },
) {
  const host = canvas.parentElement!;
  const ctx = canvas.getContext('2d')!;
  const tint = document.createElement('canvas');
  const tctx = tint.getContext('2d')!;

  let color = rgb(opts.color);
  let grains: Grain[] = [];
  let size = 0, dpr = 1, R = 0, cx = 0, cy = 0;
  let mix = 0;
  let effort = 0;
  let done = false;
  let frame = 0;
  const fin = { p: 0 };
  const ptr = { x: 9, y: 9, vx: 0, vy: 0 };
  let auto: gsap.core.Tween | null = null;

  function spawn() {
    const hx = (Math.random() - 0.5) * 0.3, hy = (Math.random() - 0.5) * 0.3;
    grains = Array.from({ length: COUNT }, () => {
      const r = Math.abs(gauss()) * 0.28;
      const a = Math.random() * Math.PI * 2;
      return { x: hx + Math.cos(a) * r, y: hy + Math.sin(a) * r * 0.9, vx: 0, vy: 0, s: 0.7 + Math.random() * 0.45 };
    });
  }

  const resize = () => {
    size = host.clientWidth;
    dpr = Math.min(window.devicePixelRatio, 2);
    canvas.width = canvas.height = size * dpr;
    canvas.style.height = `${size}px`;
    R = size * 0.38;
    cx = size / 2;
    cy = size * 0.47;
    // keep any marbling already done when the layout changes
    const old = tint.width ? tint : null;
    const copy = old ? Object.assign(document.createElement('canvas'), { width: old.width, height: old.height }) : null;
    if (old && copy) copy.getContext('2d')!.drawImage(old, 0, 0);
    tint.width = tint.height = Math.ceil(2 * R * dpr);
    if (copy) tctx.drawImage(copy, 0, 0, tint.width, tint.height);
  };

  const toDisc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - cx) / R, y: (e.clientY - r.top - cy) / R };
  };
  let last: { x: number; y: number } | null = null;
  const move = (p: { x: number; y: number }) => {
    if (last) { ptr.vx = p.x - last.x; ptr.vy = p.y - last.y; }
    ptr.x = p.x; ptr.y = p.y;
    last = p;
  };
  canvas.addEventListener('pointermove', (e) => { if (!auto) move(toDisc(e)); });
  canvas.addEventListener('pointerleave', () => { last = null; });

  function step() {
    const speed = Math.hypot(ptr.vx, ptr.vy);
    if (!done && Math.hypot(ptr.x, ptr.y) < 1.05) effort += Math.min(speed, 0.12);
    const s = tint.width / 2;
    tctx.setTransform(s, 0, 0, s, s, s);
    for (const g of grains) {
      if (speed > 0.0005) {
        const dx = g.x - ptr.x, dy = g.y - ptr.y;
        const d = Math.hypot(dx, dy);
        if (d < REACH) {
          const f = (1 - d / REACH) ** 2;
          // drag along the stroke, plus a little vortex around the cursor
          const spin = Math.sign(ptr.vx * dy - ptr.vy * dx) * speed * 0.35 * f;
          // random scatter keeps grains from clumping into the swirl arms
          // a slight pull toward the cursor lets strokes fold grains back in from the rim
          g.vx += ptr.vx * f * 0.5 + (-dy / (d || 1)) * spin - dx * 0.012 * f + (Math.random() - 0.5) * 0.012 * f;
          g.vy += ptr.vy * f * 0.5 + (dx / (d || 1)) * spin - dy * 0.012 * f + (Math.random() - 0.5) * 0.012 * f;
        }
      }
      g.vx *= 0.9; g.vy *= 0.9;
      g.x += g.vx; g.y += g.vy;
      const r = Math.hypot(g.x, g.y);
      if (r > 0.96) {
        const nx = g.x / r, ny = g.y / r;
        g.x = nx * 0.96; g.y = ny * 0.96;
        const vn = g.vx * nx + g.vy * ny;
        g.vx -= 1.6 * vn * nx; g.vy -= 1.6 * vn * ny;
      }
      if (!done && Math.abs(g.vx) + Math.abs(g.vy) > 0.0012) {
        tctx.fillStyle = css(color, g.s, 0.045);
        tctx.beginPath(); tctx.arc(g.x, g.y, 0.011, 0, Math.PI * 2); tctx.fill();
      }
    }
    ptr.vx *= 0.75; ptr.vy *= 0.75;
  }

  /** Colour slowly bleeds into the clay around it, like ink spreading on ebru water. */
  function bleed() {
    tctx.save();
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.filter = 'blur(1px)';
    tctx.globalCompositeOperation = 'copy';
    tctx.drawImage(tint, 0, 0);
    tctx.restore();
  }

  /** Progress follows how much the clay has been stirred, not pixel coverage (grains pile up at the rim). */
  function measure() {
    mix = Math.min(1, effort / EFFORT);
    opts.onProgress(mix);
    if (mix >= 1 && !done) finish();
  }

  function finish() {
    done = true;
    auto?.kill(); auto = null;
    gsap.to(fin, { p: 1, duration: opts.reduce ? 0.01 : 1.8, ease: 'power3.inOut' });
    opts.onDone();
  }

  function plateDetails(a: number) {
    ctx.save();
    ctx.globalAlpha = a;
    const base = ctx.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1.25);
    base.addColorStop(0, css(color, 1.16)); base.addColorStop(0.55, css(color)); base.addColorStop(1, css(color, 0.84));
    ctx.fillStyle = base;
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 0.022; ctx.strokeStyle = 'rgba(0,0,0,.14)';
    ctx.beginPath(); ctx.arc(0.006, 0.01, 0.74, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 0.012; ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.arc(-0.008, -0.012, 0.765, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 0.014; ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.arc(0, 0, 0.965, Math.PI * 1.05, Math.PI * 1.62); ctx.stroke();
    const gloss = ctx.createRadialGradient(-0.38, -0.42, 0, -0.38, -0.42, 0.42);
    gloss.addColorStop(0, 'rgba(255,255,255,.32)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const lift = fin.p * 0.06;
    ctx.setTransform(dpr * R, 0, 0, dpr * R, dpr * cx, dpr * (cy - lift * R));

    // shadow
    ctx.save();
    ctx.translate(0, 0.14 + lift); ctx.scale(1, 0.9);
    const sh = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 1.15 + lift);
    sh.addColorStop(0, `rgba(43,7,16,${0.22 - lift})`); sh.addColorStop(1, 'rgba(43,7,16,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, 1.15 + lift, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // disc side, tinted as far as the mix has gone
    const body = lerp(CLAY, color, Math.max(mix * 0.85, fin.p));
    const depth = 0.07;
    const side = ctx.createLinearGradient(-1, 0, 1, 0);
    side.addColorStop(0, css(body, 0.72)); side.addColorStop(0.45, css(body, 0.95)); side.addColorStop(1, css(body, 0.66));
    ctx.fillStyle = side;
    ctx.beginPath(); ctx.arc(0, depth, 1, 0, Math.PI); ctx.lineTo(-1, 0); ctx.arc(0, 0, 1, Math.PI, 0, true); ctx.closePath(); ctx.fill();

    // clay face + marbling
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.clip();
    const clay = ctx.createRadialGradient(-0.3, -0.35, 0.1, 0, 0, 1.2);
    clay.addColorStop(0, '#f7f2ea'); clay.addColorStop(1, '#e2d6c4');
    ctx.fillStyle = clay; ctx.fillRect(-1, -1, 2, 2);
    // the pigment dissolves evenly into the body underneath the marbling
    ctx.fillStyle = css(color, 1, Math.pow(mix, 1.6) * 0.92);
    ctx.fillRect(-1, -1, 2, 2);
    ctx.drawImage(tint, -1, -1, 2, 2);
    ctx.restore();

    if (fin.p > 0) plateDetails(fin.p);

    // grains
    const ga = 1 - fin.p;
    if (ga > 0.01) {
      const g = 0.011;
      for (let band = 0; band < 3; band++) {
        ctx.fillStyle = css(color, 0.62 + band * 0.22, 0.9 * ga);
        for (let i = band; i < grains.length; i += 3) {
          const p = grains[i];
          ctx.fillRect(p.x - g / 2, p.y - g / 2, g, g);
        }
      }
    }

    // progress ring
    if (!done || fin.p < 1) {
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.008;
      ctx.strokeStyle = `rgba(110,30,46,${0.12 * (1 - fin.p)})`;
      ctx.beginPath(); ctx.arc(0, 0, 1.1, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(110,30,46,${0.85 * (1 - fin.p)})`;
      ctx.beginPath(); ctx.arc(0, 0, 1.1, -Math.PI / 2, -Math.PI / 2 + mix * Math.PI * 2); ctx.stroke();
    }
  }

  new ResizeObserver(resize).observe(host);
  resize();
  spawn();

  let visible = false;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(host);
  gsap.ticker.add(() => {
    if (!visible) return;
    step();
    if (!done && ++frame % 12 === 0) measure();
    if (!done && frame % 45 === 0) bleed();
    render();
  });

  const api = {
    /** Stir along a widening-then-closing spiral, like the logo's swirl. */
    autoStir() {
      if (done || auto) return;
      last = null;
      const s = { t: 0 };
      auto = gsap.to(s, {
        t: 1, duration: opts.reduce ? 1.5 : 6, ease: 'none',
        onUpdate: () => {
          const a = s.t * Math.PI * 14;
          const r = 0.1 + Math.abs(Math.sin(s.t * Math.PI * 3)) * 0.72;
          move({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        },
        onComplete: () => { auto = null; if (!done) api.autoStir(); },
      });
    },
    reset(hex?: string) {
      auto?.kill(); auto = null;
      if (hex) color = rgb(hex);
      gsap.to(fin, { p: 0, duration: 0.6, ease: 'power2.out' });
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.clearRect(0, 0, tint.width, tint.height);
      mix = 0; effort = 0; done = false;
      opts.onProgress(0);
      spawn();
    },
  };
  return api;
}
