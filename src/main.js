import './styles.css';
import { App } from '@capacitor/app';
import { db, uid } from './db.js';
import { loadCustomFonts } from './fonts.js';
import { PRESET_GROUPS, MAX_SIDE, toPixels } from './presets.js';
import { loadThemes } from './templates.js';
import { templateBrowser, thumbFor } from './templateBrowser.js';
import { renderPage } from './editor.js';
import { EditorScreen } from './ui.js';
import { h, icon, dialog, confirmDialog, promptDialog, toast } from './components.js';
import { isNative } from './platform.js';
import { checkForUpdate } from './updater.js';

const VERSION = __APP_VERSION__;
const root = document.getElementById('app');
let current = null; // EditorScreen ativo
window.vortex = () => current;
window.vortexTest = { loadThemes, renderPage };

function newDesign(w, h, name, page) {
  return {
    id: uid(), name: name || 'Design sem título', w, h,
    pages: [page || { bg: { type: 'solid', color: '#ffffff' }, objects: [] }],
    created: Date.now(), updated: Date.now(), thumb: '',
  };
}

async function save(design) {
  design.updated = Date.now();
  await db.put('designs', JSON.parse(JSON.stringify(design)));
}

function openEditor(design) {
  current = new EditorScreen(root, design, {
    onExit: () => { current = null; home(); },
    onSave: (d) => save(d),
  });
}

async function home() {
  root.innerHTML = '';
  const designs = (await db.getAll('designs')).sort((a, b) => b.updated - a.updated);
  const list = h('div', { class: 'design-grid' });
  const screen = h('div', { class: 'home' },
    h('header', { class: 'home-head' },
      h('div', { class: 'brand', html: `<img src="./logo.svg" alt="" class="brand-logo"><span>Vortex</span>` }),
      h('button', { class: 'icon-btn', onclick: about, html: icon('info'), title: 'Sobre' })),
    h('section', { class: 'hero' },
      h('h1', {}, 'O que vamos criar hoje?'),
      h('button', { class: 'cta', onclick: chooseSize, html: `${icon('plus')}<span>Criar design</span>` })),
    h('section', {},
      h('h2', {}, 'Tamanhos rápidos'),
      h('div', { class: 'quick-row' }, PRESET_GROUPS[0].items.slice(0, 4).concat(PRESET_GROUPS[1].items[0]).map((p) =>
        h('button', { class: 'quick', onclick: () => openEditor(newDesign(p.w, p.h, p.name)) },
          h('div', { class: 'quick-shape', style: { aspectRatio: `${p.w}/${p.h}` } }),
          h('span', {}, p.name))))),
    h('section', {},
      h('h2', {}, 'Modelos por tema'),
      (() => {
        const row = h('div', { class: 'quick-row' });
        loadThemes().then((themes) => { for (const th of themes) {
          const first = th.templates[0];
          const b = h('button', { class: 'quick tpl theme-card' }, h('div', { class: 'quick-img', style: { aspectRatio: `${first.w}/${first.h}` } }), h('span', {}, th.name), h('small', {}, `${th.templates.length} modelos`));
          b.onclick = () => openTemplates(th.id);
          thumbFor(first, 240).then((u) => { b.querySelector('.quick-img').style.backgroundImage = `url(${u})`; });
          row.appendChild(b);
        } });
        return row;
      })()),
    h('section', {},
      h('h2', {}, designs.length ? 'Seus designs' : 'Seus designs aparecerão aqui'),
      list));
  for (const d of designs) {
    const card = h('div', { class: 'design-card' },
      h('div', { class: 'design-thumb', style: { backgroundImage: d.thumb ? `url(${d.thumb})` : '', aspectRatio: `${d.w}/${d.h}` } }),
      h('div', { class: 'design-info' },
        h('div', {}, h('div', { class: 'design-name' }, d.name), h('div', { class: 'design-meta' }, `${d.w}×${d.h} · ${d.pages.length} pág.`)),
        h('button', { class: 'icon-btn small', html: icon('more'), onclick: (e) => { e.stopPropagation(); designMenu(d); } })));
    card.onclick = () => openEditor(d);
    list.appendChild(card);
  }
  root.appendChild(screen);
}

function openTemplates(themeId) {
  const body = h('div', {});
  const overlay = h('div', { class: 'modal full' },
    h('div', { class: 'modal-box size-box' },
      h('div', { class: 'size-head' }, h('h3', {}, 'Modelos'), h('button', { class: 'icon-btn', html: icon('close'), onclick: () => overlay.remove() })),
      body));
  document.body.appendChild(overlay);
  templateBrowser(body, {
    themeId,
    onPick: (t) => {
      overlay.remove();
      openEditor(newDesign(t.w, t.h, t.name, { bg: JSON.parse(JSON.stringify(t.bg)), objects: JSON.parse(JSON.stringify(t.objects)) }));
    },
  });
}

