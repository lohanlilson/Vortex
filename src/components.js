// Componentes de interface reutilizáveis: folha inferior, controles, avisos.
export const h = (tag, attrs = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
};

export const ICON = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>',
  download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  template: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  text: '<path d="M4 7V4h16v3"/><path d="M9 20h6M12 4v16"/>',
  shapes: '<circle cx="8" cy="8" r="5"/><rect x="12" y="12" width="9" height="9" rx="1"/>',
  photo: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
  bg: '<path d="M12 3a9 9 0 100 18c1 0 2-1 2-2 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1 .9-1.8 2-1.8H17a4 4 0 004-4c0-4.2-4-7.5-9-7.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
  pages: '<rect x="4" y="4" width="12" height="16" rx="1"/><path d="M8 4V2h12v16h-2"/>',
  layers: '<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.5-2"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0112 5c6 0 10 7 10 7a17 17 0 01-3 3.8M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 005.4-1.6"/>',
  up: '<path d="M18 15l-6-6-6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  font: '<path d="M4 20l6-16h1l6 16"/><path d="M6.5 14h8"/><path d="M17 20h4"/>',
  size: '<path d="M3 7V5h10v2M8 5v14M6 19h4"/><path d="M14 13v-2h7v2M17.5 11v8M16 19h3"/>',
  color: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 010 18" fill="currentColor"/>',
  bold: '<path d="M7 4h6a4 4 0 010 8H7z"/><path d="M7 12h7a4 4 0 010 8H7z"/>',
  italic: '<path d="M19 4h-9M14 20H5M15 4L9 20"/>',
  underline: '<path d="M6 4v6a6 6 0 0012 0V4"/><path d="M4 21h16"/>',
  alignL: '<path d="M3 6h18M3 12h12M3 18h16"/>',
  alignC: '<path d="M3 6h18M6 12h12M4 18h16"/>',
  alignR: '<path d="M3 6h18M9 12h12M5 18h16"/>',
  alignJ: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  spacing: '<path d="M7 4v16M4 7l3-3 3 3M4 17l3 3 3-3"/><path d="M13 6h8M13 12h8M13 18h8"/>',
  effects: '<path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  opacity: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 8h7M12 13h9M12 18h6"/>',
  position: '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>',
  rotate: '<path d="M21 12a9 9 0 11-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  stroke: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2"/>',
  adjust: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  filter: '<circle cx="9" cy="9" r="6"/><circle cx="15" cy="15" r="6"/>',
  crop: '<path d="M6 2v14a2 2 0 002 2h14"/><path d="M18 22V8a2 2 0 00-2-2H2"/>',
  frame: '<path d="M12 21s-7-4.4-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.6-9 9-9 9z"/>',
  replace: '<path d="M4 4v6h6"/><path d="M20 20v-6h-6"/><path d="M20 10A8 8 0 006 5.3L4 10M4 14a8 8 0 0014 4.7l2-4.7"/>',
  group: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M11 7h4a2 2 0 012 2v4"/>',
  ungroup: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
  multi: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v3M14 20h7M17 20v1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  upload: '<path d="M12 21V9"/><path d="M7 14l5-5 5 5"/><path d="M5 3h14"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  flipH: '<path d="M12 3v18"/><path d="M8 7L3 12l5 5V7zM16 7l5 5-5 5V7z"/>',
  flipV: '<path d="M3 12h18"/><path d="M7 8l5-5 5 5H7zM7 16l5 5 5-5H7z"/>',
  wallpaper: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
};

