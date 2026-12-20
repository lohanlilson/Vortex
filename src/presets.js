// Tamanhos prontos. Impressos a 300 dpi (banners a 100 dpi para não estourar a memória do celular).
export const PRESET_GROUPS = [
  {
    name: 'Redes sociais',
    items: [
      { name: 'Post quadrado', w: 1080, h: 1080, note: 'Instagram / Facebook' },
      { name: 'Post retrato', w: 1080, h: 1350, note: 'Instagram 4:5' },
      { name: 'Story / Reels', w: 1080, h: 1920, note: 'Instagram, WhatsApp, TikTok' },
      { name: 'Capa do YouTube', w: 1280, h: 720, note: 'Miniatura' },
      { name: 'Capa do Facebook', w: 1640, h: 624, note: 'Perfil/página' },
      { name: 'Post LinkedIn', w: 1200, h: 627, note: 'Link compartilhado' },
    ],
  },
  {
    name: 'Impressos',
    items: [
      { name: 'A4 retrato', w: 2480, h: 3508, note: '21 × 29,7 cm' },
      { name: 'A4 paisagem', w: 3508, h: 2480, note: '29,7 × 21 cm' },
      { name: 'A5 / Flyer', w: 1748, h: 2480, note: '14,8 × 21 cm' },
      { name: 'Cartão de visita', w: 1063, h: 638, note: '9 × 5,4 cm' },
      { name: 'Convite', w: 1500, h: 2100, note: '12,7 × 17,8 cm' },
      { name: 'Banner 60 × 90', w: 2362, h: 3543, note: '60 × 90 cm (100 dpi)' },
    ],
  },
  {
    name: 'Outros',
    items: [
      { name: 'Apresentação 16:9', w: 1920, h: 1080, note: 'Slides' },
      { name: 'Logo', w: 1000, h: 1000, note: 'Quadrado' },
      { name: 'Papel de parede celular', w: 1080, h: 2400, note: '9:20' },
    ],
  },
];

export const MAX_SIDE = 6000;

export function toPixels(value, unit, dpi = 300) {
  const v = Number(value) || 0;
  if (unit === 'cm') return Math.round((v / 2.54) * dpi);
  if (unit === 'mm') return Math.round((v / 25.4) * dpi);
  if (unit === 'in') return Math.round(v * dpi);
  return Math.round(v);
}
