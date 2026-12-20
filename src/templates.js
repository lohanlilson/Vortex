import { Textbox } from 'fabric';

// Modelos originais do Vortex, organizados por temática.
// Cada modelo nasce da combinação de um layout + paleta + fontes + textos do tema.

// ---------- Imagem de exemplo (substituível pelo botão "Substituir") ----------
const phCache = new Map();
function placeholder(w, h, c1 = '#d9d4ca', c2 = '#bfb7a8') {
  const key = `${Math.round((w / h) * 100)}-${c1}-${c2}`;
  if (phCache.has(key)) return phCache.get(key);
  const s = 700 / Math.max(w, h);
  const cw = Math.max(40, Math.round(w * s)), ch = Math.max(40, Math.round(h * s));
  let url = '';
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    x.fillStyle = g; x.fillRect(0, 0, cw, ch);
    // montanhas e sol estilizados
    const m = Math.min(cw, ch);
    x.fillStyle = 'rgba(255,255,255,0.35)';
    x.beginPath(); x.arc(cw * 0.68, ch * 0.36, m * 0.09, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.12)';
    x.beginPath(); x.moveTo(0, ch); x.lineTo(cw * 0.32, ch * 0.5); x.lineTo(cw * 0.55, ch * 0.78); x.lineTo(cw * 0.75, ch * 0.58); x.lineTo(cw, ch * 0.85); x.lineTo(cw, ch); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.55)';
    x.font = `600 ${Math.round(m * 0.045)}px Poppins, sans-serif`;
    x.textAlign = 'center';
    x.fillText('Toque e use "Substituir"', cw / 2, Math.max(m * 0.08, ch * 0.09));
    url = c.toDataURL('image/jpeg', 0.85);
  }
  const r = { url, cw, ch };
  phCache.set(key, r);
  return r;
}

// ---------- Peças básicas ----------
const CW = { Anton: 0.5, 'Bebas Neue': 0.4, Oswald: 0.5, 'Playfair Display': 0.56, Montserrat: 0.62, Poppins: 0.6, 'Great Vibes': 0.42, Pacifico: 0.6, Lobster: 0.5, 'Dancing Script': 0.46, Raleway: 0.58, Merriweather: 0.62, Lato: 0.54, Inter: 0.56, Roboto: 0.54 };
function charK(text, font, spacing = 0, bold = false) {
  let k = (CW[font] || 0.58) + spacing / 1000;
  const letters = text.replace(/[^\p{L}]/gu, '');
  if (letters && letters === letters.toUpperCase()) k *= 1.16;
  if (bold) k *= 1.08;
  return k;
}
function lines(text, size, width, font, spacing = 0, bold = false) {
  // Simula a quebra de linha palavra por palavra (estimativa conservadora).
  const k = charK(text, font, spacing, bold) * 1.04;
  let n = 0;
  for (const para of text.split('\n')) {
    let lw = 0;
    n++;
    for (const wd of para.split(/\s+/)) {
      const ww = (wd.length + 1) * size * k;
      if (lw > 0 && lw + ww > width) { n++; lw = ww; } else lw += ww;
    }
  }
  return n;
}
// Mede o texto de verdade (com a fonte carregada) e ajusta o tamanho para caber.
function measure(text, w, size, font, o) {
  return new Textbox(text, { width: w, fontSize: size, fontFamily: font, fontWeight: o.fontWeight || 'normal', fontStyle: o.fontStyle || 'normal', charSpacing: o.charSpacing || 0, lineHeight: o.lineHeight || 1.12 });
}
function T(text, x, y, w, size, font, fill, o = {}) {
  o = { ...o };
  const oneLine = o.oneLine;
  delete o.oneLine;
  let tb = measure(text, w, size, font, o);
  if (tb.dynamicMinWidth > w) { size *= (w * 0.98) / tb.dynamicMinWidth; tb = measure(text, w, size, font, o); }
  if (oneLine) {
    const wide = measure(text, w * 10, size, font, o);
    const tw = wide.calcTextWidth();
    if (tw > w * 0.9) { size *= (w * 0.9) / tw; tb = measure(text, w, size, font, o); }
  }
  const obj = { type: 'Textbox', text, left: x, top: y, width: w, fontSize: size, fontFamily: font, fill, textAlign: 'center', lineHeight: 1.12, ...o };
  obj._h = tb.height;
  return obj;
}
const R = (x, y, w, h, fill, o = {}) => ({ type: 'Rect', left: x, top: y, width: w, height: h, fill, strokeWidth: 0, ...o });
const C = (cx, cy, r, fill, o = {}) => ({ type: 'Circle', left: cx - r, top: cy - r, radius: r, fill, strokeWidth: 0, ...o });
function IMG(x, y, w, h, P, o = {}) {
  const ph = placeholder(w, h, P.ph1, P.ph2);
  return { type: 'Image', src: ph.url, left: x, top: y, width: ph.cw, height: ph.ch, scaleX: w / ph.cw, scaleY: h / ph.ch, imgMeta: { placeholder: true, adj: {}, origW: ph.cw, origH: ph.ch }, ...o };
}
// Empilha textos de cima para baixo com espaçamento.
function stack(y, items, gap) {
  const out = [];
  for (const it of items) {
    if (!it) continue;
    if (it.gap !== undefined) { y += it.gap; continue; }
    it.top = y;
    out.push(it);
    y += (it._h ?? it.height ?? 0) + gap;
  }
  return { objs: out, y };
}
const clean = (objs) => objs.filter(Boolean).map((o) => { const c = { ...o }; delete c._h; return c; });

// Escala: stories ganham texto um pouco maior para não ficarem vazios.
const U = (w, h) => (Math.min(w, h) / 1080) * (h / w > 1.5 ? 1.18 : 1);