async function designMenu(d) {
  const r = await dialog({ title: d.name, body: '', actions: [
    { label: 'Renomear', value: 'rename' }, { label: 'Duplicar', value: 'dup' }, { label: 'Excluir', value: 'del', danger: true }, { label: 'Fechar', value: null },
  ] });
  if (r === 'rename') {
    const n = await promptDialog('Novo nome', d.name);
    if (n && n.trim()) { d.name = n.trim(); await save(d); home(); }
  } else if (r === 'dup') {
    const c = JSON.parse(JSON.stringify(d));
    c.id = uid(); c.name = `${d.name} (cópia)`; c.created = Date.now();
    await save(c); home();
  } else if (r === 'del') {
    if (await confirmDialog('Excluir design', `Excluir "${d.name}"? Não dá para desfazer.`, 'Excluir', true)) { await db.del('designs', d.id); home(); }
  }
}

function chooseSize() {
  const body = h('div', { class: 'size-picker' });
  for (const g of PRESET_GROUPS) {
    body.append(h('div', { class: 'color-sec' }, g.name));
    body.append(h('div', { class: 'size-list' }, g.items.map((p) => h('button', { class: 'size-item', onclick: () => { overlay.remove(); openEditor(newDesign(p.w, p.h, p.name)); } },
      h('div', { class: 'size-shape', style: { aspectRatio: `${p.w}/${p.h}` } }),
      h('div', {}, h('b', {}, p.name), h('small', {}, `${p.note} · ${p.w}×${p.h}`))))));
  }
  const w = h('input', { type: 'number', inputmode: 'decimal', placeholder: 'Largura', value: '1080' });
  const hh = h('input', { type: 'number', inputmode: 'decimal', placeholder: 'Altura', value: '1080' });
  const unit = h('select', {}, ['px', 'cm', 'mm', 'in'].map((u) => h('option', { value: u }, u)));
  body.append(h('div', { class: 'color-sec' }, 'Tamanho personalizado'),
    h('div', { class: 'custom-size' }, w, h('span', {}, '×'), hh, unit),
    h('p', { class: 'hint' }, 'Em cm/mm/pol o Vortex usa 300 dpi (qualidade de gráfica).'),
    h('button', { class: 'wide-btn primary', onclick: () => {
      const W = toPixels(w.value, unit.value), H = toPixels(hh.value, unit.value);
      if (W < 16 || H < 16) return toast('Tamanho muito pequeno');
      if (W > MAX_SIDE || H > MAX_SIDE) return toast(`Máximo de ${MAX_SIDE}px por lado no celular`);
      overlay.remove();
      openEditor(newDesign(W, H, 'Design personalizado'));
    } }, 'Criar com este tamanho'));
  const overlay = h('div', { class: 'modal', onclick: (e) => { if (e.target === overlay) overlay.remove(); } },
    h('div', { class: 'modal-box size-box' }, h('div', { class: 'size-head' }, h('h3', {}, 'Escolha o tamanho'), h('button', { class: 'icon-btn', html: icon('close'), onclick: () => overlay.remove() })), body));
  document.body.appendChild(overlay);
}

function about() {
  dialog({
    title: `Vortex ${VERSION}`,
    body: h('div', { class: 'about' },
      h('p', {}, 'Editor de design para celular, feito por Lohan Lilson S. Lopes.'),
      h('p', {}, 'Privacidade: o Vortex funciona offline e guarda seus designs só no seu aparelho. Não há cadastro, anúncios nem coleta de dados. A internet só é usada quando você busca imagens no banco de imagens (Openverse).'),
      h('p', {}, 'Créditos: Fabric.js (MIT), ícones Lucide (ISC), fontes Google Fonts/Fontsource (SIL OFL), jsPDF (MIT), qrcode (MIT), Capacitor (MIT). Imagens do banco são Creative Commons de seus autores — confira a licença de cada uma.'),
      h('p', {}, 'Contato: lohanlilson@gmail.com')),
    actions: [{ label: 'Procurar atualizações', value: 'update' }, { label: 'Fechar', primary: true }],
  }).then((r) => { if (r === 'update') checkForUpdate(VERSION, { manual: true }); });
}

function closeTopModal() {
  const m = [...document.querySelectorAll('.modal')].pop();
  if (m && !m.classList.contains('loading')) { m.remove(); return true; }
  return !!m;
}

async function start() {
  await loadCustomFonts().catch(() => {});
  if (isNative) {
    App.addListener('backButton', () => {
      if (closeTopModal()) return;
      if (current) { current.handleBack(); return; }
      App.exitApp();
    });
    App.addListener('pause', () => { if (current) { current.ed.commitPage(); save(current.design); } });
  }
  window.addEventListener('beforeunload', () => { if (current) { current.ed.commitPage(); save(current.design); } });
  home();
  setTimeout(() => checkForUpdate(VERSION), 1500);
}

start();
