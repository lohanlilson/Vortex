// Ícones Lucide (licença ISC) — carregados só quando a aba é aberta.
import { loadSVGFromString, util } from 'fabric';

let cache;

export async function loadIcons() {
  if (!cache) {
    const mod = await import('@iconify-json/lucide/icons.json');
    const data = mod.default || mod;
    cache = Object.entries(data.icons).map(([name, v]) => ({ name, body: v.body }));
    for (const [alias, v] of Object.entries(data.aliases || {})) {
      const parent = data.icons[v.parent];
      if (parent) cache.push({ name: alias, body: parent.body, alias: true });
    }
  }
  return cache;
}

const PT = {
  casa: 'house home', imovel: 'house building key', 'imóvel': 'house building key', predio: 'building', 'prédio': 'building',
  apartamento: 'building', telefone: 'phone', celular: 'smartphone', coracao: 'heart', 'coração': 'heart', estrela: 'star',
  carro: 'car', dinheiro: 'banknote dollar wallet coins', email: 'mail', 'e-mail': 'mail', localizacao: 'map-pin',
  'localização': 'map-pin', mapa: 'map', whatsapp: 'message-circle phone', mensagem: 'message', calendario: 'calendar',
  'calendário': 'calendar', relogio: 'clock', 'relógio': 'clock', hora: 'clock', usuario: 'user', 'usuário': 'user',
  pessoa: 'user', pessoas: 'users', seta: 'arrow', certo: 'check', camera: 'camera', 'câmera': 'camera', foto: 'image camera',
  musica: 'music', 'música': 'music', presente: 'gift', carrinho: 'shopping-cart', sacola: 'shopping-bag', loja: 'store',
  chave: 'key', cadeado: 'lock', cama: 'bed', quarto: 'bed', banheiro: 'bath', garagem: 'car warehouse', piscina: 'waves',
  arvore: 'tree', 'árvore': 'tree', sol: 'sun', lua: 'moon', nuvem: 'cloud', fogo: 'flame', raio: 'zap', livro: 'book',
  escola: 'school graduation', saude: 'heart-pulse stethoscope', 'saúde': 'heart-pulse stethoscope', cachorro: 'dog',
  gato: 'cat', pata: 'paw-print', comida: 'utensils pizza', cafe: 'coffee', 'café': 'coffee', compartilhar: 'share',
  lixo: 'trash', editar: 'pencil', buscar: 'search', pesquisa: 'search', configuracao: 'settings', 'configuração': 'settings',
  documento: 'file', contrato: 'file-signature file-text', grafico: 'chart', 'gráfico': 'chart', aviso: 'triangle-alert info',
  info: 'info', ajuda: 'circle-help', festa: 'party-popper', bolo: 'cake', avião: 'plane', aviao: 'plane', viagem: 'plane luggage',
  praia: 'umbrella palmtree waves', trabalho: 'briefcase', ferramenta: 'wrench hammer', area: 'ruler', 'área': 'ruler',
  metro: 'ruler', planta: 'sprout leaf', flor: 'flower', joia: 'gem', 'jóia': 'gem', diamante: 'gem', coroa: 'crown',
  trofeu: 'trophy', 'troféu': 'trophy', medalha: 'medal', fone: 'headphones', video: 'video', 'vídeo': 'video', play: 'play',
};

export function searchIcons(list, q) {
  const s = q.trim().toLowerCase();
  if (!s) return list.filter((i) => !i.alias).slice(0, 120);
  const terms = (PT[s] || s).split(' ');
  return list.filter((i) => terms.some((t) => i.name.includes(t))).slice(0, 200);
}

export function iconSvg(body, color = 'currentColor', size = 24) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

export async function iconObject(icon, color) {
  const { objects, options } = await loadSVGFromString(iconSvg(icon.body, color, 240));
  const valid = objects.filter(Boolean);
  const group = util.groupSVGElements(valid, options);
  // espessura de traço proporcional ao tamanho
  const apply = (o) => {
    if (o.stroke) o.set({ strokeWidth: 2, strokeUniform: false });
    if (o._objects) o._objects.forEach(apply);
  };
  apply(group);
  group.set({ scaleX: 12, scaleY: 12, iconName: icon.name, iconColor: color });
  return group;
}