// ---------- Layouts ----------
// Cada layout recebe (w, h, P=paleta, F=fontes, X=textos) e devolve { bg, objects }.
const LAYOUTS = {
  // Título grande central, subtítulo e botão.
  centro(w, h, P, F, X) {
    const u = U(w, h), m = 90 * u, bw = w - m * 2;
    let tag, title, sub, st, total, f = 1;
    for (let k = 0; k < 8; k++) {
      tag = X.tag ? T(X.tag, m, 0, bw, 40 * u * f, F.body, P.accent, { fontWeight: 'bold', charSpacing: 300 }) : null;
      title = T(X.title, m, 0, bw, 150 * u * f, F.display, P.ink, { fontWeight: F.dw });
      sub = T(X.sub, m, 0, bw, 50 * u * f, F.body, P.ink);
      st = [tag, title, sub];
      total = st.filter(Boolean).reduce((s, o) => s + o._h + 30 * u, 0) + 140 * u;
      if (total < h - 320 * u) break;
      f *= 0.88;
    }
    const { objs, y } = stack((h - total) / 2, st, 30 * u);
    const pw = Math.min(bw, 560 * u);
    return {
      bg: P.bg2 ? { type: 'gradient', colors: [P.bg, P.bg2], angle: 140 } : { type: 'solid', color: P.bg },
      objects: clean([
        C(w * 0.92, h * 0.06, 260 * u, P.accent, { opacity: 0.18 }),
        C(w * 0.06, h * 0.96, 300 * u, P.accent2 || P.accent, { opacity: 0.14 }),
        ...objs,
        R((w - pw) / 2, y + 20 * u, pw, 120 * u, P.accent, { rx: 60 * u, ry: 60 * u }),
        T(X.cta, (w - pw) / 2, y + 20 * u + 34 * u, pw, 46 * u, F.body, P.onAccent, { fontWeight: 'bold', oneLine: true }),
        X.foot && y + 180 * u < h - 120 * u ? T(X.foot, m, h - 110 * u, bw, 34 * u, F.body, P.muted) : null,
      ]),
    };
  },

  // Foto no topo, texto embaixo alinhado à esquerda.
  fotoTopo(w, h, P, F, X) {
    const u = U(w, h), m = 70 * u, bw = w - m * 2;
    const ih = h * 0.52;
    let title, sub, st, f = 1;
    for (let k = 0; k < 6; k++) {
      title = T(X.title, m, 0, bw, 96 * u * f, F.display, P.ink, { textAlign: 'left', fontWeight: F.dw });
      sub = T(X.sub, m, 0, bw, 42 * u * f, F.body, P.muted, { textAlign: 'left' });
      st = stack(ih + 70 * u, [title, sub], 22 * u);
      if (st.y + (X.price ? 110 * u : 0) < h - 140 * u) break;
      f *= 0.85;
    }
    const { objs, y } = st;
    return {
      bg: { type: 'solid', color: P.bg },
      objects: clean([
        IMG(0, 0, w, ih, P),
        X.tag ? R(m, ih - 50 * u, 460 * u, 100 * u, P.accent, { rx: 12 * u, ry: 12 * u }) : null,
        X.tag ? T(X.tag, m, ih - 50 * u + 26 * u, 460 * u, 42 * u, F.body, P.onAccent, { fontWeight: 'bold', oneLine: true }) : null,
        ...objs,
        X.price ? T(X.price, m, y + 10 * u, bw, 84 * u, F.body, P.accent, { textAlign: 'left', fontWeight: 'bold', oneLine: true }) : null,
        R(0, h - 120 * u, w, 120 * u, P.accent2 || P.ink),
        T(X.foot || X.cta, m, h - 120 * u + 40 * u, bw, 36 * u, F.body, P.bg),
      ]),
    };
  },

  // Moldura fina com título elegante.
  moldura(w, h, P, F, X) {
    const u = U(w, h), m = 60 * u, bw = w - m * 4;
    let tag, title, sub, f = 1;
    for (let k = 0; k < 8; k++) {
      tag = X.tag ? T(X.tag, m * 2, 0, bw, 38 * u * f, F.body, P.accent, { charSpacing: 400 }) : null;
      title = T(X.title, m * 2, 0, bw, 130 * u * f, F.display, P.ink, { fontWeight: F.dw });
      sub = T(X.sub, m * 2, 0, bw, 46 * u * f, F.body, P.muted);
      if ([tag, title, sub].filter(Boolean).reduce((s, o) => s + o._h + 34 * u, 0) < h - 380 * u) break;
      f *= 0.88;
    }
    const items = [tag, title, { gap: 10 * u }, sub];
    const total = [tag, title, sub].filter(Boolean).reduce((s, o) => s + o._h + 34 * u, 0) + 40 * u;
    const { objs } = stack((h - total) / 2, items, 34 * u);
    const lineY = title.top + title._h + 12 * u;
    return {
      bg: { type: 'solid', color: P.bg },
      objects: clean([
        R(m, m, w - m * 2, h - m * 2, '', { stroke: P.accent, strokeWidth: 6 * u }),
        R(m + 18 * u, m + 18 * u, w - m * 2 - 36 * u, h - m * 2 - 36 * u, '', { stroke: P.accent, strokeWidth: 2 * u }),
        ...objs,
        R((w - 180 * u) / 2, lineY, 180 * u, 5 * u, P.accent),
        X.foot ? T(X.foot, m * 2, h - m - 110 * u, bw, 32 * u, F.body, P.muted, { charSpacing: 150 }) : null,
      ]),
    };
  },

  // Círculos decorativos e título grande à esquerda.
  bolhas(w, h, P, F, X) {
    const u = U(w, h), m = 80 * u, bw = w - m * 2;
    const tag = X.tag ? T(X.tag, m, 0, bw, 40 * u, F.body, P.onAccent, { textAlign: 'left', fontWeight: 'bold', charSpacing: 200 }) : null;
    const title = T(X.title, m, 0, bw * 0.95, 170 * u, F.display, P.onAccent, { textAlign: 'left', fontWeight: F.dw, lineHeight: 1 });
    const sub = T(X.sub, m, 0, bw * 0.8, 48 * u, F.body, P.onAccent, { textAlign: 'left' });
    const { objs, y } = stack(h * 0.3, [tag, title, sub], 26 * u);
    return {
      bg: { type: 'gradient', colors: [P.accent, P.accent2 || P.bg2 || P.ink], angle: 160 },
      objects: clean([
        C(w * 0.85, h * 0.1, 330 * u, '#ffffff', { opacity: 0.12 }),
        C(w * 0.98, h * 0.42, 140 * u, '#ffffff', { opacity: 0.1 }),
        C(w * 0.1, h * 0.95, 360 * u, '#000000', { opacity: 0.1 }),
        ...objs,
        R(m, y + 30 * u, 520 * u, 110 * u, P.onAccent, { rx: 55 * u, ry: 55 * u }),
        T(X.cta, m, y + 30 * u + 30 * u, 520 * u, 44 * u, F.body, P.accent, { fontWeight: 'bold', oneLine: true }),
      ]),
    };
  },

  // Faixa diagonal atravessando a arte.
  faixa(w, h, P, F, X) {
    const u = U(w, h), m = 80 * u, bw = w - m * 2;
    const title = T(X.title, 0, 0, w * 1.2, 130 * u, F.display, P.onAccent, { fontWeight: F.dw });
    const bandH = title._h + 90 * u;
    return {
      bg: { type: 'solid', color: P.bg },
      objects: clean([
        X.tag ? T(X.tag, m, h * 0.16, bw, 52 * u, F.body, P.ink, { fontWeight: 'bold', charSpacing: 250 }) : null,
        R(w / 2, h * 0.45, w * 1.5, bandH, P.accent, { originX: 'center', originY: 'center', angle: -8 }),
        { ...T(X.title, w / 2, h * 0.45, w * 1.2, 130 * u, F.display, P.onAccent, { fontWeight: F.dw, originX: 'center', originY: 'center', angle: -8 }) },
        ...(() => {
          const sy = Math.max(h * 0.64, h * 0.45 + bandH / 2 + w * 0.11 + 30 * u);
          const sub = T(X.sub, m, sy, bw, 50 * u, F.body, P.ink);
          const cy = sy + sub._h + 40 * u;
          return [sub, R((w - 520 * u) / 2, cy, 520 * u, 110 * u, P.ink, { rx: 18 * u, ry: 18 * u }),
            T(X.cta, (w - 520 * u) / 2, cy + 30 * u, 520 * u, 44 * u, F.body, P.bg, { fontWeight: 'bold', oneLine: true }),
            X.foot && cy + 110 * u < h - 130 * u ? T(X.foot, m, h - 100 * u, bw, 32 * u, F.body, P.muted) : null];
        })(),
      ]),
    };
  },

  // Selo redondo com destaque (ex.: 50%).
  selo(w, h, P, F, X) {
    const u = U(w, h), m = 80 * u, bw = w - m * 2;
    const r = 250 * u;
    let title, sub, blockH, f = 1;
    for (let k = 0; k < 8; k++) {
      title = T(X.title, m, 0, bw, 110 * u * f, F.display, P.ink, { fontWeight: F.dw });
      sub = T(X.sub, m, 0, bw, 46 * u * f, F.body, P.ink);
      blockH = title._h + 30 * u + r * 2 + 40 * u + sub._h;
      if (blockH < h - 260 * u) break;
      f *= 0.88;
    }
    const top = (h - blockH) / 2;
    const { objs, y } = stack(top, [title], 30 * u);
    const cy = y + r;
    return {
      bg: P.bg2 ? { type: 'gradient', colors: [P.bg, P.bg2], angle: 180 } : { type: 'solid', color: P.bg },
      objects: clean([
        ...objs,
        C(w / 2, cy, r + 18 * u, '', { stroke: P.accent, strokeWidth: 6 * u, strokeDashArray: [14 * u, 12 * u] }),
        C(w / 2, cy, r, P.accent),
        T(X.big || X.tag || '★', w / 2 - r * 0.85, cy - (X.bigSmall || !X.big ? 70 : 110) * u, r * 1.7, (X.bigSmall || !X.big ? 100 : 170) * u, F.display, P.onAccent, { fontWeight: F.dw, oneLine: !X.big }),
        T(X.bigSub ?? (X.big ? 'OFF' : ''), w / 2 - r, cy + 70 * u, r * 2, 44 * u, F.body, P.onAccent, { fontWeight: 'bold', charSpacing: 200 }),
        { ...sub, top: cy + r + 40 * u },
        X.foot && cy + r + 40 * u + sub._h < h - 130 * u ? T(X.foot, m, h - 100 * u, bw, 32 * u, F.body, P.muted) : null,
      ]),
    };
  },

  // Barra lateral colorida com texto à direita.
  lateral(w, h, P, F, X) {
    const u = U(w, h);
    const bar = w * 0.36, m = 60 * u, x = bar + m, bw = w - x - m;
    let tag, title, sub, total, f = 1;
    for (let k = 0; k < 6; k++) {
      tag = X.tag ? T(X.tag, x, 0, bw, 36 * u * f, F.body, P.accent, { textAlign: 'left', fontWeight: 'bold', charSpacing: 200 }) : null;
      title = T(X.title, x, 0, bw, 110 * u * f, F.display, P.ink, { textAlign: 'left', fontWeight: F.dw });
      sub = T(X.sub, x, 0, bw, 40 * u * f, F.body, P.muted, { textAlign: 'left' });
      total = [tag, title, sub].filter(Boolean).reduce((s, o) => s + o._h + 26 * u, 0);
      if (total < h - 420 * u) break;
      f *= 0.85;
    }
    const { objs, y } = stack((h - total) / 2 - 40 * u, [tag, title, sub], 26 * u);
    return {
      bg: { type: 'solid', color: P.bg },
      objects: clean([
        IMG(0, 0, bar, h, P),
        R(bar - 14 * u, 0, 14 * u, h, P.accent),
        ...objs,
        R(x, y + 20 * u, Math.min(bw, 420 * u), 96 * u, P.accent, { rx: 48 * u, ry: 48 * u }),
        T(X.cta, x, y + 20 * u + 26 * u, Math.min(bw, 420 * u), 38 * u, F.body, P.onAccent, { fontWeight: 'bold', oneLine: true }),
        X.foot ? T(X.foot, x, h - 90 * u, bw, 28 * u, F.body, P.muted, { textAlign: 'left' }) : null,
      ]),
    };
  },

  // Minimalista com serifa e linhas finas.
  minimal(w, h, P, F, X) {
    const u = U(w, h), m = 100 * u, bw = w - m * 2;
    const title = T(X.title, m, 0, bw, 120 * u, F.serif || F.display, P.ink, { fontStyle: F.serifItalic ? 'italic' : 'normal' });
    const sub = T(X.sub, m, 0, bw, 42 * u, F.body, P.muted);
    const total = title._h + sub._h + 120 * u;
    const top = (h - total) / 2;
    const { objs } = stack(top, [title, { gap: 50 * u }, sub], 20 * u);
    return {
      bg: { type: 'solid', color: P.soft || P.bg },
      objects: clean([
        T((X.tag || '').toUpperCase(), m, m, bw, 32 * u, F.body, P.accent, { charSpacing: 500 }),
        R(m, m + 70 * u, bw, 2 * u, P.ink, { opacity: 0.4 }),
        ...objs,
        R((w - 120 * u) / 2, title.top + title._h + 20 * u, 120 * u, 3 * u, P.accent),
        R(m, h - m - 70 * u, bw, 2 * u, P.ink, { opacity: 0.4 }),
        T(X.foot || X.cta, m, h - m - 40 * u, bw, 30 * u, F.body, P.muted, { charSpacing: 200 }),
      ]),
    };
  },

  // Degradê com título na base.
  base(w, h, P, F, X) {
    const u = U(w, h), m = 80 * u, bw = w - m * 2;
    let title, sub, total, f = 1;
    for (let k = 0; k < 6; k++) {
      title = T(X.title, m, 0, bw, 140 * u * f, F.display, '#ffffff', { textAlign: 'left', fontWeight: F.dw, lineHeight: 1 });
      sub = T(X.sub, m, 0, bw, 46 * u * f, F.body, '#ffffff', { textAlign: 'left', opacity: 0.9 });
      total = title._h + sub._h + 220 * u;
      if (total < h * 0.62) break;
      f *= 0.85;
    }
    const { objs } = stack(h - total, [title, sub], 26 * u);
    return {
      bg: { type: 'solid', color: '#0b0b10' },
      objects: clean([
        IMG(0, 0, w, h, P),
        R(0, h * 0.35, w, h * 0.65, '#0b0b10', { opacity: 0.5 }),
        R(0, h * 0.6, w, h * 0.4, '#0b0b10', { opacity: 0.5 }),
        X.tag ? R(m, h - total - 100 * u, 380 * u, 70 * u, P.accent, { rx: 35 * u, ry: 35 * u }) : null,
        X.tag ? T(X.tag, m, h - total - 100 * u + 18 * u, 380 * u, 32 * u, F.body, P.onAccent, { fontWeight: 'bold', oneLine: true }) : null,
        ...objs,
      ]),
    };
  },

  // Ingresso/evento com faixas de informação.
  ingresso(w, h, P, F, X) {
    const u = U(w, h), m = 80 * u, bw = w - m * 2;
    let f = 1, title;
    for (let k = 0; k < 8; k++) {
      title = T(X.title, m, 0, bw, 150 * u * f, F.display, P.ink, { textAlign: 'left', fontWeight: F.dw, lineHeight: 1 });
      if (h * 0.2 + 70 * u + title._h + 330 * u < h - 220 * u) break;
      f *= 0.88;
    }
    const { objs, y } = stack(h * 0.2, [T((X.tag || '').toUpperCase(), m, 0, bw, 40 * u, F.body, P.accent, { textAlign: 'left', fontWeight: 'bold', charSpacing: 300 }), title], 24 * u);
    const info = [X.date || X.sub, X.place || X.foot].filter(Boolean);
    const rows = [];
    let ry = y + 40 * u;
    info.forEach((t, i) => {
      const tx = T(t, m + 30 * u, ry + 32 * u, bw - 60 * u, 42 * u, F.body, P.onAccent, { textAlign: 'left', fontWeight: 'bold' });
      const rh = Math.max(110 * u, tx._h + 56 * u);
      rows.push(R(m, ry, bw, rh, i % 2 ? P.accent2 || P.accent : P.accent, { rx: 14 * u, ry: 14 * u }), tx);
      ry += rh + 20 * u;
    });
    return {
      bg: { type: 'solid', color: P.bg },
      objects: clean([
        C(w, 0, 420 * u, P.accent, { opacity: 0.2 }),
        ...objs,
        ...rows,
        T(X.cta, m, h - 160 * u, bw, 52 * u, F.display, P.ink, { textAlign: 'left', fontWeight: F.dw }),
        R(m, h - 80 * u, 160 * u, 8 * u, P.accent),
      ]),
    };
  },

  // Citação com aspas grandes.
  citacao(w, h, P, F, X) {
    const u = U(w, h), m = 110 * u, bw = w - m * 2;
    const q = T(X.quote || X.sub, m, 0, bw, 70 * u, F.serif || F.display, P.ink, { fontStyle: F.serifItalic ? 'italic' : 'normal', lineHeight: 1.2 });
    const total = 220 * u + q._h + 120 * u;
    const top = (h - total) / 2;
    return {
      bg: P.bg2 ? { type: 'gradient', colors: [P.bg, P.bg2], angle: 160 } : { type: 'solid', color: P.bg },
      objects: clean([
        T('“', m, top - 60 * u, bw, 320 * u, 'Playfair Display', P.accent, { lineHeight: 1 }),
        { ...q, top: top + 200 * u },
        R((w - 100 * u) / 2, top + 200 * u + q._h + 40 * u, 100 * u, 6 * u, P.accent),
        T((X.author || X.foot || '').toUpperCase(), m, top + 200 * u + q._h + 80 * u, bw, 34 * u, F.body, P.muted, { charSpacing: 300, fontWeight: 'bold' }),
      ]),
    };
  },

  // Lista com itens marcados.
  lista(w, h, P, F, X) {
    const u = U(w, h), m = 80 * u, bw = w - m * 2;
    const title = T(X.title, m, 0, bw, 110 * u, F.display, P.ink, { textAlign: 'left', fontWeight: F.dw });
    const items = (X.items || [X.sub]).slice(0, 4);
    const head = stack(h * 0.14, [T((X.tag || '').toUpperCase(), m, 0, bw, 36 * u, F.body, P.accent, { textAlign: 'left', fontWeight: 'bold', charSpacing: 300 }), title], 20 * u);
    let y = head.y + 40 * u;
    const rows = [];
    for (const it of items) {
      const t = T(it, m + 110 * u, y + 8 * u, bw - 110 * u, 44 * u, F.body, P.ink, { textAlign: 'left' });
      rows.push(C(m + 36 * u, y + 36 * u, 36 * u, P.accent), T('✓', m, y + 10 * u, 72 * u, 44 * u, 'Poppins', P.onAccent, { fontWeight: 'bold' }), t);
      y += Math.max(t._h, 72 * u) + 34 * u;
    }
    return {
      bg: { type: 'solid', color: P.soft || P.bg },
      objects: clean([
        R(0, 0, 24 * u, h, P.accent),
        ...head.objs,
        ...rows,
        R(m, y + 20 * u, 520 * u, 110 * u, P.ink, { rx: 55 * u, ry: 55 * u }),
        T(X.cta, m, y + 50 * u, 520 * u, 42 * u, F.body, P.soft || P.bg, { fontWeight: 'bold', oneLine: true }),
        X.foot ? T(X.foot, m, h - 100 * u, bw, 32 * u, F.body, P.muted, { textAlign: 'left' }) : null,
      ]),
    };
  },
};