export function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ''}</svg>`;
}

export function btn(iconName, label, onClick, cls = '') {
  return h('button', { class: `tbtn ${cls}`, onclick: onClick, html: `${icon(iconName)}<span>${label}</span>` });
}

// ---------- Folha inferior ----------
let sheetEl, sheetBody, sheetTitle, sheetOnClose;

export function initSheet(root) {
  sheetEl = h('div', { class: 'sheet hidden' },
    h('div', { class: 'sheet-head' },
      sheetTitle = h('div', { class: 'sheet-title' }),
      h('button', { class: 'icon-btn', onclick: () => closeSheet(), html: icon('close') })),
    sheetBody = h('div', { class: 'sheet-body' }));
  root.appendChild(sheetEl);
}

export function openSheet(title, build, { tall = false, onClose } = {}) {
  sheetOnClose?.();
  sheetOnClose = onClose;
  sheetTitle.textContent = title;
  sheetBody.innerHTML = '';
  sheetEl.classList.toggle('tall', tall);
  sheetEl.classList.remove('hidden');
  build(sheetBody);
  return sheetBody;
}

export function closeSheet() {
  if (!sheetEl || sheetEl.classList.contains('hidden')) return false;
  sheetEl.classList.add('hidden');
  const f = sheetOnClose;
  sheetOnClose = undefined;
  f?.();
  return true;
}

export function sheetOpen() {
  return sheetEl && !sheetEl.classList.contains('hidden');
}

// ---------- Controles ----------
export function slider(label, { min, max, step = 1, value, format = (v) => v, onInput, onChange }) {
  const val = h('span', { class: 'sl-val' }, format(value));
  const input = h('input', { type: 'range', min, max, step, value });
  input.addEventListener('input', () => { val.textContent = format(Number(input.value)); onInput?.(Number(input.value)); });
  input.addEventListener('change', () => onChange?.(Number(input.value)));
  return h('label', { class: 'slider' }, h('div', { class: 'sl-head' }, h('span', {}, label), val), input);
}

export function seg(options, value, onPick) {
  const wrap = h('div', { class: 'seg' });
  for (const o of options) {
    const b = h('button', { class: o.value === value ? 'on' : '', html: o.icon ? icon(o.icon) : o.label, title: o.label });
    b.onclick = () => { wrap.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); onPick(o.value); };
    wrap.appendChild(b);
  }
  return wrap;
}

export const PALETTE = [
  '#000000', '#ffffff', '#545454', '#a6a6a6', '#ff3131', '#ff5757', '#ff66c4', '#cb6ce6', '#8c52ff', '#5e17eb',
  '#0097b2', '#0cc0df', '#5ce1e6', '#38b6ff', '#5271ff', '#004aad', '#00bf63', '#7ed957', '#c1ff72', '#ffde59',
  '#ffbd59', '#ff914d', '#b5651d', '#7a5230', '#1f3b2d', '#f4efe6',
];

export function colorGrid(current, docColors, onPick, { allowNone = false } = {}) {
  const wrap = h('div', { class: 'colors' });
  const custom = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(current || '') ? current : '#8b5cf6' });
  custom.addEventListener('input', () => onPick(custom.value, false));
  custom.addEventListener('change', () => onPick(custom.value, true));
  const sw = (c) => h('button', {
    class: `sw ${c && current && c.toLowerCase() === String(current).toLowerCase() ? 'on' : ''} ${c === null ? 'none' : ''}`,
    style: c ? { background: c } : {}, onclick: () => onPick(c, true), title: c || 'Sem cor',
  });
  wrap.append(
    h('div', { class: 'color-sec' }, 'Personalizada'),
    h('div', { class: 'sw-row' }, h('label', { class: 'sw custom', html: icon('plus') }, custom), allowNone ? sw(null) : null),
  );
  if (docColors?.length) {
    wrap.append(h('div', { class: 'color-sec' }, 'Cores do design'), h('div', { class: 'sw-row' }, docColors.map(sw)));
  }
  wrap.append(h('div', { class: 'color-sec' }, 'Paleta'), h('div', { class: 'sw-row' }, PALETTE.map(sw)));
  return wrap;
}

// ---------- Avisos e diálogos ----------
let toastT;
export function toast(msg, ms = 2400) {
  let el = document.querySelector('.toast');
  if (!el) { el = h('div', { class: 'toast' }); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), ms);
}

export function dialog({ title, body, actions }) {
  return new Promise((resolve) => {
    const close = (v) => { overlay.remove(); resolve(v); };
    const overlay = h('div', { class: 'modal', onclick: (e) => { if (e.target === overlay) close(null); } },
      h('div', { class: 'modal-box' },
        title ? h('h3', {}, title) : null,
        body instanceof Node ? body : h('p', {}, body || ''),
        h('div', { class: 'modal-actions' }, actions.map((a) => h('button', { class: a.primary ? 'primary' : a.danger ? 'danger' : '', onclick: () => close(a.value ?? a.label) }, a.label)))));
    document.body.appendChild(overlay);
    const first = overlay.querySelector('input,textarea');
    if (first) setTimeout(() => first.focus(), 60);
  });
}

export async function confirmDialog(title, text, okLabel = 'Confirmar', danger = false) {
  const r = await dialog({ title, body: text, actions: [{ label: 'Cancelar', value: false }, { label: okLabel, value: true, primary: !danger, danger }] });
  return r === true;
}

export async function promptDialog(title, value = '', { multiline = false, placeholder = '' } = {}) {
  const input = multiline
    ? h('textarea', { rows: 5, placeholder })
    : h('input', { type: 'text', placeholder });
  input.value = value;
  const r = await dialog({ title, body: input, actions: [{ label: 'Cancelar', value: null }, { label: 'OK', value: 'ok', primary: true }] });
  return r === 'ok' ? input.value : null;
}

export function loading(msg = 'Processando…') {
  const el = h('div', { class: 'modal loading' }, h('div', { class: 'modal-box' }, h('div', { class: 'spinner' }), h('p', {}, msg)));
  document.body.appendChild(el);
  return { set: (m) => { el.querySelector('p').textContent = m; }, close: () => el.remove() };
}
