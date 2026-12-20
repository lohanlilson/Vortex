import { Rect, Circle, Triangle, Polygon, Path, Line, Group } from 'fabric';

function starPoints(n, outer, inner) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / n) * i - Math.PI / 2;
    pts.push({ x: outer + r * Math.cos(a), y: outer + r * Math.sin(a) });
  }
  return pts;
}

function polyPoints(n, r) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = ((Math.PI * 2) / n) * i - Math.PI / 2;
    pts.push({ x: r + r * Math.cos(a), y: r + r * Math.sin(a) });
  }
  return pts;
}

const HEART = 'M 50 90 C 20 70 0 50 0 28 C 0 12 12 0 27 0 C 37 0 45 6 50 14 C 55 6 63 0 73 0 C 88 0 100 12 100 28 C 100 50 80 70 50 90 Z';
const ARROW = 'M 0 35 L 60 35 L 60 10 L 100 50 L 60 90 L 60 65 L 0 65 Z';
const SPEECH = 'M 10 0 L 90 0 Q 100 0 100 10 L 100 60 Q 100 70 90 70 L 40 70 L 20 90 L 24 70 L 10 70 Q 0 70 0 60 L 0 10 Q 0 0 10 0 Z';
const BADGE = 'M50 0 L61 12 L77 8 L80 24 L95 31 L88 46 L95 61 L80 68 L77 84 L61 80 L50 92 L39 80 L23 84 L20 68 L5 61 L12 46 L5 31 L20 24 L23 8 L39 12 Z';
const BLOB = 'M 60 5 C 85 5 100 25 98 50 C 96 78 75 98 48 96 C 20 94 2 75 3 48 C 4 20 30 5 60 5 Z';

// Cada forma: nome exibido, função que cria o objeto, e o SVG da miniatura.
export const SHAPES = [
  { id: 'rect', name: 'Quadrado', thumb: '<rect x="4" y="4" width="32" height="32"/>', make: (c) => new Rect({ width: 300, height: 300, fill: c }) },
  { id: 'round', name: 'Arredondado', thumb: '<rect x="4" y="4" width="32" height="32" rx="8"/>', make: (c) => new Rect({ width: 300, height: 300, rx: 50, ry: 50, fill: c }) },
  { id: 'circle', name: 'Círculo', thumb: '<circle cx="20" cy="20" r="16"/>', make: (c) => new Circle({ radius: 150, fill: c }) },
  { id: 'triangle', name: 'Triângulo', thumb: '<polygon points="20,4 36,36 4,36"/>', make: (c) => new Triangle({ width: 300, height: 260, fill: c }) },
  { id: 'star', name: 'Estrela', thumb: '<polygon points="20,3 24.5,15 37,15 27,23 31,36 20,28 9,36 13,23 3,15 15.5,15"/>', make: (c) => new Polygon(starPoints(5, 150, 62), { fill: c }) },
  { id: 'pentagon', name: 'Pentágono', thumb: '<polygon points="20,4 36,16 30,35 10,35 4,16"/>', make: (c) => new Polygon(polyPoints(5, 150), { fill: c }) },
  { id: 'hexagon', name: 'Hexágono', thumb: '<polygon points="20,3 35,12 35,28 20,37 5,28 5,12"/>', make: (c) => new Polygon(polyPoints(6, 150), { fill: c }) },
  { id: 'heart', name: 'Coração', thumb: '<path transform="scale(.36) translate(5,12)" d="' + HEART + '"/>', make: (c) => scaled(new Path(HEART, { fill: c }), 3) },
  { id: 'arrow', name: 'Seta', thumb: '<path transform="scale(.36) translate(5,5)" d="' + ARROW + '"/>', make: (c) => scaled(new Path(ARROW, { fill: c }), 3) },
  { id: 'speech', name: 'Balão', thumb: '<path transform="scale(.36) translate(5,8)" d="' + SPEECH + '"/>', make: (c) => scaled(new Path(SPEECH, { fill: c }), 3) },
  { id: 'badge', name: 'Selo', thumb: '<path transform="scale(.38) translate(3,4)" d="' + BADGE + '"/>', make: (c) => scaled(new Path(BADGE, { fill: c }), 3) },
  { id: 'blob', name: 'Orgânica', thumb: '<path transform="scale(.36) translate(5,5)" d="' + BLOB + '"/>', make: (c) => scaled(new Path(BLOB, { fill: c }), 3) },
];

