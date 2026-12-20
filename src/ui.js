// Tela do editor: barras, painéis e ações contextuais.
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { Editor, renderPage, PROPS } from './editor.js';
import {
  h, icon, btn, initSheet, openSheet, closeSheet, slider, seg, colorGrid, toast, confirmDialog,
  promptDialog, loading, dialog,
} from './components.js';
import { allFonts, addCustomFont, ensureFont, isCustomFont, removeCustomFont } from './fonts.js';
import { SHAPES, LINES, CLIP_SHAPES, shapeThumb } from './shapes.js';
import { loadIcons, searchIcons, iconSvg, iconObject } from './icons.js';
import { TEMPLATES } from './templates.js';
import {
  pickFile, blobToDataUrl, downscaleDataUrl, fetchAsDataUrl, saveFiles, shareFiles,
  dataUrlToBase64, safeName,
} from './platform.js';
import { db, uid } from './db.js';

const GRADIENTS = [
  ['#8b5cf6', '#22d3ee'], ['#ff3d77', '#ff9a3d'], ['#00c6ff', '#0072ff'], ['#f7971e', '#ffd200'],
  ['#11998e', '#38ef7d'], ['#fc466b', '#3f5efb'], ['#141e30', '#243b55'], ['#ee9ca7', '#ffdde1'],
  ['#fdf6ec', '#f3dcc8'], ['#120a2e', '#3b0f6b'], ['#0f2027', '#2c5364'], ['#ffecd2', '#fcb69f'],
];

export class EditorScreen {
  constructor(root, design, { onExit, onSave }) {
    this.root = root;
    this.design = design;
    this.onExit = onExit;
    this.onSave = onSave;
    this.build();
  }

  async build() {
    this.root.innerHTML = '';
    this.el = h('div', { class: 'editor' });
    this.titleEl = h('button', { class: 'title', onclick: () => this.rename() }, this.design.name);
    this.undoBtn = h('button', { class: 'icon-btn', onclick: () => this.ed.undo(), html: icon('undo'), disabled: true });
    this.redoBtn = h('button', { class: 'icon-btn', onclick: () => this.ed.redo(), html: icon('redo'), disabled: true });
    this.pageLbl = h('button', { class: 'page-lbl', onclick: () => this.panelPages() });
    const top = h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', onclick: () => this.exit(), html: icon('back') }),
      this.titleEl,
      h('div', { class: 'spacer' }),
      this.undoBtn, this.redoBtn,
      h('button', { class: 'export-btn', onclick: () => this.panelExport(), html: `${icon('download')}<span>Exportar</span>` }));

    this.stage = h('div', { class: 'stage' });
    this.zoomLbl = h('button', { class: 'zoom-lbl', onclick: () => this.ed.fit() });
    this.multiBtn = h('button', { class: 'float-btn', onclick: () => this.toggleMulti(), html: icon('multi'), title: 'Seleção múltipla' });
    const floats = h('div', { class: 'floats' }, this.pageLbl, this.zoomLbl, this.multiBtn);
    this.ctxbar = h('div', { class: 'ctxbar hidden' });
    const tools = h('nav', { class: 'toolbar' },
      btn('template', 'Modelos', () => this.panelTemplates()),
      btn('text', 'Texto', () => this.panelText()),
      btn('shapes', 'Elementos', () => this.panelElements()),
      btn('photo', 'Fotos', () => this.panelPhotos()),
      btn('bg', 'Fundo', () => this.panelBackground()),
      btn('pages', 'Páginas', () => this.panelPages()),
      btn('layers', 'Camadas', () => this.panelLayers()));

    const wrap = h('div', { class: 'stage-wrap' }, this.stage, floats);
    this.el.append(top, wrap, this.ctxbar, tools);
    this.root.appendChild(this.el);
    initSheet(wrap);

