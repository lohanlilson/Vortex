// Núcleo do editor: canvas, páginas, histórico, gestos, alinhamento magnético e exportação.
import {
  Canvas, StaticCanvas, Rect, Textbox, FabricImage, Group, ActiveSelection, Gradient,
  Shadow, Point, util, filters, loadSVGFromString, config, FabricObject, IText,
} from 'fabric';
import { ensureFontsForObjects, ensureFont } from './fonts.js';
import { makeClip } from './shapes.js';

config.textureSize = 4096;

export const PROPS = [
  'id', 'name', 'lockedByUser', 'isBgImage', 'clipShape', 'iconName', 'iconColor', 'imgMeta',
  'selectable', 'evented', 'hasControls', 'lockMovementX', 'lockMovementY', 'lockScalingX',
  'lockScalingY', 'lockRotation', 'visible',
];

const MIN_ZOOM = 0.03;
const MAX_ZOOM = 10;

export function bgFill(bg, w, h) {
  if (!bg || bg.type === 'solid') return bg?.color ?? '#ffffff';
  if (bg.type === 'transparent') return 'rgba(0,0,0,0)';
  const a = ((bg.angle ?? 135) - 90) * (Math.PI / 180);
  const cx = w / 2, cy = h / 2;
  const len = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
  return new Gradient({
    type: 'linear',
    gradientUnits: 'pixels',
    coords: { x1: cx - Math.cos(a) * len, y1: cy - Math.sin(a) * len, x2: cx + Math.cos(a) * len, y2: cy + Math.sin(a) * len },
    colorStops: bg.colors.map((c, i) => ({ offset: i / (bg.colors.length - 1), color: c })),
  });
}

export function buildFilters(adj = {}) {
  const f = [];
  const preset = {
    gray: () => new filters.Grayscale(), sepia: () => new filters.Sepia(), vintage: () => new filters.Vintage(),
    kodachrome: () => new filters.Kodachrome(), polaroid: () => new filters.Polaroid(),
    technicolor: () => new filters.Technicolor(), brownie: () => new filters.Brownie(),
    invert: () => new filters.Invert(), bw: () => new filters.BlackWhite(),
  }[adj.preset];
  if (preset) f.push(preset());
  if (adj.brightness) f.push(new filters.Brightness({ brightness: adj.brightness }));
  if (adj.contrast) f.push(new filters.Contrast({ contrast: adj.contrast }));
  if (adj.saturation) f.push(new filters.Saturation({ saturation: adj.saturation }));
  if (adj.vibrance) f.push(new filters.Vibrance({ vibrance: adj.vibrance }));
  if (adj.hue) f.push(new filters.HueRotation({ rotation: adj.hue }));
  if (adj.blur) f.push(new filters.Blur({ blur: adj.blur }));
  if (adj.noise) f.push(new filters.Noise({ noise: adj.noise }));
  if (adj.pixelate) f.push(new filters.Pixelate({ blocksize: adj.pixelate }));
  return f;
}

function restoreObject(o) {
  // No celular o texto é editado pela caixa de edição, não direto na tela (evita teclado deslocando tudo).
  if (o.type === 'textbox') o.editable = false;
  if (o._objects) o._objects.forEach(restoreObject);
  if (o.isBgImage) o.set({ selectable: false, evented: false });
  if (o.type === 'image' || o instanceof FabricImage) {
    const adj = o.imgMeta?.adj;
    if (adj) { o.filters = buildFilters(adj); o.applyFilters(); }
  }
}

// Renderiza uma página isolada (para exportar ou miniatura).
export async function renderPage(page, w, h, { format = 'png', multiplier = 1, quality = 0.95, transparent = false } = {}) {
  const maxPixels = 24e6;
  const m = Math.min(multiplier, Math.sqrt(maxPixels / (w * h)));
  const sc = new StaticCanvas(undefined, { width: w, height: h, enableRetinaScaling: false, renderOnAddRemove: false });
  await ensureFontsForObjects(page.objects || []);
  await sc.loadFromJSON({ objects: page.objects || [] });
  sc.getObjects().forEach(restoreObject);
  if (!(transparent && format === 'png')) {
    const bgRect = new Rect({ left: 0, top: 0, width: w, height: h, fill: bgFill(page.bg, w, h), strokeWidth: 0, selectable: false });
    sc.insertAt(0, bgRect);
  }
  if (format === 'jpeg' && (transparent || page.bg?.type === 'transparent')) sc.backgroundColor = '#ffffff';
  sc.renderAll();
  const url = sc.toDataURL({ format, quality, multiplier: m });
  sc.dispose();
  return url;
}