export const LINES = [
  { id: 'line', name: 'Linha', thumb: '<line x1="4" y1="20" x2="36" y2="20" stroke-width="3"/>', make: (c) => new Line([0, 0, 400, 0], { stroke: c, strokeWidth: 8, strokeLineCap: 'round' }) },
  { id: 'dashed', name: 'Tracejada', thumb: '<line x1="4" y1="20" x2="36" y2="20" stroke-width="3" stroke-dasharray="5 4"/>', make: (c) => new Line([0, 0, 400, 0], { stroke: c, strokeWidth: 8, strokeDashArray: [24, 16] }) },
  { id: 'dotted', name: 'Pontilhada', thumb: '<line x1="4" y1="20" x2="36" y2="20" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>', make: (c) => new Line([0, 0, 400, 0], { stroke: c, strokeWidth: 10, strokeDashArray: [1, 22], strokeLineCap: 'round' }) },
  { id: 'arrowline', name: 'Seta fina', thumb: '<path d="M4 20 H34 M27 13 L35 20 L27 27" stroke-width="3" fill="none"/>', make: (c) => arrowLine(c) },
];

function scaled(o, s) {
  o.set({ scaleX: s, scaleY: s });
  return o;
}

function arrowLine(c) {
  const line = new Line([0, 30, 380, 30], { stroke: c, strokeWidth: 8, strokeLineCap: 'round' });
  const head = new Path('M 350 0 L 400 30 L 350 60', { stroke: c, strokeWidth: 8, fill: '', strokeLineCap: 'round', strokeLineJoin: 'round' });
  return new Group([line, head]);
}

// Formas de recorte para fotos (molduras).
export const CLIP_SHAPES = [
  { id: 'none', name: 'Nenhum', thumb: '<rect x="4" y="4" width="32" height="32" fill="none" stroke-dasharray="3 3"/>' },
  { id: 'circle', name: 'Círculo', thumb: '<circle cx="20" cy="20" r="16"/>' },
  { id: 'round', name: 'Arredondado', thumb: '<rect x="4" y="4" width="32" height="32" rx="8"/>' },
  { id: 'heart', name: 'Coração', thumb: SHAPES.find((s) => s.id === 'heart').thumb },
  { id: 'star', name: 'Estrela', thumb: SHAPES.find((s) => s.id === 'star').thumb },
  { id: 'hexagon', name: 'Hexágono', thumb: SHAPES.find((s) => s.id === 'hexagon').thumb },
  { id: 'blob', name: 'Orgânica', thumb: SHAPES.find((s) => s.id === 'blob').thumb },
  { id: 'arch', name: 'Arco', thumb: '<path d="M6 36 V18 A14 14 0 0 1 34 18 V36 Z"/>' },
];

// Cria o clipPath centralizado no objeto, cobrindo largura × altura (coordenadas do objeto).
export function makeClip(id, w, h) {
  const m = Math.min(w, h);
  let clip;
  switch (id) {
    case 'circle': clip = new Circle({ radius: m / 2 }); break;
    case 'round': clip = new Rect({ width: w, height: h, rx: m * 0.12, ry: m * 0.12 }); break;
    case 'heart': clip = fit(new Path(HEART), m); break;
    case 'star': clip = new Polygon(starPoints(5, m / 2, m / 2 * 0.42)); break;
    case 'hexagon': clip = new Polygon(polyPoints(6, m / 2)); break;
    case 'blob': clip = fit(new Path(BLOB), m); break;
    case 'arch': clip = new Path(`M 0 ${h} L 0 ${w / 2} A ${w / 2} ${w / 2} 0 0 1 ${w} ${w / 2} L ${w} ${h} Z`); break;
    default: return null;
  }
  clip.set({ originX: 'center', originY: 'center', left: 0, top: 0 });
  clip.clipShape = id;
  return clip;
}

function fit(path, size) {
  const s = size / Math.max(path.width, path.height);
  path.set({ scaleX: s, scaleY: s });
  return path;
}

export function shapeThumb(inner, filled = true) {
  return `<svg viewBox="0 0 40 40" class="${filled ? 'fill' : 'stroke'}">${inner}</svg>`;
}
