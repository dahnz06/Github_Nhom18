import * as THREE from 'three';

const CACHE = new Map();

function makeTex(key, w, h, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  if (CACHE.has(key)) return CACHE.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  CACHE.set(key, tex);
  return tex;
}

export function getStoneFacadeTexture(baseHex = '#e8dfd1') {
  return makeTex(`stone-${baseHex}`, 128, 128, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(100, 90, 78, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
      }
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect((i * 37) % w, (i * 53) % h, 6, 4);
    }
  }, 2, 2, true);
}

export function getVerdigrisCopperTexture() {
  return makeTex('copper-mansard', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#548682';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(61, 99, 96, 0.45)' : 'rgba(111, 163, 159, 0.35)';
      ctx.fillRect((i * 29) % w, (i * 41) % h, 18, 24);
    }
    ctx.strokeStyle = 'rgba(38, 66, 64, 0.55)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
  }, 2, 1, true);
}

export function getTerracottaTileTexture() {
  return makeTex('terracotta-roof', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c85a2a';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = (y / 16) % 2 === 0 ? '#d96b38' : '#b84f22';
      ctx.fillRect(0, y, w, 14);
      ctx.strokeStyle = 'rgba(90, 30, 10, 0.35)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 16) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 16); ctx.stroke();
      }
    }
  }, 2, 2, true);
}

export function getRoofBumpTexture() {
  return makeTex('roof-bump', 64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d0d0d0';
    for (let y = 0; y < h; y += 8) {
      ctx.fillRect(0, y, w, 4);
    }
  }, 3, 3, false);
}

export function getBrickSidewalkTexture() {
  return makeTex('brick-sidewalk', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#b86246';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(240, 225, 210, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 16) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const off = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = off; x < w; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 16); ctx.stroke();
      }
    }
  }, 8, 8, true);
}

export function getAsphaltTexture() {
  return makeTex('cobblestone-road', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#4a5568';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const off = (y / 16) % 2 === 0 ? 0 : 12;
      for (let x = -12; x < w; x += 24) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#5a6678' : '#434d5e';
        ctx.fillRect(x + off + 1, y + 1, 21, 13);
      }
    }
  }, 16, 2, true);
}

export function getSlateRoofTexture() {
  return makeTex('slate-mansard', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#54606b';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = (y / 16) % 2 === 0 ? '#5f6c78' : '#48535e';
      ctx.fillRect(0, y, w, 14);
    }
    ctx.strokeStyle = 'rgba(25, 32, 40, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
  }, 2, 1, true);
}

export function getUrbanStoneGroundTexture() {
  return makeTex('urban-stone-ground', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#8c7b6b';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? '#968473' : '#827162';
        ctx.fillRect(x + 1, y + 1, 30, 30);
      }
    }
  }, 44, 44, true);
}

export function getStripedAwningTexture(stripeHex = '#c95a2b') {
  return makeTex(`awning-${stripeHex}`, 64, 64, (ctx, w, h) => {
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = (x / 16) % 2 === 0 ? stripeHex : '#f8fafc';
      ctx.fillRect(x, 0, 16, h);
    }
  }, 2, 1, true);
}

export function getGroundFloorStoneTexture(baseHex = '#9c9082') {
  return makeTex(`ground-stone-${baseHex}`, 128, 128, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(55, 48, 40, 0.35)';
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
  }, 2, 1, true);
}

export function getHaussmannOuterBlockTexture(baseHex = '#e8dfd1') {
  return makeTex(`outer-haussmann-${baseHex}`, 128, 128, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    // Ground floor darker rusticated band
    ctx.fillStyle = '#9c9082';
    ctx.fillRect(0, h - 34, w, 34);
    // Horizontal limestone cornices
    ctx.fillStyle = '#f8f5f0';
    for (const cy of [28, 60, 92]) {
      ctx.fillRect(0, cy, w, 4);
    }
    // Tall Parisian windows with dark iron balcony bars
    for (const wy of [6, 36, 68]) {
      for (let wx = 8; wx < w; wx += 24) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx, wy, 12, 18);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(wx + 2, wy + 2, 8, 12);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(wx - 2, wy + 16, 16, 3);
      }
    }
    // Ground floor shop arches
    for (let sx = 10; sx < w; sx += 32) {
      ctx.fillStyle = '#3f2e21';
      ctx.fillRect(sx, h - 26, 16, 26);
      ctx.fillStyle = '#c95a2b';
      ctx.fillRect(sx - 2, h - 30, 20, 5);
    }
  }, 2, 1, true);
}