    this.ed = new Editor(this.stage, this.design, {
      onSelection: (o) => this.onSelection(o),
      onChange: (d) => this.onSave(d, false),
      onHistory: ({ canUndo, canRedo }) => { this.undoBtn.disabled = !canUndo; this.redoBtn.disabled = !canRedo; },
      onZoom: (z) => { this.zoomLbl.textContent = `${Math.round(z * 100)}%`; },
      onTextTap: () => this.editText(),
    });
    await this.ed.loadPage(0);
    this.ed.resize();
    this.updatePageLbl();
  }

  updatePageLbl() {
    this.pageLbl.textContent = `${this.ed.pageIndex + 1}/${this.design.pages.length}`;
  }

  async exit() {
    closeSheet();
    this.ed.commitPage();
    const l = loading('Salvando…');
    try {
      this.design.thumb = await this.ed.thumbnail();
      await this.onSave(this.design, true);
    } finally { l.close(); }
    this.ed.dispose();
    this.onExit();
  }

  async rename() {
    const n = await promptDialog('Nome do design', this.design.name);
    if (n && n.trim()) {
      this.design.name = n.trim();
      this.titleEl.textContent = this.design.name;
      this.onSave(this.design, false);
    }
  }

  toggleMulti() {
    this.ed.multiSelect = !this.ed.multiSelect;
    this.multiBtn.classList.toggle('on', this.ed.multiSelect);
    toast(this.ed.multiSelect ? 'Seleção múltipla: toque nos elementos para juntar' : 'Seleção múltipla desligada');
  }

  // ---------- Barra contextual ----------
  onSelection(o) {
    this.sel = o;
    const bar = this.ctxbar;
    bar.innerHTML = '';
    if (!o) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    const b = (i, l, f, cls) => bar.appendChild(btn(i, l, f, cls));
    const type = o.type;
    if (o.lockedByUser) {
      b('unlock', 'Desbloquear', () => { this.ed.setLock(false); this.onSelection(o); });
      b('copy', 'Duplicar', () => this.ed.duplicate());
      return;
    }
    if (type === 'activeselection') {
      b('group', 'Agrupar', () => this.ed.group());
      b('position', 'Alinhar', () => this.panelAlignSelection());
      b('color', 'Cor', () => this.panelColor('fill'));
      b('opacity', 'Transparência', () => this.panelOpacity());
      b('copy', 'Duplicar', () => this.ed.duplicate());
      b('trash', 'Apagar', () => this.ed.remove(), 'danger');
      return;
    }
    if (type === 'textbox') {
      b('edit', 'Editar', () => this.editText());
      b('font', 'Fonte', () => this.panelFont());
      b('size', 'Tamanho', () => this.panelFontSize());
      b('color', 'Cor', () => this.panelColor('fill'));
      b('bold', 'Estilo', () => this.panelTextStyle());
      b('spacing', 'Espaçamento', () => this.panelSpacing());
      b('effects', 'Efeitos', () => this.panelTextEffects());
    } else if (type === 'image') {
      b('replace', 'Substituir', () => this.replaceImage());
      b('adjust', 'Ajustes', () => this.panelAdjust());
      b('filter', 'Filtros', () => this.panelFilters());
      b('crop', 'Cortar', () => this.panelCrop());
      b('frame', 'Forma', () => this.panelClip());
      b('stroke', 'Borda', () => this.panelStroke());
      b('wallpaper', 'Virar fundo', () => this.imageToBackground());
    } else if (type === 'group' && !o.iconName) {
      b('ungroup', 'Desagrupar', () => this.ed.ungroup());
      b('color', 'Cor', () => this.panelColor('fill'));
    } else if (type === 'line' || (o.iconName)) {
      b('color', 'Cor', () => this.panelColor(o.iconName ? 'icon' : 'stroke'));
      if (type === 'line') b('stroke', 'Espessura', () => this.panelLine());
    } else {
      b('color', 'Cor', () => this.panelColor('fill'));
      b('stroke', 'Borda', () => this.panelStroke());
      if (type === 'rect') b('frame', 'Cantos', () => this.panelCorners());
    }
    b('opacity', 'Transparência', () => this.panelOpacity());
    b('position', 'Posição', () => this.panelPosition());
    b('rotate', 'Girar', () => this.panelRotate());
    b('effects', 'Sombra', () => this.panelShadow(), type === 'textbox' ? 'hidden' : '');
    b('copy', 'Duplicar', () => this.ed.duplicate());
    b('lock', 'Bloquear', () => { this.ed.setLock(true); this.onSelection(o); });
    b('trash', 'Apagar', () => this.ed.remove(), 'danger');
  }

  // ---------- Modelos ----------
  panelTemplates() {
    openSheet('Modelos', (body) => {
      body.appendChild(h('p', { class: 'hint' }, 'O modelo é aplicado na página atual e ajustado ao tamanho do seu design.'));
      const grid = h('div', { class: 'grid tpl-grid' });
      body.appendChild(grid);
      for (const t of TEMPLATES) {
        const card = h('button', { class: 'tpl-card' }, h('div', { class: 'tpl-img' }), h('span', {}, `${t.name} · ${t.w}×${t.h}`));
        grid.appendChild(card);
        renderPage({ bg: t.bg, objects: t.objects }, t.w, t.h, { format: 'jpeg', quality: 0.8, multiplier: 240 / Math.max(t.w, t.h) })
          .then((url) => { card.querySelector('.tpl-img').style.backgroundImage = `url(${url})`; });
        card.onclick = () => this.applyTemplate(t);
      }
    }, { tall: true });
  }

  async applyTemplate(t) {
    const hasContent = this.ed.canvas.getObjects().some((o) => !o.isPage);
    if (hasContent && !(await confirmDialog('Aplicar modelo', 'O conteúdo da página atual será substituído. Continuar?', 'Aplicar'))) return;
    const s = Math.min(this.ed.W / t.w, this.ed.H / t.h);
    const ox = (this.ed.W - t.w * s) / 2, oy = (this.ed.H - t.h * s) / 2;
    const objects = JSON.parse(JSON.stringify(t.objects)).map((o) => ({
      ...o, left: o.left * s + ox, top: o.top * s + oy, scaleX: (o.scaleX || 1) * s, scaleY: (o.scaleY || 1) * s,
    }));
    this.design.pages[this.ed.pageIndex] = { bg: JSON.parse(JSON.stringify(t.bg)), objects };
    await this.ed.loadPage(this.ed.pageIndex, { keepHistory: true });
    this.ed.changed();
    closeSheet();
  }

  // ---------- Texto ----------
  panelText() {
    openSheet('Texto', (body) => {
      body.append(
        h('button', { class: 'text-add t1', onclick: () => { this.ed.addText('title'); closeSheet(); } }, 'Adicionar título'),
        h('button', { class: 'text-add t2', onclick: () => { this.ed.addText('subtitle'); closeSheet(); } }, 'Adicionar subtítulo'),
        h('button', { class: 'text-add t3', onclick: () => { this.ed.addText('body'); closeSheet(); } }, 'Adicionar corpo de texto'),
        h('div', { class: 'color-sec' }, 'Combinações'),
      );
      const combos = [
        [{ text: 'GRANDE', fontFamily: 'Anton', fontSize: 160 }, { text: 'inauguração', fontFamily: 'Great Vibes', fontSize: 110, fill: '#8b5cf6' }],
        [{ text: 'Oferta especial', fontFamily: 'Playfair Display', fontWeight: 'bold', fontSize: 100 }, { text: 'SOMENTE HOJE', fontFamily: 'Montserrat', fontSize: 44, charSpacing: 300 }],
        [{ text: 'BLACK', fontFamily: 'Bebas Neue', fontSize: 190 }, { text: 'FRIDAY', fontFamily: 'Bebas Neue', fontSize: 190, fill: '#ff3d77' }],
        [{ text: 'Feliz', fontFamily: 'Pacifico', fontSize: 120, fill: '#ff914d' }, { text: 'ANIVERSÁRIO', fontFamily: 'Montserrat', fontWeight: 'bold', fontSize: 70 }],
      ];
      const grid = h('div', { class: 'grid combo-grid' });
      for (const c of combos) {
        const card = h('button', { class: 'combo' }, ...c.map((l) => h('div', {
          style: { fontFamily: `"${l.fontFamily}"`, fontWeight: l.fontWeight === 'bold' ? 700 : 400, fontSize: `${Math.max(12, l.fontSize / 6)}px`, color: l.fill || '#fff', letterSpacing: l.charSpacing ? `${l.charSpacing / 1000}em` : '', lineHeight: 1.05 },
        }, l.text)));
        card.onclick = () => { this.ed.addCombo(c); closeSheet(); };
        grid.appendChild(card);
      }
      body.appendChild(grid);
    });
  }

  async editText() {
    const o = this.sel;
    if (!o || o.type !== 'textbox') return;
    const v = await promptDialog('Editar texto', o.text, { multiline: true });
    if (v !== null) { this.ed.update({ text: v }, o); }
  }

  panelFont() {
    const o = this.sel;
    openSheet('Fonte', (body) => {
      const list = h('div', { class: 'font-list' });
      const render = () => {
        list.innerHTML = '';
        for (const f of allFonts()) {
          const row = h('div', { class: `font-row ${o.fontFamily === f ? 'on' : ''}` },
            h('button', { class: 'font-name', style: { fontFamily: `"${f}"` }, onclick: async () => {
              await ensureFont(f, o.fontWeight, o.fontStyle);
              this.ed.update({ fontFamily: f }, o);
              o.initDimensions?.();
              this.ed.canvas.requestRenderAll();
              render();
            } }, f),
            isCustomFont(f) ? h('button', { class: 'icon-btn small', html: icon('trash'), onclick: async () => {
              if (await confirmDialog('Remover fonte', `Remover "${f}" do Vortex?`, 'Remover', true)) { await removeCustomFont(f); render(); }
            } }) : null);
          list.appendChild(row);
        }
      };
      render();
      body.append(
        h('button', { class: 'wide-btn', html: `${icon('upload')} Adicionar fonte do celular (.ttf / .otf)`, onclick: async () => {
          const [file] = await pickFile('.ttf,.otf,.woff,.woff2,font/*,application/octet-stream');
          if (!file) return;
          try { const name = await addCustomFont(file); toast(`Fonte "${name}" adicionada`); render(); }
          catch { toast('Não foi possível ler essa fonte'); }
        } }),
        list);
    }, { tall: true });
  }

  panelFontSize() {
    const o = this.sel;
    openSheet('Tamanho', (body) => {
      const max = Math.round(Math.max(this.ed.W, this.ed.H) / 3);
      const eff = () => Math.round(o.fontSize * (o.scaleY || 1));
      body.append(slider('Tamanho da fonte', {
        min: 8, max, value: eff(),
        onInput: (v) => { o.set({ fontSize: v / (o.scaleY || 1) }); this.ed.canvas.requestRenderAll(); },
        onChange: () => this.ed.changed(),
      }));
      const quick = h('div', { class: 'chips' });
      for (const v of [24, 36, 48, 64, 80, 100, 140, 200]) {
        quick.appendChild(h('button', { class: 'chip', onclick: () => { o.set({ fontSize: (v * this.ed.unit) / (o.scaleY || 1) }); this.ed.canvas.requestRenderAll(); this.ed.changed(); this.panelFontSize(); } }, String(Math.round(v * this.ed.unit))));
      }
      body.appendChild(quick);
    });
  }

  panelTextStyle() {
    const o = this.sel;
    openSheet('Estilo do texto', (body) => {
      const toggle = (key, on, off, ic, label) => {
        const b = h('button', { class: `toggle ${o[key] === on ? 'on' : ''}`, html: `${icon(ic)}<span>${label}</span>` });
        b.onclick = async () => {
          const v = o[key] === on ? off : on;
          if (key === 'fontWeight' || key === 'fontStyle') await ensureFont(o.fontFamily, key === 'fontWeight' ? v : o.fontWeight, key === 'fontStyle' ? v : o.fontStyle);
          this.ed.update({ [key]: v }, o);
          b.classList.toggle('on', v === on);
        };
        return b;
      };
      body.append(
        h('div', { class: 'row-btns' },
          toggle('fontWeight', 'bold', 'normal', 'bold', 'Negrito'),
          toggle('fontStyle', 'italic', 'normal', 'italic', 'Itálico'),
          toggle('underline', true, false, 'underline', 'Sublinhado'),
          toggle('linethrough', true, false, 'text', 'Riscado')),
        h('div', { class: 'color-sec' }, 'Alinhamento'),
        seg([
          { value: 'left', icon: 'alignL', label: 'Esquerda' }, { value: 'center', icon: 'alignC', label: 'Centro' },
          { value: 'right', icon: 'alignR', label: 'Direita' }, { value: 'justify', icon: 'alignJ', label: 'Justificado' },
        ], o.textAlign, (v) => this.ed.update({ textAlign: v }, o)),
        h('div', { class: 'color-sec' }, 'Maiúsculas'),
        h('div', { class: 'row-btns' },
          h('button', { class: 'toggle', onclick: () => this.ed.update({ text: o.text.toUpperCase() }, o) }, 'AA'),
          h('button', { class: 'toggle', onclick: () => this.ed.update({ text: o.text.toLowerCase() }, o) }, 'aa'),
          h('button', { class: 'toggle', onclick: () => this.ed.update({ text: o.text.toLowerCase().replace(/(^|\s|\n)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) }, o) }, 'Aa')),
      );
    });
  }

  panelSpacing() {
    const o = this.sel;
    openSheet('Espaçamento', (body) => {
      body.append(
        slider('Entre letras', { min: -200, max: 1200, step: 10, value: o.charSpacing || 0, onInput: (v) => this.ed.update({ charSpacing: v }, o, false), onChange: () => this.ed.changed() }),
        slider('Entre linhas', { min: 0.6, max: 3, step: 0.05, value: o.lineHeight || 1.16, format: (v) => v.toFixed(2), onInput: (v) => this.ed.update({ lineHeight: v }, o, false), onChange: () => this.ed.changed() }),
        slider('Largura da caixa', { min: 50, max: Math.round(this.ed.W * 1.5), step: 5, value: Math.round(o.width), onInput: (v) => this.ed.update({ width: v }, o, false), onChange: () => this.ed.changed() }),
      );
    });
  }

  panelTextEffects() {
    const o = this.sel;
    openSheet('Efeitos de texto', (body) => {
      const u = this.ed.unit;
      const presets = [
        { name: 'Nenhum', apply: () => ({ shadow: null, stroke: null, strokeWidth: 0, textBackgroundColor: '', backgroundColor: '' }) },
        { name: 'Sombra', apply: () => ({ shadow: { color: 'rgba(0,0,0,0.45)', blur: 12 * u, offsetX: 6 * u, offsetY: 6 * u }, stroke: null, strokeWidth: 0 }) },
        { name: 'Elevação', apply: () => ({ shadow: { color: 'rgba(0,0,0,0.35)', blur: 40 * u, offsetX: 0, offsetY: 14 * u } }) },
        { name: 'Neon', apply: () => ({ shadow: { color: o.fill, blur: 30 * u, offsetX: 0, offsetY: 0 }, stroke: null, strokeWidth: 0 }) },
        { name: 'Contorno', apply: () => ({ stroke: '#000000', strokeWidth: Math.max(1, 3 * u), paintFirst: 'stroke', shadow: null }) },
        { name: 'Vazado', apply: () => ({ stroke: typeof o.fill === 'string' ? o.fill : '#000', strokeWidth: Math.max(1, 3 * u), fill: 'rgba(0,0,0,0)', paintFirst: 'fill', shadow: null }) },
        { name: 'Eco', apply: () => ({ shadow: { color: 'rgba(139,92,246,0.7)', blur: 0, offsetX: 10 * u, offsetY: 10 * u } }) },
        { name: 'Fundo', apply: () => ({ backgroundColor: '#ffde59', padding: 10 * u }) },
        { name: 'Marca-texto', apply: () => ({ textBackgroundColor: '#ffde59' }) },
      ];
      const grid = h('div', { class: 'chips' });
      for (const p of presets) grid.appendChild(h('button', { class: 'chip', onclick: () => this.ed.update(p.apply(), o) }, p.name));
      body.append(grid,
        h('div', { class: 'color-sec' }, 'Contorno'),
        slider('Espessura do contorno', { min: 0, max: Math.round(20 * u) || 20, step: 0.5, value: o.strokeWidth || 0, onInput: (v) => this.ed.update({ strokeWidth: v, stroke: o.stroke || '#000000', paintFirst: 'stroke' }, o, false), onChange: () => this.ed.changed() }),
        h('button', { class: 'wide-btn', html: `${icon('color')} Cor do contorno`, onclick: () => this.panelColor('stroke') }),
        h('button', { class: 'wide-btn', html: `${icon('color')} Cor do fundo do texto`, onclick: () => this.panelColor('backgroundColor') }),
        h('button', { class: 'wide-btn', html: `${icon('effects')} Ajustar sombra`, onclick: () => this.panelShadow() }));
    });
  }

  // ---------- Cores e aparência ----------
  panelColor(key) {
    const o = this.sel;
    if (!o) return;
    const current = key === 'icon' ? o.iconColor : (typeof o[key] === 'string' ? o[key] : '#000000');
    openSheet(key === 'stroke' ? 'Cor da borda' : key === 'backgroundColor' ? 'Cor de fundo' : 'Cor', (body) => {
      body.appendChild(colorGrid(current, this.ed.documentColors(), (c, commit) => {
        if (key === 'fill' || key === 'icon') this.ed.recolor(c, o, commit);
        else this.ed.update({ [key]: c || '' }, o, commit);
      }, { allowNone: key === 'backgroundColor' || key === 'stroke' }));
    });
  }

  panelOpacity() {
    const o = this.sel;
    openSheet('Transparência', (body) => {
      body.appendChild(slider('Opacidade', {
        min: 0, max: 100, value: Math.round((o.opacity ?? 1) * 100), format: (v) => `${v}%`,
        onInput: (v) => this.ed.update({ opacity: v / 100 }, o, false), onChange: () => this.ed.changed(),
      }));
    });
  }

  panelStroke() {
    const o = this.sel;
    openSheet('Borda', (body) => {
      const max = Math.round(60 * this.ed.unit / (o.scaleX || 1)) || 60;
      body.append(
        slider('Espessura', { min: 0, max, step: 0.5, value: o.strokeWidth || 0, onInput: (v) => this.ed.update({ strokeWidth: v, stroke: o.stroke || '#000000', strokeUniform: true }, o, false), onChange: () => this.ed.changed() }),
        h('div', { class: 'color-sec' }, 'Estilo'),
        seg([{ value: 'solid', label: 'Contínua' }, { value: 'dash', label: 'Tracejada' }, { value: 'dot', label: 'Pontilhada' }],
          !o.strokeDashArray ? 'solid' : o.strokeDashArray[0] > 2 ? 'dash' : 'dot',
          (v) => { const w = Math.max(1, o.strokeWidth || 1); this.ed.update({ strokeDashArray: v === 'solid' ? null : v === 'dash' ? [w * 3, w * 2] : [1, w * 2], strokeLineCap: v === 'dot' ? 'round' : 'butt' }, o); }),
        h('div', { class: 'color-sec' }, 'Cor'),
        colorGrid(o.stroke, this.ed.documentColors(), (c, commit) => this.ed.update({ stroke: c, strokeWidth: o.strokeWidth || Math.max(2, 6 * this.ed.unit / (o.scaleX || 1)), strokeUniform: true }, o, commit)));
    });
  }

  panelLine() {
    const o = this.sel;
    openSheet('Linha', (body) => {
      body.append(
        slider('Espessura', { min: 1, max: 80, value: o.strokeWidth || 4, onInput: (v) => this.ed.update({ strokeWidth: v }, o, false), onChange: () => this.ed.changed() }),
        seg([{ value: 'solid', label: 'Contínua' }, { value: 'dash', label: 'Tracejada' }, { value: 'dot', label: 'Pontilhada' }],
          !o.strokeDashArray ? 'solid' : o.strokeDashArray[0] > 2 ? 'dash' : 'dot',
          (v) => { const w = o.strokeWidth || 4; this.ed.update({ strokeDashArray: v === 'solid' ? null : v === 'dash' ? [w * 3, w * 2] : [1, w * 2.2], strokeLineCap: 'round' }, o); }));
    });
  }

  panelCorners() {
    const o = this.sel;
    openSheet('Cantos arredondados', (body) => {
      body.appendChild(slider('Raio', { min: 0, max: Math.round(Math.min(o.width, o.height) / 2), value: o.rx || 0, onInput: (v) => this.ed.update({ rx: v, ry: v }, o, false), onChange: () => this.ed.changed() }));
    });
  }

  panelShadow() {
    const o = this.sel;
    const u = this.ed.unit / ((o.scaleX || 1));
    const sh = o.shadow || { color: 'rgba(0,0,0,0.4)', blur: 0, offsetX: 0, offsetY: 0 };
    const state = { blur: sh.blur || 0, x: sh.offsetX || 0, y: sh.offsetY || 0, color: sh.color || 'rgba(0,0,0,0.4)' };
    const apply = (commit) => this.ed.update({ shadow: state.blur || state.x || state.y ? { color: state.color, blur: state.blur, offsetX: state.x, offsetY: state.y } : null }, o, commit);
    openSheet('Sombra', (body) => {
      const m = Math.round(80 * u) || 80;
      body.append(
        slider('Desfoque', { min: 0, max: m, value: state.blur, onInput: (v) => { state.blur = v; apply(false); }, onChange: () => this.ed.changed() }),
        slider('Horizontal', { min: -m, max: m, value: state.x, onInput: (v) => { state.x = v; apply(false); }, onChange: () => this.ed.changed() }),
        slider('Vertical', { min: -m, max: m, value: state.y, onInput: (v) => { state.y = v; apply(false); }, onChange: () => this.ed.changed() }),
        h('div', { class: 'color-sec' }, 'Cor da sombra'),
        h('div', { class: 'chips' }, ...[['Preta', 'rgba(0,0,0,0.45)'], ['Suave', 'rgba(0,0,0,0.2)'], ['Branca', 'rgba(255,255,255,0.8)'], ['Roxa', 'rgba(139,92,246,0.7)'], ['Ciano', 'rgba(34,211,238,0.7)']]
          .map(([n, c]) => h('button', { class: 'chip', onclick: () => { state.color = c; if (!state.blur && !state.x && !state.y) { state.y = Math.round(8 * u); state.blur = Math.round(16 * u); } apply(true); } }, n))),
        h('button', { class: 'wide-btn', onclick: () => { state.blur = state.x = state.y = 0; apply(true); this.panelShadow(); } }, 'Remover sombra'));
    });
  }

  panelPosition() {
    openSheet('Posição', (body) => {
      body.append(
        h('div', { class: 'color-sec' }, 'Ordem'),
        h('div', { class: 'row-btns' },
          h('button', { class: 'toggle', onclick: () => this.ed.layer('up') }, 'Avançar'),
          h('button', { class: 'toggle', onclick: () => this.ed.layer('down') }, 'Recuar'),
          h('button', { class: 'toggle', onclick: () => this.ed.layer('top') }, 'Para a frente'),
          h('button', { class: 'toggle', onclick: () => this.ed.layer('bottom') }, 'Para trás')),
        h('div', { class: 'color-sec' }, 'Alinhar à página'),
        this.alignButtons((w) => this.ed.alignToPage(w)));
    });
  }

  panelAlignSelection() {
    openSheet('Alinhar elementos', (body) => {
      body.append(
        h('div', { class: 'color-sec' }, 'Entre si'),
        this.alignButtons((w) => this.ed.alignSelection(w)),
        h('div', { class: 'row-btns' },
          h('button', { class: 'toggle', onclick: () => this.ed.alignSelection('distH') }, 'Distribuir na horizontal'),
          h('button', { class: 'toggle', onclick: () => this.ed.alignSelection('distV') }, 'Distribuir na vertical')),
        h('div', { class: 'color-sec' }, 'À página'),
        this.alignButtons((w) => this.ed.alignToPage(w)));
    });
  }

  alignButtons(fn) {
    const items = [['left', 'Esquerda'], ['centerH', 'Centro'], ['right', 'Direita'], ['top', 'Topo'], ['middle', 'Meio'], ['bottom', 'Base']];
    return h('div', { class: 'grid3' }, items.map(([k, l]) => h('button', { class: 'toggle', onclick: () => fn(k) }, l)));
  }

  panelRotate() {
    const o = this.sel;
    openSheet('Girar e espelhar', (body) => {
      body.append(
        slider('Ângulo', { min: 0, max: 359, value: Math.round(o.angle || 0), format: (v) => `${v}°`, onInput: (v) => { o.rotate(v); o.setCoords(); this.ed.canvas.requestRenderAll(); }, onChange: () => this.ed.changed() }),
        h('div', { class: 'row-btns' },
          h('button', { class: 'toggle', html: `${icon('rotate')}<span>90°</span>`, onclick: () => { this.ed.rotate(90); this.panelRotate(); } }),
          h('button', { class: 'toggle', html: `${icon('flipH')}<span>Espelhar ↔</span>`, onclick: () => this.ed.flip('x') }),
          h('button', { class: 'toggle', html: `${icon('flipV')}<span>Espelhar ↕</span>`, onclick: () => this.ed.flip('y') })));
    });
  }

  // ---------- Elementos ----------
  panelElements() {
    openSheet('Elementos', (body) => {
      const color = '#8b5cf6';
      const add = (make) => { this.ed.place(make(color)); closeSheet(); };
      body.append(h('div', { class: 'color-sec' }, 'Formas'));
      body.append(h('div', { class: 'grid shape-grid' }, SHAPES.map((s) => h('button', { class: 'shape-btn', title: s.name, onclick: () => add(s.make), html: shapeThumb(s.thumb) }))));
      body.append(h('div', { class: 'color-sec' }, 'Linhas'));
      body.append(h('div', { class: 'grid shape-grid' }, LINES.map((s) => h('button', { class: 'shape-btn', title: s.name, onclick: () => add((c) => s.make('#111111')), html: shapeThumb(s.thumb, false) }))));
      body.append(h('div', { class: 'color-sec' }, 'Mais'));
      body.append(h('div', { class: 'row-btns' },
        h('button', { class: 'toggle', html: `${icon('qr')}<span>QR Code</span>`, onclick: () => this.addQr() }),
        h('button', { class: 'toggle', html: `${icon('frame')}<span>Molduras de foto</span>`, onclick: () => toast('Adicione uma foto e use "Forma" para recortar em círculo, coração, estrela…', 3800) })));
      body.append(h('div', { class: 'color-sec' }, 'Ícones'));
      const search = h('input', { type: 'search', placeholder: 'Buscar ícones (ex.: casa, telefone, coração)', class: 'search' });
      const grid = h('div', { class: 'grid icon-grid' }, h('div', { class: 'spinner' }));
      body.append(search, grid);
      loadIcons().then((list) => {
        const render = () => {
          grid.innerHTML = '';
          for (const i of searchIcons(list, search.value)) {
            grid.appendChild(h('button', { class: 'icon-cell', title: i.name, html: iconSvg(i.body), onclick: async () => {
              const g = await iconObject(i, '#111111');
              this.ed.place(g, { scaleToUnit: false });
              closeSheet();
            } }));
          }
          if (!grid.children.length) grid.appendChild(h('p', { class: 'hint' }, 'Nenhum ícone encontrado. Tente em inglês (ex.: house, phone).'));
        };
        let t;
        search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 200); });
        render();
      });
    }, { tall: true });
  }

  async addQr() {
    const text = await promptDialog('QR Code', 'https://', { placeholder: 'Link, telefone, chave PIX, texto…' });
    if (!text) return;
    const svg = await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } });
    const g = await this.ed.addSvg(svg, { name: 'QR Code' });
    const target = Math.min(this.ed.W, this.ed.H) * 0.35;
    const s = target / g.width;
    g.set({ scaleX: s, scaleY: s });
    this.ed.alignToPage('centerH');
    this.ed.alignToPage('middle');
    closeSheet();
  }

  // ---------- Fotos ----------
  panelPhotos(mode = 'add') {
    const target = mode === 'replace' ? this.sel : null;
    const use = async (dataUrl, meta) => {
      const l = loading('Carregando imagem…');
      try {
        const small = await downscaleDataUrl(dataUrl);
        if (mode === 'replace' && target) await this.ed.replaceImage(target, small, meta);
        else if (mode === 'bg') await this.ed.setBackgroundImage(small, meta);
        else await this.ed.addImage(small, meta);
        closeSheet();
      } catch (e) { console.error(e); toast('Não foi possível usar essa imagem'); }
      finally { l.close(); }
    };
    openSheet(mode === 'replace' ? 'Substituir imagem' : mode === 'bg' ? 'Imagem de fundo' : 'Fotos', (body) => {
      const tabs = h('div', { class: 'tabs' });
      const content = h('div', { class: 'tab-content' });
      body.append(tabs, content);
      const showUploads = async () => {
        content.innerHTML = '';
        content.appendChild(h('button', { class: 'wide-btn primary', html: `${icon('upload')} Escolher do celular`, onclick: async () => {
          const files = await pickFile('image/*', true);
          for (const f of files) {
            const url = await blobToDataUrl(f);
            const small = await downscaleDataUrl(url);
            const thumb = await downscaleDataUrl(url, 300);
            await db.put('uploads', { id: uid(), data: small, thumb, name: f.name, created: Date.now() });
          }
          if (files.length === 1) { const all = await db.getAll('uploads'); const last = all.sort((a, b) => b.created - a.created)[0]; use(last.data, { source: 'upload' }); }
          else showUploads();
        } }));
        const ups = (await db.getAll('uploads')).sort((a, b) => b.created - a.created);
        if (!ups.length) content.appendChild(h('p', { class: 'hint' }, 'Suas imagens enviadas ficam guardadas aqui para reutilizar.'));
        const grid = h('div', { class: 'grid photo-grid' });
        for (const u of ups) {
          const cell = h('div', { class: 'photo-cell', style: { backgroundImage: `url(${u.thumb})` } },
            h('button', { class: 'cell-del', html: icon('trash'), onclick: async (e) => { e.stopPropagation(); if (await confirmDialog('Remover', 'Remover esta imagem dos seus uploads?', 'Remover', true)) { await db.del('uploads', u.id); showUploads(); } } }));
          cell.onclick = () => use(u.data, { source: 'upload' });
          grid.appendChild(cell);
        }
        content.appendChild(grid);
      };
      const showSearch = () => {
        content.innerHTML = '';
        const input = h('input', { type: 'search', class: 'search', placeholder: 'Buscar fotos gratuitas (ex.: praia, café, casa)' });
        const grid = h('div', { class: 'grid photo-grid' });
        const note = h('p', { class: 'hint' }, 'Imagens com licença livre (Creative Commons) via Openverse. Confira os créditos antes de usar comercialmente.');
        content.append(input, note, grid);
        const run = async () => {
          const q = input.value.trim();
          if (!q) return;
          grid.innerHTML = '';
          grid.appendChild(h('div', { class: 'spinner' }));
          try {
            const res = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=40&license_type=commercial&mature=false`);
            const data = await res.json();
            grid.innerHTML = '';
            for (const r of data.results || []) {
              const cell = h('div', { class: 'photo-cell', style: { backgroundImage: `url(${r.thumbnail})` } });
              cell.onclick = async () => {
                const l = loading('Baixando imagem…');
                let url;
                try { url = await fetchAsDataUrl(r.url); }
                catch { try { url = await fetchAsDataUrl(r.thumbnail); } catch { url = null; } }
                l.close();
                if (!url) { toast('Não foi possível baixar essa imagem'); return; }
                use(url, { source: 'openverse', title: r.title, creator: r.creator, license: `${(r.license || '').toUpperCase()} ${r.license_version || ''}`.trim(), link: r.foreign_landing_url });
              };
              grid.appendChild(cell);
            }
            if (!grid.children.length) grid.appendChild(h('p', { class: 'hint' }, 'Nada encontrado. Tente outra palavra (em inglês costuma trazer mais resultados).'));
          } catch {
            grid.innerHTML = '';
            grid.appendChild(h('p', { class: 'hint' }, 'Sem conexão com a internet.'));
          }
        };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { input.blur(); run(); } });
        input.addEventListener('search', run);
        setTimeout(() => input.focus(), 100);
      };
      const tab = (label, fn) => {
        const b = h('button', { class: 'tab' }, label);
        b.onclick = () => { tabs.querySelectorAll('.tab').forEach((x) => x.classList.remove('on')); b.classList.add('on'); fn(); };
        tabs.appendChild(b);
        return b;
      };
      tab('Meus uploads', showUploads).click();
      tab('Banco de imagens', showSearch);
    }, { tall: true });
  }

  replaceImage() { this.panelPhotos('replace'); }

  async imageToBackground() {
    const o = this.sel;
    const src = o.getSrc();
    const meta = { ...(o.imgMeta || {}) };
    this.ed.canvas.remove(o);
    await this.ed.setBackgroundImage(src, meta);
    toast('Imagem definida como fundo');
  }

  panelAdjust() {
    const o = this.sel;
    const adj = { ...(o.imgMeta?.adj || {}) };
    const s = (label, key, min, max, step = 0.01) => slider(label, {
      min, max, step, value: adj[key] || 0, format: (v) => (step < 1 ? Math.round(v * 100) : v),
      onInput: (v) => { adj[key] = v; this.ed.setAdjust(o, { ...adj }); }, onChange: () => this.ed.changed(),
    });
    openSheet('Ajustes', (body) => {
      body.append(
        s('Brilho', 'brightness', -0.6, 0.6), s('Contraste', 'contrast', -0.6, 0.6), s('Saturação', 'saturation', -1, 1),
        s('Vivacidade', 'vibrance', -1, 1), s('Matiz', 'hue', -1, 1), s('Desfoque', 'blur', 0, 0.6),
        s('Granulado', 'noise', 0, 300, 5), s('Pixelado', 'pixelate', 0, 40, 1),
        h('button', { class: 'wide-btn', onclick: () => { this.ed.setAdjust(o, { preset: adj.preset }, true); this.panelAdjust(); } }, 'Redefinir ajustes'));
    });
  }

  panelFilters() {
    const o = this.sel;
    const list = [
      ['', 'Original'], ['gray', 'P&B'], ['bw', 'Alto contraste'], ['sepia', 'Sépia'], ['vintage', 'Vintage'],
      ['kodachrome', 'Kodachrome'], ['polaroid', 'Polaroid'], ['technicolor', 'Technicolor'], ['brownie', 'Retrô'], ['invert', 'Negativo'],
    ];
    openSheet('Filtros', (body) => {
      const grid = h('div', { class: 'chips' });
      for (const [k, n] of list) {
        grid.appendChild(h('button', { class: `chip ${(o.imgMeta?.adj?.preset || '') === k ? 'on' : ''}`, onclick: () => {
          this.ed.setAdjust(o, { ...(o.imgMeta?.adj || {}), preset: k || undefined }, true);
          this.panelFilters();
        } }, n));
      }
      body.appendChild(grid);
    });
  }

  panelCrop() {
    const o = this.sel;
    const c = { l: 0, r: 0, t: 0, b: 0, ...(o.imgMeta?.crop || {}) };
    const s = (label, key) => slider(label, {
      min: 0, max: 0.9, step: 0.01, value: c[key], format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => { c[key] = Math.min(v, 0.95 - (key === 'l' ? c.r : key === 'r' ? c.l : key === 't' ? c.b : c.t)); this.ed.setCrop(o, c); },
      onChange: () => this.ed.changed(),
    });
    openSheet('Cortar', (body) => {
      body.append(s('Esquerda', 'l'), s('Direita', 'r'), s('Topo', 't'), s('Base', 'b'),
        h('button', { class: 'wide-btn', onclick: () => { this.ed.setCrop(o, { l: 0, r: 0, t: 0, b: 0 }); this.ed.changed(); this.panelCrop(); } }, 'Sem corte'));
    });
  }

  panelClip() {
    const o = this.sel;
    openSheet('Recortar em forma', (body) => {
      body.appendChild(h('div', { class: 'grid shape-grid' }, CLIP_SHAPES.map((s) => h('button', {
        class: `shape-btn ${(o.clipShape || 'none') === s.id ? 'on' : ''}`, title: s.name,
        onclick: () => { this.ed.setClip(o, s.id); this.panelClip(); }, html: shapeThumb(s.thumb, s.id !== 'none'),
      }))));
      if (o.imgMeta?.source === 'openverse') {
        body.appendChild(h('p', { class: 'hint' }, `Crédito: "${o.imgMeta.title || 'Sem título'}" por ${o.imgMeta.creator || 'autor desconhecido'} — ${o.imgMeta.license}`));
      }
    });
  }

  // ---------- Fundo ----------
  panelBackground() {
    openSheet('Fundo', (body) => {
      const bg = this.ed.page.bg || {};
      body.append(
        h('div', { class: 'row-btns' },
          h('button', { class: 'toggle', html: `${icon('photo')}<span>Imagem de fundo</span>`, onclick: () => this.panelPhotos('bg') }),
          this.ed.getBackgroundImage() ? h('button', { class: 'toggle', html: `${icon('adjust')}<span>Ajustar imagem</span>`, onclick: () => { this.sel = this.ed.getBackgroundImage(); this.panelAdjust(); } }) : null,
          this.ed.getBackgroundImage() ? h('button', { class: 'toggle danger', html: `${icon('trash')}<span>Tirar imagem</span>`, onclick: () => { this.ed.removeBackgroundImage(); this.panelBackground(); } }) : null,
          h('button', { class: 'toggle', onclick: () => this.ed.setBackground({ type: 'transparent' }) }, 'Transparente')),
        h('div', { class: 'color-sec' }, 'Degradês'),
        h('div', { class: 'sw-row' }, GRADIENTS.map((g) => h('button', {
          class: 'sw grad', style: { background: `linear-gradient(135deg, ${g[0]}, ${g[1]})` },
          onclick: () => this.ed.setBackground({ type: 'gradient', colors: g, angle: bg.angle || 135 }),
        }))),
        slider('Ângulo do degradê', { min: 0, max: 360, step: 5, value: bg.angle ?? 135, format: (v) => `${v}°`, onInput: (v) => {
          const b = this.ed.page.bg;
          if (b?.type === 'gradient') { b.angle = v; this.ed.setBackground({ ...b }); }
        } }),
        colorGrid(bg.color, this.ed.documentColors(), (c) => this.ed.setBackground({ type: 'solid', color: c })));
    }, { tall: true });
  }

  // ---------- Páginas ----------
  panelPages() {
    openSheet('Páginas', (body) => {
      this.ed.commitPage();
      const grid = h('div', { class: 'grid page-grid' });
      this.design.pages.forEach((p, i) => {
        const card = h('div', { class: `page-card ${i === this.ed.pageIndex ? 'on' : ''}` },
          h('div', { class: 'page-thumb', style: { aspectRatio: `${this.ed.W}/${this.ed.H}` } }),
          h('div', { class: 'page-actions' },
            h('span', {}, String(i + 1)),
            h('button', { class: 'icon-btn small', html: icon('up'), title: 'Mover antes', onclick: async (e) => { e.stopPropagation(); await this.ed.movePage(i, -1); this.updatePageLbl(); this.panelPages(); } }),
            h('button', { class: 'icon-btn small', html: icon('down'), title: 'Mover depois', onclick: async (e) => { e.stopPropagation(); await this.ed.movePage(i, 1); this.updatePageLbl(); this.panelPages(); } }),
            h('button', { class: 'icon-btn small', html: icon('copy'), title: 'Duplicar', onclick: async (e) => { e.stopPropagation(); await this.ed.addPage(i, true); this.updatePageLbl(); this.panelPages(); } }),
            h('button', { class: 'icon-btn small', html: icon('trash'), title: 'Excluir', onclick: async (e) => {
              e.stopPropagation();
              if (this.design.pages.length <= 1) return toast('O design precisa ter pelo menos uma página');
              if (await confirmDialog('Excluir página', `Excluir a página ${i + 1}?`, 'Excluir', true)) { await this.ed.deletePage(i); this.updatePageLbl(); this.panelPages(); }
            } })));
        card.onclick = async () => { await this.ed.gotoPage(i); this.updatePageLbl(); closeSheet(); };
        grid.appendChild(card);
        renderPage(p, this.ed.W, this.ed.H, { format: 'jpeg', quality: 0.7, multiplier: 200 / Math.max(this.ed.W, this.ed.H) })
          .then((url) => { card.querySelector('.page-thumb').style.backgroundImage = `url(${url})`; });
      });
      body.append(grid, h('button', { class: 'wide-btn primary', html: `${icon('plus')} Nova página`, onclick: async () => { await this.ed.addPage(this.design.pages.length - 1); this.updatePageLbl(); closeSheet(); } }));
    }, { tall: true });
  }

  // ---------- Camadas ----------
  panelLayers() {
    openSheet('Camadas', (body) => {
      const list = h('div', { class: 'layer-list' });
      const render = () => {
        list.innerHTML = '';
        const layers = this.ed.layers();
        if (!layers.length) list.appendChild(h('p', { class: 'hint' }, 'A página ainda está vazia.'));
        const total = this.ed.canvas.getObjects().length;
        layers.forEach((o) => {
          const name = o.name || ({ textbox: (o.text || '').slice(0, 28) || 'Texto', image: 'Imagem', group: o.iconName ? `Ícone ${o.iconName}` : 'Grupo', rect: 'Retângulo', circle: 'Círculo', triangle: 'Triângulo', polygon: 'Polígono', path: 'Forma', line: 'Linha' }[o.type] || o.type);
          const active = this.ed.canvas.getActiveObjects().includes(o);
          const row = h('div', { class: `layer-row ${active ? 'on' : ''} ${o.visible ? '' : 'faded'}` },
            h('button', { class: 'layer-name', onclick: () => { this.ed.select(o); render(); } }, name),
            h('button', { class: 'icon-btn small', html: icon(o.visible ? 'eye' : 'eyeOff'), onclick: () => { this.ed.toggleVisible(o); render(); } }),
            h('button', { class: 'icon-btn small', html: icon(o.lockedByUser ? 'lock' : 'unlock'), onclick: () => { this.ed.setLock(!o.lockedByUser, o); render(); } }),
            h('button', { class: 'icon-btn small', html: icon('up'), onclick: () => { const i = this.ed.canvas.getObjects().indexOf(o); if (i < total - 1) this.ed.moveLayerTo(o, i + 1); render(); } }),
            h('button', { class: 'icon-btn small', html: icon('down'), onclick: () => { const i = this.ed.canvas.getObjects().indexOf(o); this.ed.moveLayerTo(o, i - 1); render(); } }));
          list.appendChild(row);
        });
        const bgImg = this.ed.getBackgroundImage();
        if (bgImg) list.appendChild(h('div', { class: 'layer-row faded' }, h('span', { class: 'layer-name' }, 'Imagem de fundo (em Fundo)')));
      };
      render();
      body.append(h('button', { class: 'wide-btn', html: `${icon('multi')} Selecionar tudo`, onclick: () => { this.ed.selectAll(); closeSheet(); } }), list);
    }, { tall: true });
  }

  // ---------- Exportar ----------
  panelExport() {
    this.ed.canvas.discardActiveObject();
    this.ed.canvas.requestRenderAll();
    const st = { format: 'png', scale: 1, pages: 'all', transparent: false, quality: 0.92 };
    openSheet('Exportar', (body) => {
      const multi = this.design.pages.length > 1;
      body.append(
        h('div', { class: 'color-sec' }, 'Formato'),
        seg([{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPG' }, { value: 'pdf', label: 'PDF' }], st.format, (v) => { st.format = v; }),
        h('div', { class: 'color-sec' }, 'Tamanho'),
        seg([{ value: 0.5, label: '0,5×' }, { value: 1, label: `1× (${this.ed.W}×${this.ed.H})` }, { value: 2, label: '2×' }], st.scale, (v) => { st.scale = v; }),
        multi ? h('div', { class: 'color-sec' }, 'Páginas') : null,
        multi ? seg([{ value: 'all', label: 'Todas' }, { value: 'current', label: `Só a ${this.ed.pageIndex + 1}` }], st.pages, (v) => { st.pages = v; }) : null,
        h('label', { class: 'check' }, (() => { const c = h('input', { type: 'checkbox' }); c.onchange = () => { st.transparent = c.checked; }; return c; })(), ' Fundo transparente (só PNG)'),
        h('div', { class: 'row-btns big' },
          h('button', { class: 'wide-btn primary', html: `${icon('download')} Salvar no celular`, onclick: () => this.doExport(st, 'save') }),
          h('button', { class: 'wide-btn', html: `${icon('share')} Compartilhar`, onclick: () => this.doExport(st, 'share') })),
        h('p', { class: 'hint' }, 'Os arquivos salvos ficam em Documentos › Vortex.'));
      [...body.childNodes].forEach((n) => { if (n.nodeType === 3 && n.textContent === 'null') n.remove(); });
    });
  }

  async doExport(st, action) {
    const l = loading('Gerando arquivo…');
    try {
      this.ed.commitPage();
      const idx = st.pages === 'current' ? [this.ed.pageIndex] : this.design.pages.map((_, i) => i);
      const base = safeName(this.design.name);
      const W = this.ed.W, H = this.ed.H;
      const files = [];
      if (st.format === 'pdf') {
        const pdf = new jsPDF({ orientation: W > H ? 'landscape' : 'portrait', unit: 'pt', format: [W * 0.75, H * 0.75], compress: true });
        for (let k = 0; k < idx.length; k++) {
          l.set(`Página ${k + 1} de ${idx.length}…`);
          const url = await renderPage(this.design.pages[idx[k]], W, H, { format: 'jpeg', quality: 0.95, multiplier: st.scale });
          if (k > 0) pdf.addPage([W * 0.75, H * 0.75], W > H ? 'landscape' : 'portrait');
          pdf.addImage(url, 'JPEG', 0, 0, W * 0.75, H * 0.75, undefined, 'FAST');
        }
        files.push({ name: `${base}.pdf`, mime: 'application/pdf', base64: dataUrlToBase64(pdf.output('datauristring')) });
      } else {
        for (let k = 0; k < idx.length; k++) {
          l.set(`Página ${k + 1} de ${idx.length}…`);
          const url = await renderPage(this.design.pages[idx[k]], W, H, { format: st.format, quality: st.quality, multiplier: st.scale, transparent: st.transparent });
          const ext = st.format === 'jpeg' ? 'jpg' : 'png';
          files.push({ name: idx.length > 1 ? `${base} - ${idx[k] + 1}.${ext}` : `${base}.${ext}`, mime: `image/${st.format}`, base64: dataUrlToBase64(url) });
        }
      }
      l.close();
      if (action === 'save') {
        const where = await saveFiles(files);
        toast(`Salvo em ${where}`);
      } else {
        await shareFiles(files, this.design.name);
      }
      closeSheet();
    } catch (e) {
      console.error(e);
      l.close();
      if (action === 'save') {
        const r = await dialog({ title: 'Não foi possível salvar', body: 'Quer compartilhar o arquivo e escolher onde guardar (Drive, WhatsApp, Arquivos…)?', actions: [{ label: 'Cancelar', value: false }, { label: 'Compartilhar', value: true, primary: true }] });
        if (r) this.doExport(st, 'share');
      } else if (!String(e?.message || '').toLowerCase().includes('cancel')) {
        toast('Erro ao exportar');
      }
    }
  }

  handleBack() {
    if (closeSheet()) return true;
    if (this.ed.canvas.getActiveObject()) { this.ed.canvas.discardActiveObject(); this.ed.canvas.requestRenderAll(); return true; }
    this.exit();
    return true;
  }
}

export { PROPS };
