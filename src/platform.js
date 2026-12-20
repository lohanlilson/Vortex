// Ponte com o Android (Capacitor) com alternativa para o navegador.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export const isNative = Capacitor.isNativePlatform();

export function dataUrlToBase64(dataUrl) {
  return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

export function safeName(s) {
  return (s || 'design').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 _.-]/g, '').trim().replace(/\s+/g, ' ') || 'design';
}

// Salva na pasta Documentos/Vortex do celular. Retorna o caminho legível.
export async function saveFiles(files) {
  if (!isNative) {
    for (const f of files) {
      const a = document.createElement('a');
      a.href = `data:${f.mime};base64,${f.base64}`;
      a.download = f.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      await new Promise((r) => setTimeout(r, 300));
    }
    return 'Downloads';
  }
  for (const f of files) {
    await Filesystem.writeFile({
      path: `Vortex/${f.name}`,
      data: f.base64,
      directory: Directory.Documents,
      recursive: true,
    });
  }
  return 'Documentos/Vortex';
}

export async function shareFiles(files, title) {
  if (!isNative) {
    if (navigator.canShare) {
      const blobs = files.map((f) => {
        const bin = atob(f.base64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return new File([arr], f.name, { type: f.mime });
      });
      if (navigator.canShare({ files: blobs })) {
        await navigator.share({ files: blobs, title });
        return;
      }
    }
    return saveFiles(files);
  }
  const uris = [];
  for (const f of files) {
    const r = await Filesystem.writeFile({
      path: `share/${f.name}`,
      data: f.base64,
      directory: Directory.Cache,
      recursive: true,
    });
    uris.push(r.uri);
  }
  await Share.share({ title, files: uris, dialogTitle: 'Compartilhar' });
}

// Baixa uma imagem da internet como dataURL (no Android passa pelo HTTP nativo, sem bloqueio de CORS).
export async function fetchAsDataUrl(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const blob = await res.blob();
  return blobToDataUrl(blob);
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

// Reduz imagens grandes para não estourar a memória do celular.
export function downscaleDataUrl(dataUrl, maxSide = 2400) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxSide / Math.max(img.width, img.height));
      if (s >= 1) return resolve(dataUrl);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const isPng = dataUrl.startsWith('data:image/png');
      resolve(c.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.92));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function pickFile(accept, multiple = false) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.style.display = 'none';
    input.onchange = () => {
      resolve([...input.files]);
      input.remove();
    };
    document.body.appendChild(input);
    input.click();
  });
}