export function getCanalWaterRippleTexture() {
  return makeTex('canal-water-ripple', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#2a9d8f';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = (y / 16) % 2 === 0 ? 'rgba(56, 182, 168, 0.42)' : 'rgba(20, 120, 110, 0.32)';
      ctx.fillRect(0, y, w, 6);
    }
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const rx = (i * 37) % w;
      const ry = (i * 29) % h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 18, ry + 2);
      ctx.stroke();
    }
  }, 14, 2, true);
}

export function createMediaBillboardTexture(brand = 'NOVA TECH MEDIA', title = 'Chiến dịch Ra mắt Thương hiệu Số 2026', tagline = '3D Interactive Office · Multi-Agent AI') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`★ ${brand}`.slice(0, 34), 28, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(title.slice(0, 30), 28, 122);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '20px sans-serif';
  ctx.fillText(tagline.slice(0, 44), 28, 174);
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(28, 206, 180, 26);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('NOVA MEDIA LIVE', 42, 224);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeMorrisPosterTexture() {
  return makeTex('morris-poster', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(0, 0, w, h);
    const posters = [
      { bg: '#fef3c7', accent: '#b45309', title: 'NOVA' },
      { bg: '#e0f2fe', accent: '#0369a1', title: 'TECH' },
      { bg: '#fce7f3', accent: '#be185d', title: 'EXPO' },
      { bg: '#ecfdf5', accent: '#047857', title: 'AI 3D' },
    ];
    const pw = w / posters.length;
    posters.forEach((p, idx) => {
      const x = idx * pw + 5;
      ctx.fillStyle = p.bg;
      ctx.fillRect(x, 12, pw - 10, h - 24);
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 12, pw - 10, h - 24);
      ctx.fillStyle = p.accent;
      ctx.fillRect(x + 6, 20, pw - 22, 26);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.title, x + (pw - 10) / 2, 72);
      ctx.fillStyle = p.accent;
      ctx.fillRect(x + 8, 86, pw - 26, 6);
    });
  }, 1, 1, true);
}

export function getZincRoofTexture() {
  return makeTex('zinc-mansard', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6a767e';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = (y / 16) % 2 === 0 ? '#74818a' : '#5e6970';
      ctx.fillRect(0, y, w, 14);
    }
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
  }, 4, 1, true);
}

export function getArtDecoLimestoneTexture() {
  return makeTex('art-deco-limestone', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ece3d3';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 32;
      for (let x = -32; x < w + 32; x += 64) {
        const shade = ((r * 7 + x) % 3 === 0) ? '#e6dbc8' : ((r + x) % 2 === 0 ? '#efe7d8' : '#e9dfd0');
        ctx.fillStyle = shade;
        ctx.fillRect(x + offset + 1, y + 1, 62, rowH - 2);
      }
      ctx.fillStyle = 'rgba(138, 123, 102, 0.38)';
      ctx.fillRect(0, y, w, 2);
    }
    ctx.strokeStyle = 'rgba(138, 123, 102, 0.28)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 32;
      for (let x = offset; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
  }, 2, 2, true);
}

export function getArtNouveauCeramicTexture() {
  return makeTex('art-nouveau-ceramic', 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d99b26';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f4d48';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#faf4e6';
    ctx.fillRect(0, 12, w, 3);
    ctx.fillRect(0, h - 15, w, 3);
    for (let x = 16; x < w; x += 32) {
      ctx.strokeStyle = '#1f4d48';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, h / 2, 12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#faf4e6';
      ctx.beginPath();
      ctx.arc(x, h / 2, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1f4d48';
      ctx.beginPath();
      ctx.arc(x, h / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 4, 1, true);
}

export function getVerriereGridTexture() {
  return makeTex('verriere-grid', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(203, 229, 252, 0.42)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    for (let i = 0; i <= w; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.65)';
    ctx.lineWidth = 3;
    for (let i = -w; i <= w * 2; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  }, 3, 2, true);
}

export function makeLaSamaritaineSignTexture(text = 'NOVA TECH', variant = 'artnouveau') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (variant === 'artdeco') {
    ctx.fillStyle = '#1b3b30';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#d99b26';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 502, 86);
    ctx.fillStyle = '#0b1e18';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 259, 53);
    ctx.fillStyle = '#ffe6a3';
    ctx.fillText(text, 256, 50);
  } else {
    // High-contrast deep teal ceramic background with ochre-gold vine border & cream-gold text
    ctx.fillStyle = '#1f4d48';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#d99b26';
    ctx.lineWidth = 7;
    ctx.strokeRect(6, 6, 500, 84);
    ctx.strokeStyle = '#faf4e6';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 484, 68);
    ctx.font = 'bold 50px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#091f1c';
    ctx.fillText(text, 259, 53);
    ctx.fillStyle = '#ffe6a3';
    ctx.fillText(text, 256, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
