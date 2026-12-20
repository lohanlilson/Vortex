// Atualização automática pelo GitHub: confere a versão mais nova ao abrir o app.
import { registerPlugin } from '@capacitor/core';
import { h, dialog, toast } from './components.js';
import { isNative } from './platform.js';

const Updater = registerPlugin('Updater');
const REPO = 'lohanlilson/Vortex';

function newer(a, b) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}

// Junta as novidades de todas as versões entre a instalada e a mais nova.
function changesSince(releases, current) {
  const items = [];
  for (const r of releases) {
    const v = (r.tag_name || '').replace(/^v/, '');
    if (!/^\d/.test(v) || !newer(v, current)) continue;
    const lines = (r.body || '').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
    items.push({ v, lines });
  }
  return items;
}

export async function checkForUpdate(current, { manual = false } = {}) {
  if (!isNative) { if (manual) toast('A atualização automática funciona no app Android'); return; }
  let releases;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=20`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(res.status);
    releases = await res.json();
  } catch {
    if (manual) toast('Sem conexão para procurar atualizações');
    return;
  }
  const latest = releases.find((r) => /^v\d/.test(r.tag_name) && !r.draft && !r.prerelease);
  if (!latest) return;
  const v = latest.tag_name.slice(1);
  if (!newer(v, current)) { if (manual) toast(`Você já está na versão mais nova (${current})`); return; }
  const asset = latest.assets.find((a) => a.name === 'Vortex.apk') || latest.assets.find((a) => a.name.endsWith('.apk'));
  if (!asset) return;
  if (!manual && localStorage.getItem('vortex.skip') === v) return;

  const changes = changesSince(releases, current);
  const body = h('div', { class: 'about' },
    h('p', {}, `Versão instalada: ${current} → nova: ${v}`),
    ...changes.map((c) => h('div', {},
      h('div', { class: 'color-sec' }, `Versão ${c.v}`),
      c.lines.length ? h('ul', { class: 'changes' }, c.lines.map((l) => h('li', {}, l))) : h('p', {}, 'Melhorias gerais.'))));
  const r = await dialog({ title: 'Atualização disponível', body, actions: [
    { label: 'Pular esta versão', value: 'skip' }, { label: 'Depois', value: 'later' }, { label: 'Atualizar', value: 'go', primary: true },
  ] });
  if (r === 'skip') { localStorage.setItem('vortex.skip', v); return; }
  if (r !== 'go') return;
  await install(asset.browser_download_url);
}

async function install(url) {
  const { allowed } = await Updater.canInstall();
  if (!allowed) {
    const ok = await dialog({
      title: 'Permitir atualizações',
      body: 'Para o Vortex instalar a versão nova, ative "Permitir desta fonte" na próxima tela e depois volte aqui e toque em Atualizar de novo.',
      actions: [{ label: 'Cancelar', value: false }, { label: 'Abrir ajuste', value: true, primary: true }],
    });
    if (ok) await Updater.openInstallSettings();
    return;
  }
  const box = h('div', { class: 'modal loading' }, h('div', { class: 'modal-box' }, h('div', { class: 'spinner' }), h('p', {}, 'Baixando atualização… 0%')));
  document.body.appendChild(box);
  const sub = await Updater.addListener('progress', ({ percent }) => { box.querySelector('p').textContent = `Baixando atualização… ${percent}%`; });
  try {
    await Updater.downloadAndInstall({ url });
  } catch (e) {
    toast('Não foi possível baixar a atualização');
  } finally {
    sub.remove();
    box.remove();
  }
}