// ---------- Temas ----------
const fonts = {
  impacto: { display: 'Anton', body: 'Poppins', dw: 'normal' },
  bebas: { display: 'Bebas Neue', body: 'Montserrat', dw: 'normal' },
  moderno: { display: 'Montserrat', body: 'Poppins', dw: 'bold' },
  elegante: { display: 'Playfair Display', body: 'Montserrat', dw: 'bold', serif: 'Playfair Display', serifItalic: true },
  festa: { display: 'Pacifico', body: 'Poppins', dw: 'normal', serif: 'Dancing Script' },
  script: { display: 'Great Vibes', body: 'Montserrat', dw: 'normal', serif: 'Great Vibes' },
  oswald: { display: 'Oswald', body: 'Lato', dw: 'bold' },
  serif: { display: 'Merriweather', body: 'Lato', dw: 'bold', serif: 'Merriweather', serifItalic: true },
  lobster: { display: 'Lobster', body: 'Poppins', dw: 'normal', serif: 'Lobster' },
  raleway: { display: 'Raleway', body: 'Raleway', dw: 'bold', serif: 'Playfair Display', serifItalic: true },
};

const P = (bg, ink, accent, onAccent, muted, extra = {}) => ({ bg, ink, accent, onAccent, muted, ph1: '#d9d4ca', ph2: '#b7ae9e', ...extra });

