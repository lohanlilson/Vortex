// Navegador de modelos por temática, com miniaturas carregadas aos poucos.
import { h } from './components.js';
import { loadThemes, formatLabel } from './templates.js';
import { renderPage } from './editor.js';

const thumbs = new Map();
let queue = Promise.resolve();

export function thumbFor(t, size = 260) {
  if (thumbs.has(t.id)) return Promise.resolve(thumbs.get(t.id));
  const job = queue.then(() => renderPage({ bg: t.bg, objects: t.objects }, t.w, t.h, { format: 'jpeg', quality: 0.78, multiplier: size / Math.max(t.w, t.h) }))
    .then((url) => { thumbs.set(t.id, url); return url; });
  queue = job.catch(() => {});
  return job;
}

function lazyThumb(el, t) {
  if (thumbs.has(t.id)) { el.style.backgroundImage = `url(${thumbs.get(t.id)})`; return; }
  const io = new IntersectionObserver((ents) => {
    if (ents.some((e) => e.isIntersecting)) {
      io.disconnect();
      thumbFor(t).then((u) => { el.style.backgroundImage = `url(${u})`; });
    }
  }, { rootMargin: '200px' });
  io.observe(el);
}

// container: onde desenhar; onPick(template); themeId: tema inicial; ratio: formato preferido (aparece primeiro)
export async function templateBrowser(container, { onPick, themeId, ratio } = {}) {
  const spin = h('div', { class: 'spinner' });
  container.appendChild(spin);
  const themes = await loadThemes();
  spin.remove();
  let current = themeId || themes[0].id;
  const chips = h('div', { class: 'theme-chips' });
  const grid = h('div', { class: 'grid tpl-grid' });
  container.append(chips, grid);
  const render = () => {
    chips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c.dataset.id === current));
    grid.innerHTML = '';
    let list = themes.find((t) => t.id === current).templates.slice();
    if (ratio) list.sort((a, b) => Math.abs(a.w / a.h - ratio) - Math.abs(b.w / b.h - ratio));
    for (const t of list) {
      const img = h('div', { class: 'tpl-img', style: { aspectRatio: `${t.w}/${t.h}` } });
      const card = h('button', { class: 'tpl-card', onclick: () => onPick(t) }, img, h('span', {}, `${t.name}`), h('small', {}, formatLabel(t.w, t.h)));
      grid.appendChild(card);
      lazyThumb(img, t);
    }
    const sc = container.closest('.sheet-body, .modal-box');
    if (sc) sc.scrollTop = 0;
  };
  for (const th of themes) {
    const c = h('button', { class: 'chip', 'data-id': th.id }, th.name);
    c.onclick = () => { current = th.id; render(); };
    chips.appendChild(c);
  }
  render();
  setTimeout(() => chips.querySelector('.chip.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }), 50);
}
