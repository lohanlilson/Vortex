// Fontes embutidas (licença SIL OFL) — só o subconjunto latino, que cobre o português.
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-400-italic.css';
import '@fontsource/inter/latin-700-italic.css';
import '@fontsource/montserrat/latin-400.css';
import '@fontsource/montserrat/latin-700.css';
import '@fontsource/montserrat/latin-400-italic.css';
import '@fontsource/montserrat/latin-700-italic.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/poppins/latin-400-italic.css';
import '@fontsource/poppins/latin-700-italic.css';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-700.css';
import '@fontsource/roboto/latin-400-italic.css';
import '@fontsource/roboto/latin-700-italic.css';
import '@fontsource/lato/latin-400.css';
import '@fontsource/lato/latin-700.css';
import '@fontsource/lato/latin-400-italic.css';
import '@fontsource/lato/latin-700-italic.css';
import '@fontsource/raleway/latin-400.css';
import '@fontsource/raleway/latin-700.css';
import '@fontsource/raleway/latin-400-italic.css';
import '@fontsource/raleway/latin-700-italic.css';
import '@fontsource/merriweather/latin-400.css';
import '@fontsource/merriweather/latin-700.css';
import '@fontsource/merriweather/latin-400-italic.css';
import '@fontsource/merriweather/latin-700-italic.css';
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/playfair-display/latin-700.css';
import '@fontsource/playfair-display/latin-400-italic.css';
import '@fontsource/playfair-display/latin-700-italic.css';
import '@fontsource/oswald/latin-400.css';
import '@fontsource/oswald/latin-700.css';
import '@fontsource/dancing-script/latin-400.css';
import '@fontsource/dancing-script/latin-700.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/pacifico/latin-400.css';
import '@fontsource/lobster/latin-400.css';
import '@fontsource/great-vibes/latin-400.css';

import { db } from './db.js';

export const BUILTIN_FONTS = [
  'Inter', 'Montserrat', 'Poppins', 'Roboto', 'Lato', 'Raleway', 'Merriweather',
  'Playfair Display', 'Oswald', 'Anton', 'Bebas Neue', 'Dancing Script',
  'Pacifico', 'Lobster', 'Great Vibes',
];

let customFonts = [];

export function allFonts() {
  return [...BUILTIN_FONTS, ...customFonts];
}

export async function loadCustomFonts() {
  const list = await db.getAll('fonts');
  for (const f of list) {
    try {
      const face = new FontFace(f.name, f.data);
      await face.load();
      document.fonts.add(face);
      if (!customFonts.includes(f.name)) customFonts.push(f.name);
    } catch (e) { console.warn('Fonte inválida', f.name, e); }
  }
}

export async function addCustomFont(file) {
  const data = await file.arrayBuffer();
  const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[-_]+/g, ' ').trim();
  const face = new FontFace(name, data);
  await face.load();
  document.fonts.add(face);
  await db.put('fonts', { id: name, name, data });
  if (!customFonts.includes(name)) customFonts.push(name);
  return name;
}

export async function removeCustomFont(name) {
  await db.del('fonts', name);
  customFonts = customFonts.filter((n) => n !== name);
}

export function isCustomFont(name) {
  return customFonts.includes(name);
}

export async function ensureFont(family, weight = 'normal', style = 'normal') {
  try {
    await document.fonts.load(`${style} ${weight === 'bold' ? 700 : 400} 40px "${family}"`);
  } catch { /* segue com fallback */ }
}

export async function ensureFontsForObjects(objects) {
  const jobs = [];
  const walk = (o) => {
    if (!o) return;
    if (o.fontFamily) jobs.push(ensureFont(o.fontFamily, o.fontWeight, o.fontStyle));
    if (o.objects) o.objects.forEach(walk);
  };
  objects.forEach(walk);
  await Promise.all(jobs);
}