const SQ = [1080, 1080], ST = [1080, 1920], PT = [1080, 1350];

const THEME_DEFS = [
  {
    id: 'promo', name: 'Promoções e vendas',
    palettes: [
      P('#ff3d77', '#ffffff', '#111111', '#ffffff', '#ffe3ec', { bg2: '#ff9a3d', accent2: '#ffde59' }),
      P('#111111', '#ffffff', '#ffde59', '#111111', '#bdbdbd', { accent2: '#ff3131' }),
      P('#fff4e0', '#1d1d1d', '#ff5722', '#ffffff', '#6b5b4b', { accent2: '#ffb300' }),
      P('#0b3d91', '#ffffff', '#ffd600', '#0b3d91', '#c7d6f5', { bg2: '#1e88e5', accent2: '#ff4081' }),
      P('#00bf63', '#ffffff', '#0a3d24', '#ffffff', '#dfffe9', { bg2: '#7ed957', accent2: '#ffde59' }),
    ],
    fonts: [fonts.impacto, fonts.bebas, fonts.moderno],
    texts: [
      { tag: 'SÓ HOJE', title: 'SUPER PROMOÇÃO', sub: 'Até 50% de desconto em toda a loja', cta: 'Compre agora', foot: '@sualoja • (62) 90000-0000', big: '50%' },
      { tag: 'BLACK FRIDAY', title: 'OFERTAS IMPERDÍVEIS', sub: 'Descontos que você não vai ver de novo', cta: 'Aproveite', foot: 'Válido enquanto durar o estoque', big: '70%' },
      { tag: 'LIQUIDA', title: 'QUEIMA DE ESTOQUE', sub: 'Peças selecionadas com preço de custo', cta: 'Corra para a loja', foot: 'Rua Exemplo, 123 • Centro', big: '40%' },
      { tag: 'NOVIDADE', title: 'COLEÇÃO NOVA', sub: 'Chegaram os lançamentos da temporada', cta: 'Veja tudo', foot: 'www.sualoja.com.br', big: 'NEW', bigSub: 'CHEGOU', bigSmall: true },
      { tag: 'FRETE GRÁTIS', title: 'COMPRE E GANHE', sub: 'Frete grátis em compras acima de R$ 199', cta: 'Peça pelo WhatsApp', foot: '(62) 90000-0000', big: 'R$0', bigSub: 'DE FRETE' },
    ],
    combos: [['centro', 0, 0, SQ], ['selo', 1, 0, SQ], ['bolhas', 0, 1, SQ], ['faixa', 2, 0, SQ], ['fotoTopo', 2, 3, PT], ['centro', 1, 1, ST], ['selo', 3, 2, PT], ['lateral', 1, 2, SQ], ['bolhas', 3, 1, ST], ['faixa', 4, 0, PT], ['base', 0, 3, ST], ['lista', 2, 4, PT], ['centro', 4, 4, SQ], ['selo', 0, 2, ST], ['ingresso', 1, 1, SQ]],
  },
  {
    id: 'imoveis', name: 'Imóveis',
    palettes: [
      P('#f4efe6', '#1f3b2d', '#b5651d', '#ffffff', '#5e5a52', { accent2: '#1f3b2d', soft: '#f4efe6' }),
      P('#0f1c2e', '#ffffff', '#c9a227', '#0f1c2e', '#aab4c3', { accent2: '#c9a227' }),
      P('#ffffff', '#16324f', '#2e86de', '#ffffff', '#5d6d7e', { accent2: '#16324f', soft: '#f3f7fb' }),
      P('#1b1b1b', '#ffffff', '#e4b363', '#1b1b1b', '#bdbdbd', { accent2: '#e4b363' }),
      P('#eef5ef', '#183a28', '#2f9e44', '#ffffff', '#4f6455', { accent2: '#183a28', soft: '#eef5ef' }),
    ],
    fonts: [fonts.elegante, fonts.moderno, fonts.oswald],
    texts: [
      { tag: 'À VENDA', title: 'Casa com 3 quartos', sub: '2 suítes • 2 vagas • 180 m² • Área gourmet', price: 'R$ 000.000', cta: 'Agende sua visita', foot: 'Corretor(a) • CRECI 00000 • (62) 90000-0000', items: ['3 quartos, sendo 2 suítes', 'Área gourmet com churrasqueira', 'Garagem para 2 carros', 'Bairro tranquilo e arborizado'] },
      { tag: 'ALUGA-SE', title: 'Apartamento mobiliado', sub: '2 quartos • 1 vaga • Lazer completo', price: 'R$ 0.000/mês', cta: 'Fale com o corretor', foot: '(62) 90000-0000 • Seu nome', items: ['2 quartos com armários', 'Condomínio com piscina', 'Perto de escolas e mercado', 'Pronto para morar'] },
      { tag: 'LANÇAMENTO', title: 'Seu novo lar está aqui', sub: 'Unidades de 2 e 3 quartos com varanda gourmet', price: 'A partir de R$ 000 mil', cta: 'Garanta a sua unidade', foot: 'Plantão de vendas no local', items: ['Entrada facilitada', 'Use seu FGTS', 'Lazer completo', 'Localização privilegiada'] },
      { tag: 'OPORTUNIDADE', title: 'Lote em condomínio fechado', sub: '360 m² • Pronto para construir', price: 'R$ 000.000', cta: 'Consulte condições', foot: 'CRECI 00000 • (62) 90000-0000', items: ['Portaria 24 horas', 'Área verde preservada', 'Escritura em dia', 'Aceita financiamento'] },
      { tag: 'VENDIDO', title: 'Mais uma família feliz!', sub: 'Obrigado pela confiança. Quer vender o seu imóvel também?', price: '', cta: 'Avalie seu imóvel grátis', foot: 'Seu nome • Corretor(a) de imóveis', big: '✓', bigSub: 'VENDIDO' },
    ],
    combos: [['fotoTopo', 0, 0, PT], ['lateral', 0, 1, SQ], ['base', 1, 3, ST], ['lista', 0, 0, PT], ['moldura', 1, 0, SQ], ['fotoTopo', 1, 2, SQ], ['minimal', 2, 0, SQ], ['base', 0, 2, SQ], ['lista', 2, 3, ST], ['lateral', 3, 1, PT], ['selo', 4, 0, SQ], ['fotoTopo', 4, 2, ST], ['moldura', 3, 1, PT], ['centro', 4, 2, SQ], ['minimal', 1, 0, ST]],
  },
  {
    id: 'festa', name: 'Aniversário e festas',
    palettes: [
      P('#fdf6ec', '#5c3d24', '#c79a6b', '#ffffff', '#7a5a40', { bg2: '#f3dcc8', soft: '#fdf6ec' }),
      P('#ffe1ef', '#7a1f4b', '#ff66c4', '#ffffff', '#9c4d74', { bg2: '#fff3f9', accent2: '#cb6ce6' }),
      P('#0e1a40', '#ffffff', '#ffd166', '#0e1a40', '#c9d1f0', { bg2: '#22306b', accent2: '#ef476f' }),
      P('#e8f7ff', '#13406b', '#38b6ff', '#ffffff', '#4f7392', { bg2: '#ffffff', accent2: '#5271ff' }),
      P('#fff7d6', '#4a3200', '#ff914d', '#ffffff', '#7a6030', { bg2: '#ffe08a', accent2: '#ff5757' }),
    ],
    fonts: [fonts.script, fonts.festa, fonts.lobster],
    texts: [
      { tag: 'VOCÊ ESTÁ CONVIDADO', title: 'Aniversário da Maria', sub: 'Sábado, 00 de mês às 19h\nRua Exemplo, 123 • Bairro', cta: 'Confirme presença', foot: 'Confirmar com (62) 90000-0000', date: 'SÁBADO • 00/00 • 19H', place: 'Salão de festas • Rua Exemplo, 123', big: '30', bigSub: 'ANOS' },
      { tag: 'CHÁ DE BEBÊ', title: 'Chegou a hora!', sub: 'Venha celebrar a chegada do nosso bebê', cta: 'Esperamos você', foot: 'Lista de presentes no link', date: 'DOMINGO • 00/00 • 15H', place: 'Casa da família', big: '♥', bigSub: 'BEM-VINDO' },
      { tag: 'FESTA INFANTIL', title: 'O João faz 5 anos', sub: 'Vai ter bolo, brincadeiras e muita diversão', cta: 'Venha brincar com a gente', foot: 'Buffet Exemplo • Rua 1, nº 10', date: 'SÁBADO • 00/00 • 16H', place: 'Buffet Exemplo', big: '5', bigSub: 'ANINHOS' },
      { tag: 'CASAMENTO', title: 'Ana & Pedro', sub: 'Com alegria convidamos para a cerimônia do nosso casamento', cta: 'Confirme até 00/00', foot: 'Igreja Exemplo • 19h30', date: '00 DE MÊS DE 2027', place: 'Igreja Exemplo • Recepção no Espaço X', big: '♥', bigSub: 'SIM!' },
      { tag: 'PARABÉNS', title: 'Feliz aniversário!', sub: 'Que seu novo ano seja cheio de saúde, amor e conquistas', cta: 'Com carinho', foot: 'De: seu nome', quote: 'Que seu novo ano seja cheio de saúde, amor e muitas conquistas.', author: 'Com carinho, da família', big: '🎉', bigSub: 'PARABÉNS' },
    ],
    combos: [['moldura', 0, 0, ST], ['centro', 1, 1, SQ], ['minimal', 0, 3, PT], ['ingresso', 2, 2, ST], ['selo', 2, 1, SQ], ['moldura', 3, 3, PT], ['citacao', 4, 1, SQ], ['bolhas', 1, 2, ST], ['centro', 3, 4, PT], ['selo', 4, 0, ST], ['moldura', 1, 4, SQ], ['minimal', 3, 0, ST], ['fotoTopo', 0, 1, PT], ['ingresso', 4, 0, SQ], ['bolhas', 2, 4, SQ]],
  },
  {
    id: 'eventos', name: 'Eventos e shows',
    palettes: [
      P('#120a2e', '#ffffff', '#22d3ee', '#120a2e', '#c7c2e8', { bg2: '#3b0f6b', accent2: '#8b5cf6' }),
      P('#0a0a0a', '#ffffff', '#ff3d00', '#ffffff', '#bdbdbd', { accent2: '#ffab00' }),
      P('#f2f2f2', '#111111', '#e63946', '#ffffff', '#555555', { accent2: '#1d3557', soft: '#f2f2f2' }),
      P('#002b36', '#ffffff', '#b5ff3d', '#002b36', '#a7c4c9', { bg2: '#004d61', accent2: '#00e5ff' }),
      P('#2d0a1e', '#ffffff', '#ff4fa3', '#ffffff', '#e5b8cf', { bg2: '#5c1240', accent2: '#ffc93c' }),
    ],
    fonts: [fonts.impacto, fonts.bebas, fonts.oswald],
    texts: [
      { tag: 'AO VIVO', title: 'NOME DO SHOW', sub: 'Uma noite inesquecível com a melhor música', cta: 'INGRESSOS À VENDA', date: 'SEXTA • 00/00 • 22H', place: 'Local do evento • Cidade', foot: 'Classificação 18 anos' },
      { tag: 'WORKSHOP', title: 'Marketing Digital na Prática', sub: 'Aprenda a vender mais pelas redes sociais', cta: 'Vagas limitadas', date: 'SÁBADO • 00/00 • 9H ÀS 17H', place: 'Auditório Exemplo', foot: 'Certificado incluso', items: ['Conteúdo para Instagram', 'Anúncios que vendem', 'WhatsApp Business', 'Certificado de participação'] },
      { tag: 'FESTIVAL', title: 'FESTIVAL DE VERÃO', sub: 'Música, comida e diversão para toda a família', cta: 'Entrada gratuita', date: '00 A 00 DE MÊS', place: 'Parque da cidade', foot: 'Apoio: sua marca' },
      { tag: 'PALESTRA', title: 'Como organizar suas finanças', sub: 'Encontro gratuito e aberto ao público', cta: 'Inscreva-se', date: 'QUINTA • 00/00 • 19H', place: 'Online, pelo YouTube', foot: 'Link na bio', items: ['Sair das dívidas', 'Montar uma reserva', 'Começar a investir'] },
      { tag: 'CULTO / ENCONTRO', title: 'Noite de Celebração', sub: 'Venha participar com sua família', cta: 'Todos são bem-vindos', date: 'DOMINGO • 00/00 • 19H', place: 'Endereço do encontro', foot: 'Traga um amigo' },
    ],
    combos: [['ingresso', 0, 0, ST], ['bolhas', 0, 1, SQ], ['faixa', 1, 0, SQ], ['base', 0, 2, ST], ['ingresso', 3, 2, SQ], ['lista', 2, 1, PT], ['centro', 1, 0, ST], ['ingresso', 4, 1, PT], ['bolhas', 4, 4, ST], ['centro', 3, 4, SQ], ['lista', 0, 3, SQ], ['faixa', 2, 2, PT], ['base', 1, 0, SQ], ['ingresso', 2, 3, ST], ['lateral', 3, 1, SQ]],
  },
  {
    id: 'frases', name: 'Frases e motivação',
    palettes: [
      P('#14141f', '#ffffff', '#8b5cf6', '#ffffff', '#9a9ab0', { bg2: '#1f1b3a' }),
      P('#fdf6ec', '#3d2c1e', '#c79a6b', '#ffffff', '#8a7360', { soft: '#fdf6ec' }),
      P('#e8f1f2', '#13315c', '#247ba0', '#ffffff', '#5a7184', { bg2: '#cfe3e8', soft: '#e8f1f2' }),
      P('#1b4332', '#ffffff', '#95d5b2', '#1b4332', '#b7e4c7', { bg2: '#2d6a4f' }),
      P('#ffe5d9', '#5c2a1e', '#e76f51', '#ffffff', '#8c5a4a', { bg2: '#ffd7ba', soft: '#fff1ea' }),
    ],
    fonts: [fonts.elegante, fonts.serif, fonts.raleway],
    texts: [
      { tag: 'Bom dia', title: 'Acredite no processo', quote: 'Grandes conquistas começam com pequenos passos dados todos os dias.', sub: 'Grandes conquistas começam com pequenos passos dados todos os dias.', author: 'Frase do dia', foot: '@seuperfil', cta: '@seuperfil' },
      { tag: 'Reflexão', title: 'Seja gentil', quote: 'Gentileza é a linguagem que todo mundo entende.', sub: 'Gentileza é a linguagem que todo mundo entende.', author: 'Pense nisso', foot: '@seuperfil', cta: '@seuperfil' },
      { tag: 'Motivação', title: 'Não desista', quote: 'O sucesso é a soma de pequenos esforços repetidos dia após dia.', sub: 'O sucesso é a soma de pequenos esforços repetidos dia após dia.', author: 'Robert Collier', foot: '@seuperfil', cta: '@seuperfil' },
      { tag: 'Gratidão', title: 'Obrigado, Senhor', quote: 'Gratidão transforma o que temos em suficiente.', sub: 'Gratidão transforma o que temos em suficiente.', author: 'Gratidão', foot: '@seuperfil', cta: '@seuperfil' },
      { tag: 'Segunda-feira', title: 'Semana nova, foco novo', quote: 'Comece onde você está. Use o que você tem. Faça o que você pode.', sub: 'Comece onde você está. Use o que você tem. Faça o que você pode.', author: 'Arthur Ashe', foot: '@seuperfil', cta: '@seuperfil' },
    ],
    combos: [['citacao', 0, 0, SQ], ['citacao', 1, 1, PT], ['minimal', 1, 0, SQ], ['citacao', 2, 2, ST], ['base', 3, 2, ST], ['citacao', 3, 1, SQ], ['minimal', 4, 2, PT], ['citacao', 4, 0, PT], ['moldura', 1, 0, SQ], ['citacao', 0, 3, ST], ['minimal', 2, 1, ST], ['citacao', 2, 4, SQ], ['moldura', 0, 2, PT], ['citacao', 3, 3, PT], ['base', 0, 4, SQ]],
  },
  {
    id: 'avisos', name: 'Avisos e comunicados',
    palettes: [
      P('#ffd23f', '#111111', '#111111', '#ffd23f', '#3d3d3d', { soft: '#ffd23f' }),
      P('#ffffff', '#1d3557', '#e63946', '#ffffff', '#5c6b7a', { soft: '#ffffff', accent2: '#1d3557' }),
      P('#0f4c81', '#ffffff', '#ffffff', '#0f4c81', '#cfe0f0', { accent2: '#ffb703' }),
      P('#f1f5f9', '#0f172a', '#2563eb', '#ffffff', '#475569', { soft: '#f1f5f9', accent2: '#0f172a' }),
      P('#fff1f0', '#7f1d1d', '#dc2626', '#ffffff', '#7a4141', { soft: '#fff1f0' }),
    ],
    fonts: [fonts.bebas, fonts.moderno, fonts.oswald],
    texts: [
      { tag: 'ATENÇÃO', title: 'COMUNICADO', sub: 'Informamos que nosso horário de atendimento foi alterado.', cta: 'Agradecemos a compreensão', foot: 'A gerência', items: ['Segunda a sexta: 8h às 18h', 'Sábado: 8h às 12h', 'Domingo: fechado'], big: '!', bigSub: 'AVISO' },
      { tag: 'IMPORTANTE', title: 'FECHADO PARA FERIADO', sub: 'Não haverá expediente no dia 00/00. Retornamos normalmente no dia seguinte.', cta: 'Bom feriado a todos', foot: 'Equipe', big: '00/00', bigSub: 'FERIADO', bigSmall: true },
      { tag: 'CONDOMÍNIO', title: 'REUNIÃO DE MORADORES', sub: 'Sua presença é muito importante para as decisões do prédio.', cta: 'Participe!', date: 'QUINTA • 00/00 • 19H', place: 'Salão de festas', foot: 'Síndico(a)', items: ['Prestação de contas', 'Obras da fachada', 'Assuntos gerais'] },
      { tag: 'VAGAS', title: 'ESTAMOS CONTRATANDO', sub: 'Venha fazer parte da nossa equipe!', cta: 'Envie seu currículo', foot: 'vagas@suaempresa.com.br', items: ['Atendente de loja', 'Auxiliar administrativo', 'Vendedor(a) externo(a)'], big: 'VAGA', bigSub: 'ABERTA', bigSmall: true },
      { tag: 'NOVO HORÁRIO', title: 'HORÁRIO DE ATENDIMENTO', sub: 'Segunda a sexta das 8h às 18h • Sábado das 8h às 12h', cta: 'Estamos te esperando', foot: '(62) 90000-0000', items: ['Segunda a sexta: 8h às 18h', 'Sábado: 8h às 12h', 'Domingo e feriados: fechado'] },
    ],
    combos: [['moldura', 0, 0, SQ], ['lista', 1, 1, PT], ['selo', 0, 1, SQ], ['centro', 2, 2, SQ], ['lista', 3, 4, SQ], ['faixa', 4, 3, SQ], ['ingresso', 3, 2, ST], ['selo', 4, 3, PT], ['lista', 0, 0, ST], ['centro', 1, 4, PT], ['moldura', 3, 1, PT], ['lista', 2, 3, SQ], ['faixa', 0, 1, ST], ['centro', 4, 0, SQ], ['minimal', 1, 4, SQ]],
  },
  {
    id: 'comida', name: 'Comida e restaurante',
    palettes: [
      P('#1c1c1c', '#ffffff', '#ff9f1c', '#1c1c1c', '#c2c2c2', { accent2: '#e63946', ph1: '#c98b4b', ph2: '#7a4a24' }),
      P('#fff8ef', '#3b2416', '#d35400', '#ffffff', '#7b5b47', { soft: '#fff8ef', accent2: '#3b2416', ph1: '#e5b97f', ph2: '#a06a3a' }),
      P('#2a9d8f', '#ffffff', '#e9c46a', '#264653', '#e6f4f1', { bg2: '#264653', accent2: '#f4a261', ph1: '#a3d9c9', ph2: '#4d8f80' }),
      P('#7b1e1e', '#ffffff', '#ffd166', '#7b1e1e', '#f3cfcf', { accent2: '#ffd166', ph1: '#d98c5f', ph2: '#8a3b22' }),
      P('#f6fff0', '#1e3d14', '#6a994e', '#ffffff', '#56704a', { soft: '#f6fff0', accent2: '#386641', ph1: '#b5d99c', ph2: '#6a994e' }),
    ],
    fonts: [fonts.lobster, fonts.bebas, fonts.elegante],
    texts: [
      { tag: 'PEÇA JÁ', title: 'Hambúrguer artesanal', sub: 'Pão brioche, blend 180 g, cheddar e bacon crocante', price: 'R$ 00,00', cta: 'Peça pelo WhatsApp', foot: '(62) 90000-0000 • Delivery', big: 'R$29', bigSub: 'COMBO', items: ['Hambúrguer artesanal', 'Batata frita', 'Refrigerante lata'] },
      { tag: 'PROMOÇÃO', title: 'Pizza em dobro', sub: 'Na compra de uma pizza grande, a segunda sai pela metade do preço', price: 'Só às terças', cta: 'Peça agora', foot: 'Delivery e retirada', big: '2x1', bigSub: 'TERÇA' },
      { tag: 'CARDÁPIO DO DIA', title: 'Almoço caseiro', sub: 'Arroz, feijão, salada e a mistura do dia', price: 'R$ 00,00', cta: 'Das 11h às 14h', foot: 'Restaurante Exemplo', items: ['Segunda: frango assado', 'Quarta: feijoada', 'Sexta: peixe frito'] },
      { tag: 'DOCES', title: 'Bolos e doces por encomenda', sub: 'Feitos com carinho para a sua festa', price: 'Encomende com 3 dias', cta: 'Faça seu pedido', foot: '@suadocearia', items: ['Bolos decorados', 'Docinhos gourmet', 'Kits festa'] },
      { tag: 'INAUGURAÇÃO', title: 'Nova cafeteria no bairro', sub: 'Cafés especiais, salgados e um cantinho aconchegante', price: '', cta: 'Venha nos conhecer', foot: 'Rua Exemplo, 123', big: '☕', bigSub: 'ABRIMOS' },
    ],
    combos: [['fotoTopo', 0, 0, PT], ['base', 0, 0, ST], ['selo', 1, 3, SQ], ['lista', 2, 1, PT], ['lateral', 3, 1, SQ], ['fotoTopo', 3, 2, SQ], ['centro', 4, 3, SQ], ['selo', 4, 0, ST], ['lista', 1, 4, SQ], ['bolhas', 0, 2, SQ], ['base', 2, 3, SQ], ['moldura', 1, 2, PT], ['lateral', 4, 4, PT], ['fotoTopo', 2, 1, ST], ['selo', 0, 3, SQ]],
  },
  {
    id: 'beleza', name: 'Beleza e estética',
    palettes: [
      P('#f8e8e4', '#4a2c2a', '#c98b7b', '#ffffff', '#8c6a64', { soft: '#f8e8e4', bg2: '#fdf4f2', ph1: '#e9cfc6', ph2: '#c49b8f' }),
      P('#111111', '#ffffff', '#d4af37', '#111111', '#bcbcbc', { accent2: '#d4af37', ph1: '#6e6e6e', ph2: '#2b2b2b' }),
      P('#f3eefe', '#3c2a6b', '#9b7bd4', '#ffffff', '#6f6191', { soft: '#f3eefe', bg2: '#fbf9ff', ph1: '#d9ccf2', ph2: '#a796cf' }),
      P('#e9f5f2', '#1f4d45', '#5fb3a1', '#ffffff', '#55756f', { soft: '#e9f5f2', ph1: '#c6e3dc', ph2: '#7fb5a8' }),
      P('#fff0f6', '#6b1d3f', '#e85d9a', '#ffffff', '#93506e', { soft: '#fff0f6', bg2: '#ffe0ee', ph1: '#f5c6da', ph2: '#d687a9' }),
    ],
    fonts: [fonts.elegante, fonts.script, fonts.raleway],
    texts: [
      { tag: 'Agende já', title: 'Design de sobrancelhas', sub: 'Realce sua beleza natural com técnica e cuidado', price: 'R$ 00,00', cta: 'Agende pelo WhatsApp', foot: '@seustudio • (62) 90000-0000', items: ['Design personalizado', 'Henna', 'Laminação'] },
      { tag: 'Nail designer', title: 'Unhas perfeitas', sub: 'Alongamento em gel, fibra e esmaltação', price: 'A partir de R$ 00', cta: 'Horários disponíveis', foot: '@seustudio', items: ['Alongamento em gel', 'Fibra de vidro', 'Manutenção'] },
      { tag: 'Promoção', title: 'Limpeza de pele', sub: 'Pele renovada, limpa e hidratada', price: 'R$ 00,00', cta: 'Vagas limitadas', foot: 'Clínica Exemplo', big: '20%', bigSub: 'OFF' },
      { tag: 'Salão', title: 'Cabelo dos sonhos', sub: 'Corte, coloração, mechas e tratamentos', price: '', cta: 'Agende seu horário', foot: 'Rua Exemplo, 123', items: ['Corte e escova', 'Mechas e luzes', 'Hidratação e botox capilar'] },
      { tag: 'Bem-estar', title: 'Massagem relaxante', sub: 'Um momento só seu para recarregar as energias', price: 'Sessão de 60 min', cta: 'Presenteie quem você ama', foot: 'Espaço Exemplo', quote: 'Cuidar de si é também uma forma de amor.', author: 'Espaço Exemplo' },
    ],
    combos: [['minimal', 0, 0, SQ], ['fotoTopo', 0, 0, PT], ['lateral', 1, 1, SQ], ['selo', 2, 2, SQ], ['lista', 2, 3, PT], ['moldura', 1, 1, SQ], ['base', 1, 4, ST], ['minimal', 3, 2, PT], ['citacao', 4, 4, SQ], ['fotoTopo', 4, 3, SQ], ['lista', 3, 0, ST], ['selo', 0, 2, ST], ['lateral', 2, 4, PT], ['moldura', 4, 0, ST], ['centro', 1, 2, SQ]],
  },
];

