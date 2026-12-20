// Modelos originais do Vortex (formato JSON do Fabric). Só formas e textos — sem conteúdo de terceiros.
const T = (o) => ({ type: 'Textbox', fontFamily: 'Montserrat', fill: '#111111', textAlign: 'center', lineHeight: 1.1, ...o });
const R = (o) => ({ type: 'Rect', fill: '#000000', strokeWidth: 0, ...o });
const C = (o) => ({ type: 'Circle', fill: '#000000', strokeWidth: 0, ...o });

export const TEMPLATES = [
  {
    name: 'Promoção',
    w: 1080, h: 1080,
    bg: { type: 'gradient', colors: ['#ff3d77', '#ff9a3d'], angle: 135 },
    objects: [
      C({ left: 690, top: -160, radius: 300, fill: '#ffffff', opacity: 0.12 }),
      C({ left: -200, top: 760, radius: 320, fill: '#ffffff', opacity: 0.1 }),
      T({ left: 90, top: 180, width: 900, text: 'SUPER', fontFamily: 'Anton', fontSize: 210, fill: '#ffffff' }),
      T({ left: 90, top: 400, width: 900, text: 'PROMOÇÃO', fontFamily: 'Anton', fontSize: 170, fill: '#ffffff' }),
      R({ left: 240, top: 640, width: 600, height: 130, rx: 65, ry: 65, fill: '#111111' }),
      T({ left: 240, top: 670, width: 600, text: 'ATÉ 50% OFF', fontFamily: 'Poppins', fontWeight: 'bold', fontSize: 64, fill: '#ffffff' }),
      T({ left: 90, top: 880, width: 900, text: 'Só neste fim de semana • @sualoja', fontFamily: 'Poppins', fontSize: 40, fill: '#ffffff' }),
    ],
  },
  {
    name: 'Imóvel à venda',
    w: 1080, h: 1350,
    bg: { type: 'solid', color: '#f4efe6' },
    objects: [
      R({ left: 0, top: 0, width: 1080, height: 760, fill: '#c9bfae' }),
      T({ left: 90, top: 330, width: 900, text: 'Toque em Fotos para colocar a foto do imóvel aqui', fontFamily: 'Poppins', fontSize: 38, fill: '#6b6255' }),
      R({ left: 60, top: 690, width: 420, height: 110, rx: 14, ry: 14, fill: '#1f3b2d' }),
      T({ left: 60, top: 718, width: 420, text: 'À VENDA', fontFamily: 'Montserrat', fontWeight: 'bold', fontSize: 56, fill: '#f4efe6' }),
      T({ left: 60, top: 850, width: 960, text: 'Casa com 3 quartos', fontFamily: 'Playfair Display', fontWeight: 'bold', fontSize: 78, fill: '#1f3b2d', textAlign: 'left' }),
      T({ left: 60, top: 960, width: 960, text: '2 suítes • 2 vagas • 180 m² • Área gourmet', fontFamily: 'Poppins', fontSize: 40, fill: '#3d3d3d', textAlign: 'left' }),
      T({ left: 60, top: 1050, width: 960, text: 'R$ 000.000', fontFamily: 'Montserrat', fontWeight: 'bold', fontSize: 84, fill: '#b5651d', textAlign: 'left' }),
      R({ left: 0, top: 1210, width: 1080, height: 140, fill: '#1f3b2d' }),
      T({ left: 60, top: 1255, width: 960, text: 'Corretor(a) • CRECI 00000 • (62) 90000-0000', fontFamily: 'Poppins', fontSize: 38, fill: '#f4efe6' }),
    ],
  },
  {
    name: 'Aviso',
    w: 1080, h: 1080,
    bg: { type: 'solid', color: '#ffd23f' },
    objects: [
      R({ left: 60, top: 60, width: 960, height: 960, fill: '', stroke: '#111111', strokeWidth: 14, rx: 30, ry: 30 }),
      T({ left: 90, top: 210, width: 900, text: 'ATENÇÃO', fontFamily: 'Bebas Neue', fontSize: 230, fill: '#111111' }),
      R({ left: 340, top: 470, width: 400, height: 12, fill: '#111111' }),
      T({ left: 130, top: 540, width: 820, text: 'Escreva aqui o seu aviso importante para todos verem.', fontFamily: 'Poppins', fontSize: 56, fill: '#111111' }),
    ],
  },
  {
    name: 'Citação',
    w: 1080, h: 1080,
    bg: { type: 'solid', color: '#14141f' },
    objects: [
      T({ left: 90, top: 140, width: 900, text: '“', fontFamily: 'Playfair Display', fontSize: 320, fill: '#8b5cf6' }),
      T({ left: 110, top: 420, width: 860, text: 'A criatividade é a inteligência se divertindo.', fontFamily: 'Playfair Display', fontStyle: 'italic', fontSize: 76, fill: '#ffffff' }),
      R({ left: 490, top: 760, width: 100, height: 6, fill: '#22d3ee' }),
      T({ left: 90, top: 800, width: 900, text: 'AUTOR', fontFamily: 'Montserrat', fontWeight: 'bold', fontSize: 36, fill: '#9a9ab0', charSpacing: 400 }),
    ],
  },
  {
    name: 'Convite',
    w: 1080, h: 1920,
    bg: { type: 'gradient', colors: ['#fdf6ec', '#f3dcc8'], angle: 180 },
    objects: [
      C({ left: 240, top: 180, radius: 300, fill: '', stroke: '#c79a6b', strokeWidth: 6 }),
      T({ left: 90, top: 330, width: 900, text: 'Você está convidado', fontFamily: 'Great Vibes', fontSize: 110, fill: '#8a5a33' }),
      T({ left: 90, top: 820, width: 900, text: 'ANIVERSÁRIO DE', fontFamily: 'Montserrat', fontSize: 46, fill: '#5c3d24', charSpacing: 300 }),
      T({ left: 90, top: 900, width: 900, text: 'Nome', fontFamily: 'Playfair Display', fontWeight: 'bold', fontSize: 170, fill: '#5c3d24' }),
      R({ left: 390, top: 1140, width: 300, height: 4, fill: '#c79a6b' }),
      T({ left: 90, top: 1200, width: 900, text: 'SÁBADO • 00 DE MÊS • 19H', fontFamily: 'Montserrat', fontWeight: 'bold', fontSize: 50, fill: '#5c3d24' }),
      T({ left: 90, top: 1300, width: 900, text: 'Endereço do evento\nBairro • Cidade', fontFamily: 'Montserrat', fontSize: 44, fill: '#7a5a40' }),
      T({ left: 90, top: 1650, width: 900, text: 'Confirme presença', fontFamily: 'Great Vibes', fontSize: 80, fill: '#8a5a33' }),
    ],
  },
  {
    name: 'Evento',
    w: 1080, h: 1920,
    bg: { type: 'gradient', colors: ['#120a2e', '#3b0f6b'], angle: 160 },
    objects: [
      C({ left: 440, top: -250, radius: 520, fill: '#8b5cf6', opacity: 0.35 }),
      C({ left: -300, top: 1300, radius: 460, fill: '#22d3ee', opacity: 0.25 }),
      T({ left: 80, top: 520, width: 920, text: 'NOME DO\nEVENTO', fontFamily: 'Anton', fontSize: 200, fill: '#ffffff', textAlign: 'left', lineHeight: 1 }),
      R({ left: 80, top: 1000, width: 220, height: 14, fill: '#22d3ee' }),
      T({ left: 80, top: 1060, width: 920, text: '00.00 • 20H', fontFamily: 'Bebas Neue', fontSize: 120, fill: '#22d3ee', textAlign: 'left' }),
      T({ left: 80, top: 1210, width: 920, text: 'Local do evento, cidade', fontFamily: 'Poppins', fontSize: 52, fill: '#e6e1ff', textAlign: 'left' }),
      R({ left: 80, top: 1600, width: 520, height: 120, rx: 60, ry: 60, fill: '#ffffff' }),
      T({ left: 80, top: 1630, width: 520, text: 'INGRESSOS', fontFamily: 'Montserrat', fontWeight: 'bold', fontSize: 52, fill: '#120a2e' }),
    ],
  },
];