export class Editor {
  constructor(host, design, { onSelection, onChange, onHistory, onZoom, onTextTap } = {}) {
    this.host = host;
    this.design = design;
    this.W = design.w;
    this.H = design.h;
    this.pageIndex = 0;
    this.cb = { onSelection, onChange, onHistory, onZoom, onTextTap };
    this.history = [];
    this.hIndex = -1;
    this.loading = false;
    this.guides = [];
    this.multiSelect = false;
    this._init();
  }

  _init() {
    this._styleControls();
    const el = document.createElement('canvas');
    this.host.appendChild(el);
    const r = this.host.getBoundingClientRect();
    this.canvas = new Canvas(el, {
      width: r.width, height: r.height, selection: false, preserveObjectStacking: true,
      backgroundColor: '#1b1b26', controlsAboveOverlay: true, stopContextMenu: true, fireRightClick: false,
      enableRetinaScaling: true, targetFindTolerance: 12,
    });
    this.pageRect = new Rect({
      left: 0, top: 0, width: this.W, height: this.H, fill: '#ffffff', strokeWidth: 0,
      selectable: false, evented: false, excludeFromExport: true, isPage: true,
      shadow: new Shadow({ color: 'rgba(0,0,0,0.45)', blur: 30, offsetX: 0, offsetY: 6 }),
    });
    this._bindEvents();
    this._bindGestures();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.host);
  }

  _styleControls() {
    Textbox.ownDefaults.editable = false;
    if (IText.ownDefaults) IText.ownDefaults.editable = false;
    Object.assign(FabricObject.ownDefaults, {
      cornerColor: '#ffffff', cornerStrokeColor: '#8b5cf6', borderColor: '#8b5cf6', cornerStyle: 'circle',
      cornerSize: 20, touchCornerSize: 48, transparentCorners: false, borderScaleFactor: 2, padding: 4,
    });
  }

  // ---------- Páginas ----------
  get page() { return this.design.pages[this.pageIndex]; }

  async loadPage(i, { keepHistory = false } = {}) {
    this.loading = true;
    this.pageIndex = i;
    this.canvas.discardActiveObject();
    this.canvas.clear();
    this.canvas.backgroundColor = '#1b1b26';
    this.pageRect.set({ fill: bgFill(this.page.bg, this.W, this.H) });
    this.canvas.add(this.pageRect);
    await ensureFontsForObjects(this.page.objects || []);
    const objs = await util.enlivenObjects(this.page.objects || []);
    objs.forEach((o) => { restoreObject(o); this.canvas.add(o); });
    this.loading = false;
    this.canvas.requestRenderAll();
    if (!keepHistory) { this.history = [JSON.stringify(this.serializePage())]; this.hIndex = 0; this._emitHistory(); }
    this.cb.onSelection?.(null);
  }

  serializePage() {
    return {
      bg: this.page.bg,
      objects: this.canvas.getObjects().filter((o) => !o.isPage).map((o) => o.toObject(PROPS)),
    };
  }

  commitPage() {
    const p = this.serializePage();
    this.design.pages[this.pageIndex] = p;
    return p;
  }

  async gotoPage(i) {
    this.commitPage();
    await this.loadPage(i);
  }

  async addPage(afterIndex = this.pageIndex, duplicate = false) {
    this.commitPage();
    const src = this.design.pages[afterIndex];
    const page = duplicate ? JSON.parse(JSON.stringify(src)) : { bg: { type: 'solid', color: '#ffffff' }, objects: [] };
    this.design.pages.splice(afterIndex + 1, 0, page);
    await this.loadPage(afterIndex + 1);
    this.changed(false);
  }

  async deletePage(i) {
    if (this.design.pages.length <= 1) return false;
    this.commitPage();
    this.design.pages.splice(i, 1);
    await this.loadPage(Math.min(i, this.design.pages.length - 1));
    this.changed(false);
    return true;
  }

  async movePage(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= this.design.pages.length) return;
    this.commitPage();
    const p = this.design.pages;
    [p[i], p[j]] = [p[j], p[i]];
    await this.loadPage(j);
    this.changed(false);
  }

  setBackground(bg) {
    this.page.bg = bg;
    this.pageRect.set({ fill: bgFill(bg, this.W, this.H) });
    this.canvas.requestRenderAll();
    this.changed();
  }

  async setBackgroundImage(dataUrl, meta) {
    this.removeBackgroundImage(false);
    const img = await FabricImage.fromURL(dataUrl);
    const s = Math.max(this.W / img.width, this.H / img.height);
    img.set({
      scaleX: s, scaleY: s, originX: 'center', originY: 'center', left: this.W / 2, top: this.H / 2,
      selectable: false, evented: false, isBgImage: true, imgMeta: { ...(meta || {}), adj: {} }, name: 'Fundo',
    });
    this.canvas.insertAt(1, img);
    this.canvas.requestRenderAll();
    this.changed();
  }

  removeBackgroundImage(commit = true) {
    this.canvas.getObjects().filter((o) => o.isBgImage).forEach((o) => this.canvas.remove(o));
    if (commit) this.changed();
  }

  getBackgroundImage() {
    return this.canvas.getObjects().find((o) => o.isBgImage) || null;
  }

  // ---------- Histórico ----------
  changed(record = true) {
    if (this.loading) return;
    if (record) {
      clearTimeout(this._hT);
      this._hT = setTimeout(() => this._record(), 120);
    }
    clearTimeout(this._cT);
    this._cT = setTimeout(() => { this.commitPage(); this.cb.onChange?.(this.design); }, 700);
  }

  _record() {
    const snap = JSON.stringify(this.serializePage());
    if (snap === this.history[this.hIndex]) return;
    this.history = this.history.slice(0, this.hIndex + 1);
    this.history.push(snap);
    if (this.history.length > 60) this.history.shift();
    this.hIndex = this.history.length - 1;
    this._emitHistory();
  }

  _emitHistory() {
    this.cb.onHistory?.({ canUndo: this.hIndex > 0, canRedo: this.hIndex < this.history.length - 1 });
  }

  async _applySnapshot(snap) {
    const data = JSON.parse(snap);
    this.page.bg = data.bg;
    this.page.objects = data.objects;
    await this.loadPage(this.pageIndex, { keepHistory: true });
    this._emitHistory();
    this.changed(false);
  }

  async undo() {
    clearTimeout(this._hT);
    this._record();
    if (this.hIndex <= 0) return;
    this.hIndex--;
    await this._applySnapshot(this.history[this.hIndex]);
  }

  async redo() {
    if (this.hIndex >= this.history.length - 1) return;
    this.hIndex++;
    await this._applySnapshot(this.history[this.hIndex]);
  }

  // ---------- Viewport ----------
  resize() {
    const r = this.host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const prev = this._size;
    this.canvas.setDimensions({ width: r.width, height: r.height });
    this._size = { w: r.width, h: r.height };
    // Só reenquadra quando a largura muda (girar a tela); o teclado abrindo não mexe na página.
    if (!prev || Math.abs(prev.w - r.width) > 1) this.fit();
    else this.canvas.requestRenderAll();
  }

  fit() {
    const cw = this.canvas.getWidth();
    const ch = this.canvas.getHeight();
    const pad = 28;
    const z = Math.min((cw - pad * 2) / this.W, (ch - pad * 2) / this.H);
    this.canvas.setViewportTransform([z, 0, 0, z, (cw - this.W * z) / 2, (ch - this.H * z) / 2]);
    this.cb.onZoom?.(z);
  }

  zoomBy(f) {
    const c = new Point(this.canvas.getWidth() / 2, this.canvas.getHeight() / 2);
    const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.canvas.getZoom() * f));
    this.canvas.zoomToPoint(c, z);
    this.cb.onZoom?.(z);
  }

  // ---------- Eventos ----------
  _bindEvents() {
    const c = this.canvas;
    const sel = () => this.cb.onSelection?.(c.getActiveObject() || null);
    c.on('selection:created', sel);
    c.on('selection:updated', sel);
    c.on('selection:cleared', sel);
    c.on('object:modified', () => { this.changed(); sel(); });
    c.on('object:added', () => this.changed());
    c.on('object:removed', () => this.changed());
    c.on('text:changed', () => this.changed());
    c.on('text:editing:exited', () => this.changed());

    c.on('object:moving', (e) => {
      const t = e.target;
      const d = this._down;
      if (d && d.target === t && !d.dragging) {
        const p = e.e ? this.canvas.getViewportPoint(e.e) : null;
        const dist = p ? Math.hypot(p.x - d.p.x, p.y - d.p.y) : 99;
        if (dist < 12) {
          // Toque com tremida do dedo: não move nada.
          t.set({ left: d.left, top: d.top });
          t.setCoords();
          return;
        }
        d.dragging = true;
      }
      this._snap(t);
    });
    c.on('object:scaling', () => { this.guides = []; });
    c.on('mouse:up', (e) => {
      if (this.guides.length) { this.guides = []; c.requestRenderAll(); }
      this._panning = false;
      const d = this._down;
      this._down = null;
      if (!d || d.dragging || this._pinching || this.multiSelect) return;
      const t = e.target;
      // Toque em um texto que já estava selecionado: abre a edição.
      if (t && t === d.target && d.wasSelected && t.type === 'textbox' && !t.lockedByUser) this.cb.onTextTap?.(t);
    });

    c.on('mouse:down:before', () => { this._prevSel = c.getActiveObjects().slice(); });
    c.on('mouse:down', (e) => {
      if (this._pinching) return;
      if (e.target) {
        this._down = {
          target: e.target, p: e.viewportPoint, left: e.target.left, top: e.target.top,
          wasSelected: (this._prevSel || []).includes(e.target), dragging: false,
        };
      }
      if (!e.target) {
        this._panning = true;
        this._last = e.viewportPoint;
        return;
      }
      if (this.multiSelect && e.target) {
        const prev = this._prevSel || [];
        const t = e.target.group && e.target.group.type === 'activeselection' ? null : e.target;
        if (!t) return;
        const list = prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t];
        c.discardActiveObject();
        const usable = list.filter((o) => !o.isBgImage);
        if (usable.length > 1) c.setActiveObject(new ActiveSelection(usable, { canvas: c }));
        else if (usable.length === 1) c.setActiveObject(usable[0]);
        c._currentTransform = null;
        c.requestRenderAll();
        sel();
      }
    });
    c.on('mouse:move', (e) => {
      if (!this._panning || this._pinching) return;
      const p = e.viewportPoint;
      const vpt = c.viewportTransform.slice();
      vpt[4] += p.x - this._last.x;
      vpt[5] += p.y - this._last.y;
      c.setViewportTransform(vpt);
      this._last = p;
    });

    c.on('after:render', ({ ctx }) => this._drawOverlay(ctx));
  }

  _bindGestures() {
    const w = this.canvas.wrapperEl;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const mid = (t) => {
      const r = w.getBoundingClientRect();
      return new Point((t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top);
    };
    w.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        e.stopPropagation();
        this._pinching = true;
        this._panning = false;
        this.canvas._currentTransform = null;
        this._p0 = { d: dist(e.touches), m: mid(e.touches), z: this.canvas.getZoom(), vpt: this.canvas.viewportTransform.slice() };
      }
    }, { capture: true, passive: false });
    w.addEventListener('touchmove', (e) => {
      if (this._pinching && e.touches.length === 2) {
        e.preventDefault();
        e.stopPropagation();
        const p0 = this._p0;
        const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, p0.z * (dist(e.touches) / p0.d)));
        const m = mid(e.touches);
        const sx = (p0.m.x - p0.vpt[4]) / p0.z;
        const sy = (p0.m.y - p0.vpt[5]) / p0.z;
        this.canvas.setViewportTransform([z, 0, 0, z, m.x - sx * z, m.y - sy * z]);
        this.cb.onZoom?.(z);
      }
    }, { capture: true, passive: false });
    const end = (e) => { if (e.touches.length < 2 && this._pinching) { setTimeout(() => { this._pinching = false; }, 50); } };
    w.addEventListener('touchend', end, { capture: true });
    w.addEventListener('touchcancel', end, { capture: true });
    w.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = w.getBoundingClientRect();
      const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.canvas.getZoom() * (e.deltaY > 0 ? 0.9 : 1.1)));
      this.canvas.zoomToPoint(new Point(e.clientX - r.left, e.clientY - r.top), z);
      this.cb.onZoom?.(z);
    }, { passive: false });
  }

  // Escurece a área fora da página e desenha as guias de alinhamento.
  _drawOverlay(ctx) {
    const v = this.canvas.viewportTransform;
    const cw = this.canvas.getWidth(), ch = this.canvas.getHeight();
    ctx.save();
    ctx.setTransform(this.canvas.getRetinaScaling(), 0, 0, this.canvas.getRetinaScaling(), 0, 0);
    ctx.beginPath();
    ctx.rect(0, 0, cw, ch);
    ctx.rect(v[4], v[5], this.W * v[0], this.H * v[3]);
    ctx.fillStyle = 'rgba(27,27,38,0.62)';
    ctx.fill('evenodd');
    if (this.guides.length) {
      ctx.strokeStyle = '#ff3d9a';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      for (const g of this.guides) {
        ctx.beginPath();
        if (g.x !== undefined) { const x = v[4] + g.x * v[0]; ctx.moveTo(x, 0); ctx.lineTo(x, ch); }
        else { const y = v[5] + g.y * v[3]; ctx.moveTo(0, y); ctx.lineTo(cw, y); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _snap(obj) {
    const th = 6 / this.canvas.getZoom();
    const b = obj.getBoundingRect();
    const xs = [0, this.W / 2, this.W];
    const ys = [0, this.H / 2, this.H];
    for (const o of this.canvas.getObjects()) {
      if (o === obj || o.isPage || o.isBgImage || !o.visible || (obj.getObjects && obj.getObjects().includes(o))) continue;
      const r = o.getBoundingRect();
      xs.push(r.left, r.left + r.width / 2, r.left + r.width);
      ys.push(r.top, r.top + r.height / 2, r.top + r.height);
    }
    this.guides = [];
    const best = (edges, targets) => {
      let res = null;
      for (const e of edges) for (const t of targets) {
        const d = t - e;
        if (Math.abs(d) < th && (!res || Math.abs(d) < Math.abs(res.d))) res = { d, t };
      }
      return res;
    };
    const bx = best([b.left, b.left + b.width / 2, b.left + b.width], xs);
    const by = best([b.top, b.top + b.height / 2, b.top + b.height], ys);
    if (bx) { obj.set('left', obj.left + bx.d); this.guides.push({ x: bx.t }); }
    if (by) { obj.set('top', obj.top + by.d); this.guides.push({ y: by.t }); }
    if (bx || by) obj.setCoords();
  }

  // ---------- Adicionar ----------
  get unit() { return Math.min(this.W, this.H) / 1080; }

  place(obj, { scaleToUnit = true, select = true } = {}) {
    if (scaleToUnit) obj.set({ scaleX: (obj.scaleX || 1) * this.unit, scaleY: (obj.scaleY || 1) * this.unit });
    const r = obj.getBoundingRect();
    const maxW = this.W * 0.85, maxH = this.H * 0.85;
    if (r.width > maxW || r.height > maxH) {
      const s = Math.min(maxW / r.width, maxH / r.height);
      obj.set({ scaleX: obj.scaleX * s, scaleY: obj.scaleY * s });
    }
    obj.setCoords();
    const r2 = obj.getBoundingRect();
    obj.set({ left: obj.left + (this.W / 2 - (r2.left + r2.width / 2)), top: obj.top + (this.H / 2 - (r2.top + r2.height / 2)) });
    obj.setCoords();
    this.canvas.add(obj);
    if (select) this.canvas.setActiveObject(obj);
    this.canvas.requestRenderAll();
    return obj;
  }

  async addText(kind = 'body', text) {
    const spec = {
      title: { text: 'Adicione um título', fontSize: 110, fontWeight: 'bold', fontFamily: 'Montserrat' },
      subtitle: { text: 'Adicione um subtítulo', fontSize: 66, fontWeight: 'bold', fontFamily: 'Poppins' },
      body: { text: 'Adicione um texto', fontSize: 44, fontWeight: 'normal', fontFamily: 'Poppins' },
      small: { text: 'texto pequeno', fontSize: 30, fontWeight: 'normal', fontFamily: 'Inter' },
    }[kind] || {};
    if (text) spec.text = text;
    await ensureFont(spec.fontFamily, spec.fontWeight);
    const t = new Textbox(spec.text, {
      ...spec, fill: '#111111', textAlign: 'center', width: Math.min(900, spec.text.length * spec.fontSize * 0.62), splitByGrapheme: false, editable: false,
    });
    return this.place(t);
  }

  async addCombo(lines) {
    const objs = [];
    let y = 0;
    for (const l of lines) {
      await ensureFont(l.fontFamily, l.fontWeight);
      const t = new Textbox(l.text, { fill: '#111111', textAlign: 'center', width: 900, left: 0, top: y, editable: false, ...l });
      y += t.height + 10;
      objs.push(t);
    }
    return this.place(new Group(objs));
  }

  async addImage(dataUrl, meta = {}) {
    const img = await FabricImage.fromURL(dataUrl);
    img.set({ imgMeta: { ...meta, adj: {}, origW: img.width, origH: img.height } });
    const s = Math.min((this.W * 0.7) / img.width, (this.H * 0.7) / img.height);
    img.set({ scaleX: s, scaleY: s });
    return this.place(img, { scaleToUnit: false });
  }

  async replaceImage(img, dataUrl, meta = {}) {
    const dispW = img.getScaledWidth();
    const dispH = img.getScaledHeight();
    await img.setSrc(dataUrl);
    img.set({ cropX: 0, cropY: 0, width: img.getElement().naturalWidth || img.width, height: img.getElement().naturalHeight || img.height });
    const s = Math.max(dispW / img.width, dispH / img.height);
    img.set({ scaleX: s, scaleY: s, imgMeta: { ...meta, adj: img.imgMeta?.adj || {}, origW: img.width, origH: img.height } });
    if (img.clipShape) img.clipPath = makeClip(img.clipShape, img.width, img.height);
    img.filters = buildFilters(img.imgMeta.adj);
    img.applyFilters();
    img.setCoords();
    this.canvas.requestRenderAll();
    this.changed();
  }

  async addSvg(svgString, extra = {}) {
    const { objects, options } = await loadSVGFromString(svgString);
    const g = util.groupSVGElements(objects.filter(Boolean), options);
    g.set(extra);
    return this.place(g, { scaleToUnit: false });
  }

  // ---------- Edição ----------
  active() { return this.canvas.getActiveObject(); }

  update(props, obj = this.active(), commit = true) {
    if (!obj) return;
    const apply = (o) => {
      if (o.type === 'activeselection') o.getObjects().forEach(apply);
      else o.set(props);
    };
    apply(obj);
    obj.setCoords?.();
    this.canvas.requestRenderAll();
    if (commit) this.changed();
  }

  // Recolore textos, formas, ícones e grupos (inclusive dentro de grupos).
  recolor(color, obj = this.active(), commit = true) {
    if (!obj) return;
    const walk = (o) => {
      if (o.type === 'activeselection' || (o.type === 'group' && !o.iconName)) { o.getObjects().forEach(walk); return; }
      if (o.iconName) {
        o.iconColor = color;
        o.getObjects().forEach((c) => { if (c.stroke) c.set('stroke', color); if (c.fill && c.fill !== 'none' && c.fill !== '') c.set('fill', color); });
        o.dirty = true;
        return;
      }
      if (o.type === 'line' || (o.type === 'path' && (!o.fill || o.fill === ''))) o.set('stroke', color);
      else o.set('fill', color);
    };
    walk(obj);
    this.canvas.requestRenderAll();
    if (commit) this.changed();
  }

  remove() {
    const objs = this.canvas.getActiveObjects();
    if (!objs.length) return;
    this.canvas.discardActiveObject();
    objs.forEach((o) => this.canvas.remove(o));
    this.canvas.requestRenderAll();
  }

  async duplicate() {
    const a = this.active();
    if (!a) return;
    const off = 30 * this.unit;
    if (a.type === 'activeselection') {
      const clones = [];
      for (const o of a.getObjects()) {
        const c = await o.clone(PROPS);
        const m = o.calcTransformMatrix();
        const d = util.qrDecompose(m);
        c.set({ left: d.translateX + off, top: d.translateY + off, originX: 'center', originY: 'center', angle: d.angle, scaleX: d.scaleX, scaleY: d.scaleY });
        clones.push(c);
      }
      this.canvas.discardActiveObject();
      clones.forEach((c) => this.canvas.add(c));
      this.canvas.setActiveObject(new ActiveSelection(clones, { canvas: this.canvas }));
    } else {
      const c = await a.clone(PROPS);
      c.set({ left: a.left + off, top: a.top + off });
      if (c.lockedByUser) this.setLock(false, c, false);
      this.canvas.add(c);
      this.canvas.setActiveObject(c);
    }
    this.canvas.requestRenderAll();
  }

  setLock(lock, obj = this.active(), commit = true) {
    if (!obj) return;
    const props = {
      lockedByUser: lock, lockMovementX: lock, lockMovementY: lock, lockScalingX: lock, lockScalingY: lock,
      lockRotation: lock, hasControls: !lock,
    };
    obj.set(props);
    this.canvas.requestRenderAll();
    if (commit) this.changed();
  }

  layer(action) {
    const a = this.active();
    if (!a) return;
    const c = this.canvas;
    const objs = a.type === 'activeselection' ? a.getObjects() : [a];
    const minIndex = c.getObjects().filter((o) => o.isPage || o.isBgImage).length;
    for (const o of objs) {
      const i = c.getObjects().indexOf(o);
      if (action === 'up') c.moveObjectTo(o, Math.min(c.getObjects().length - 1, i + 1));
      if (action === 'down') c.moveObjectTo(o, Math.max(minIndex, i - 1));
      if (action === 'top') c.bringObjectToFront(o);
      if (action === 'bottom') c.moveObjectTo(o, minIndex);
    }
    c.requestRenderAll();
    this.changed();
  }

  moveLayerTo(obj, index) {
    const c = this.canvas;
    const minIndex = c.getObjects().filter((o) => o.isPage || o.isBgImage).length;
    c.moveObjectTo(obj, Math.max(minIndex, Math.min(c.getObjects().length - 1, index)));
    c.requestRenderAll();
    this.changed();
  }

  alignToPage(where) {
    const a = this.active();
    if (!a) return;
    const r = a.getBoundingRect();
    let dx = 0, dy = 0;
    if (where === 'left') dx = -r.left;
    if (where === 'centerH') dx = this.W / 2 - (r.left + r.width / 2);
    if (where === 'right') dx = this.W - (r.left + r.width);
    if (where === 'top') dy = -r.top;
    if (where === 'middle') dy = this.H / 2 - (r.top + r.height / 2);
    if (where === 'bottom') dy = this.H - (r.top + r.height);
    a.set({ left: a.left + dx, top: a.top + dy });
    a.setCoords();
    this.canvas.requestRenderAll();
    this.changed();
  }

  alignSelection(where) {
    const a = this.active();
    if (!a || a.type !== 'activeselection') return this.alignToPage(where);
    const objs = a.getObjects();
    const sel = a;
    this.canvas.discardActiveObject();
    const rects = objs.map((o) => ({ o, r: o.getBoundingRect() }));
    const minL = Math.min(...rects.map((x) => x.r.left));
    const maxR = Math.max(...rects.map((x) => x.r.left + x.r.width));
    const minT = Math.min(...rects.map((x) => x.r.top));
    const maxB = Math.max(...rects.map((x) => x.r.top + x.r.height));
    if (where === 'distH' || where === 'distV') {
      const h = where === 'distH';
      const sorted = rects.sort((p, q) => (h ? p.r.left - q.r.left : p.r.top - q.r.top));
      const total = sorted.reduce((s, x) => s + (h ? x.r.width : x.r.height), 0);
      const gap = ((h ? maxR - minL : maxB - minT) - total) / Math.max(1, sorted.length - 1);
      let pos = h ? minL : minT;
      for (const { o, r } of sorted) {
        if (h) o.set('left', o.left + (pos - r.left)); else o.set('top', o.top + (pos - r.top));
        o.setCoords();
        pos += (h ? r.width : r.height) + gap;
      }
    } else {
      for (const { o, r } of rects) {
        let dx = 0, dy = 0;
        if (where === 'left') dx = minL - r.left;
        if (where === 'centerH') dx = (minL + maxR) / 2 - (r.left + r.width / 2);
        if (where === 'right') dx = maxR - (r.left + r.width);
        if (where === 'top') dy = minT - r.top;
        if (where === 'middle') dy = (minT + maxB) / 2 - (r.top + r.height / 2);
        if (where === 'bottom') dy = maxB - (r.top + r.height);
        o.set({ left: o.left + dx, top: o.top + dy });
        o.setCoords();
      }
    }
    this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas }));
    void sel;
    this.canvas.requestRenderAll();
    this.changed();
  }

  group() {
    const a = this.active();
    if (!a || a.type !== 'activeselection') return;
    const objs = a.getObjects().slice();
    this.canvas.discardActiveObject();
    objs.forEach((o) => this.canvas.remove(o));
    const g = new Group(objs);
    this.canvas.add(g);
    this.canvas.setActiveObject(g);
    this.canvas.requestRenderAll();
  }

  ungroup() {
    const g = this.active();
    if (!g || g.type !== 'group') return;
    const index = this.canvas.getObjects().indexOf(g);
    this.canvas.discardActiveObject();
    const items = g.removeAll();
    this.canvas.remove(g);
    items.forEach((o, k) => { o.setCoords(); this.canvas.insertAt(index + k, o); });
    this.canvas.setActiveObject(new ActiveSelection(items, { canvas: this.canvas }));
    this.canvas.requestRenderAll();
  }

  flip(axis) {
    const a = this.active();
    if (!a) return;
    a.set(axis === 'x' ? { flipX: !a.flipX } : { flipY: !a.flipY });
    this.canvas.requestRenderAll();
    this.changed();
  }

  rotate(deg, absolute = false) {
    const a = this.active();
    if (!a) return;
    a.rotate(absolute ? deg : ((a.angle || 0) + deg) % 360);
    a.setCoords();
    this.canvas.requestRenderAll();
    this.changed();
  }

  setClip(img, shape) {
    img.clipShape = shape === 'none' ? undefined : shape;
    img.clipPath = shape === 'none' ? undefined : makeClip(shape, img.width, img.height);
    img.dirty = true;
    this.canvas.requestRenderAll();
    this.changed();
  }

  setCrop(img, { l, r, t, b }) {
    const ow = img.imgMeta?.origW || img.width;
    const oh = img.imgMeta?.origH || img.height;
    const prevW = img.getScaledWidth();
    const s = img.scaleX;
    const cropX = ow * l, cropY = oh * t;
    const width = Math.max(10, ow * (1 - l - r));
    const height = Math.max(10, oh * (1 - t - b));
    img.set({ cropX, cropY, width, height });
    img.imgMeta = { ...img.imgMeta, crop: { l, r, t, b } };
    if (img.clipShape) img.clipPath = makeClip(img.clipShape, width, height);
    void prevW; void s;
    img.setCoords();
    img.dirty = true;
    this.canvas.requestRenderAll();
  }

  setAdjust(img, adj, commit = false) {
    img.imgMeta = { ...img.imgMeta, adj };
    img.filters = buildFilters(adj);
    img.applyFilters();
    this.canvas.requestRenderAll();
    if (commit) this.changed();
  }

  // Cores usadas no design, para a paleta rápida.
  documentColors() {
    const set = new Set();
    const walk = (o) => {
      if (o.isPage) return;
      for (const k of ['fill', 'stroke']) if (typeof o[k] === 'string' && o[k] && o[k] !== 'none' && !o[k].startsWith('rgba(0,0,0,0')) set.add(o[k].toLowerCase());
      if (o.iconColor) set.add(o.iconColor.toLowerCase());
      if (o._objects) o._objects.forEach(walk);
    };
    this.canvas.getObjects().forEach(walk);
    if (this.page.bg?.color) set.add(this.page.bg.color.toLowerCase());
    return [...set].slice(0, 16);
  }

  toggleVisible(o) {
    o.visible = !o.visible;
    if (!o.visible && this.active() === o) this.canvas.discardActiveObject();
    this.canvas.requestRenderAll();
    this.changed();
  }

  layers() {
    return this.canvas.getObjects().filter((o) => !o.isPage && !o.isBgImage).slice().reverse();
  }

  selectAll() {
    const objs = this.canvas.getObjects().filter((o) => !o.isPage && !o.isBgImage && o.visible && !o.lockedByUser);
    this.canvas.discardActiveObject();
    if (objs.length > 1) this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas }));
    else if (objs.length === 1) this.canvas.setActiveObject(objs[0]);
    this.canvas.requestRenderAll();
  }

  select(o) {
    if (o.isBgImage) return;
    this.canvas.setActiveObject(o);
    this.canvas.requestRenderAll();
  }

  async thumbnail() {
    this.commitPage();
    const m = 360 / Math.max(this.W, this.H);
    return renderPage(this.design.pages[0], this.W, this.H, { format: 'jpeg', quality: 0.8, multiplier: m });
  }

  dispose() {
    this.ro?.disconnect();
    this.canvas.dispose();
  }
}