function build(def) {
  return def.combos.map(([layout, textIdx, palIdx, size], i) => {
    const [w, h] = size;
    const F = def.fonts[i % def.fonts.length];
    const out = LAYOUTS[layout](w, h, def.palettes[palIdx], F, def.texts[textIdx]);
    return { id: `${def.id}-${i + 1}`, name: def.texts[textIdx].title.replace(/\n/g, ' '), theme: def.id, w, h, bg: out.bg, objects: out.objects };
  });
}

let cache, loading;
// Carrega as fontes dos modelos antes de montar (as medidas dependem delas).
export function loadThemes() {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    const fams = new Set();
    for (const d of THEME_DEFS) for (const f of d.fonts) { fams.add(f.display); fams.add(f.body); if (f.serif) fams.add(f.serif); }
    fams.add('Playfair Display');
    const jobs = [];
    for (const f of fams) for (const wgt of [400, 700]) for (const st of ['normal', 'italic']) jobs.push(document.fonts.load(`${st} ${wgt} 40px "${f}"`).catch(() => {}));
    loading = Promise.all(jobs).then(() => { cache = THEME_DEFS.map((d) => ({ id: d.id, name: d.name, templates: build(d) })); return cache; });
  }
  return loading;
}
export function getThemes() { return cache; }

export function formatLabel(w, h) {
  const r = w / h;
  if (Math.abs(r - 1) < 0.02) return 'Quadrado';
  if (Math.abs(r - 0.8) < 0.02) return 'Retrato';
  if (Math.abs(r - 0.5625) < 0.02) return 'Story';
  return `${w}×${h}`;
}
