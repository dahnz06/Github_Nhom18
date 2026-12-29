import * as THREE from 'three';

const TEXTURE_CACHE = new Map();

function toHex(color, fallback = '#e2e8f0') {
  if (typeof color === 'number') return '#' + color.toString(16).padStart(6, '0');
  if (typeof color === 'string' && color.startsWith('#')) return color;
  return fallback;
}

function shadeHex(hex, amount) {
  const num = parseInt(toHex(hex).slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function makeNearestTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tạo procedural Pixel Art texture sắc nét (16x16 / 32x32) với THREE.NearestFilter
 * cho sàn, tường, gỗ, vải ghế, tủ hồ sơ, vách kính và thảm.
 */
export function makePixelTileTexture(baseColor, style = 'floor', repeatX = 1, repeatY = 1) {
  const hex = toHex(baseColor);
  const key = `${hex}|${style}|${repeatX}|${repeatY}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const hi = shadeHex(hex, 16);
  const sh = shadeHex(hex, -20);
  const deep = shadeHex(hex, -42);

  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, size, size);

  if (style === 'floor') {
    // Gạch lát vuông pixel nhẹ nhàng + đường ron & điểm sáng góc
    ctx.fillStyle = hi;
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 1, 1, 14);
    ctx.fillStyle = sh;
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillRect(7, 7, 1, 1);
    ctx.fillRect(11, 4, 1, 1);
  } else if (style === 'corridor') {
    // Đá lát hành lang công nghệ pixel với điểm xám/cyan nhẹ
    ctx.fillStyle = hi;
    ctx.fillRect(1, 1, 6, 14);
    ctx.fillStyle = sh;
    ctx.fillRect(8, 0, 1, 16);
    ctx.fillRect(0, 8, 16, 1);
    ctx.fillStyle = deep;
    ctx.fillRect(0, 15, 16, 1);
  } else if (style === 'wood') {
    // Vân gỗ pixel ấm áp có viền sậm & sọc thớ gỗ ngang
    ctx.fillStyle = hi;
    ctx.fillRect(1, 2, 14, 2);
    ctx.fillRect(2, 9, 12, 2);
    ctx.fillStyle = sh;
    ctx.fillRect(0, 5, 16, 1);
    ctx.fillRect(0, 12, 16, 1);
    ctx.fillStyle = deep;
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(5, 6, 2, 1);
    ctx.fillRect(11, 13, 2, 1);
  } else if (style === 'wall') {
    // Tấm ốp tường pixel sạch sẽ
    ctx.fillStyle = hi;
    ctx.fillRect(1, 1, 14, 2);
    ctx.fillStyle = sh;
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillRect(0, 0, 1, 16);
  } else if (style === 'upholstery') {
    // Vải dệt pixel cho ghế xoay & sofa
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        ctx.fillStyle = (x + y) % 4 === 0 ? hi : sh;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = deep;
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
  } else if (style === 'rug') {
    // Thảm dệt pixel viền khâu
    ctx.fillStyle = hi;
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = sh;
    for (let i = 1; i < 15; i += 2) {
      ctx.fillRect(i, 1, 1, 1);
      ctx.fillRect(i, 14, 1, 1);
      ctx.fillRect(1, i, 1, 1);
      ctx.fillRect(14, i, 1, 1);
    }
  } else if (style === 'glass') {
    // Kính pixel bán trong suốt có vạch sáng chéo đặc trưng
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.22)';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (let i = 2; i < 12; i++) {
      ctx.fillRect(i, 14 - i, 2, 1);
    }
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
  } else if (style === 'leaf') {
    // Cụm lá cây pixel 2 tông xanh + đốm sáng
    ctx.fillStyle = hi;
    ctx.fillRect(2, 2, 4, 4);
    ctx.fillRect(9, 4, 5, 4);
    ctx.fillRect(4, 10, 4, 3);
    ctx.fillStyle = deep;
    ctx.fillRect(0, 0, 2, 2);
    ctx.fillRect(12, 12, 4, 4);
    ctx.fillRect(7, 8, 2, 2);
  } else if (style === 'cabinet') {
    ctx.fillStyle = hi;
    ctx.fillRect(1, 1, 14, 6);
    ctx.fillRect(1, 9, 14, 6);
    ctx.fillStyle = deep;
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(6, 3, 4, 1);
    ctx.fillRect(6, 11, 4, 1);
  }

  const tex = makeNearestTexture(canvas, repeatX, repeatY);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Tạo texture vòng tròn / elip răng cưa Pixel Art (32x32 NearestFilter)
 * dùng cho bóng đổ chân nhân vật, vòng trạng thái AI Agent và vòng chọn.
 */
export function makePixelCircleTexture(color = '#0f172a', { ringOnly = false, innerRatio = 0.68, alpha = 1 } = {}) {
  const hex = toHex(color);
  const key = `pcircle|${hex}|${ringOnly}|${innerRatio}|${alpha}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  const c = (size - 1) / 2;
  const outerR = size / 2 - 1.5;
  const innerR = outerR * innerRatio;

  ctx.fillStyle = hex;
  ctx.globalAlpha = alpha;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(x - c, y - c);
      if (ringOnly) {
        if (dist <= outerR && dist >= innerR) {
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (dist <= outerR) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  const tex = makeNearestTexture(canvas);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Tạo bảng hiển thị / biểu đồ phòng ban phong cách Pixel Art sắc nét (NearestFilter).
 */
export function makePixelBoardTexture(title, subtitle = '', accent = '#06B6D4', mode = 'bars') {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const isDarkTech = mode === 'noc';
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 160, 76);
  ctx.fillStyle = accent;
  ctx.fillRect(2, 2, 156, 72);
  ctx.fillStyle = isDarkTech ? '#0F172A' : '#FFFFFF';
  ctx.fillRect(4, 4, 152, 68);

  // Thanh tiêu đề pixel
  ctx.fillStyle = isDarkTech ? '#1E293B' : '#EFF6FF';
  ctx.fillRect(6, 6, 148, 18);

  ctx.fillStyle = isDarkTech ? '#38BDF8' : '#1E3A8A';
  ctx.font = 'bold 9px monospace, Consolas, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 80, 15);

  ctx.fillStyle = isDarkTech ? '#94A3B8' : '#475569';
  ctx.font = 'bold 7px monospace, Consolas, sans-serif';
  ctx.fillText(subtitle, 80, 31);

  if (mode === 'moodboard') {
    const notes = [
      { x: 12, y: 40, c: '#FDE68A', t: 'IDEA' },
      { x: 40, y: 42, c: '#FBCFE8', t: 'VIRAL' },
      { x: 68, y: 39, c: '#DDD6FE', t: 'BRAND' },
      { x: 96, y: 41, c: '#A7F3D0', t: 'REEL' },
      { x: 124, y: 40, c: '#BAE6FD', t: 'ADS' },
    ];
    notes.forEach((n) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(n.x - 1, n.y - 1, 24, 24);
      ctx.fillStyle = n.c;
      ctx.fillRect(n.x, n.y, 22, 22);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 6px monospace, sans-serif';
      ctx.fillText(n.t, n.x + 11, n.y + 11);
    });
  } else if (mode === 'tickets') {
    const boxes = [
      { x: 14, c: '#99F6E4', label: 'CSAT 4.6' },
      { x: 60, c: '#BAE6FD', label: '111 SLA' },
      { x: 106, c: '#FDE68A', label: '9 OPEN' },
    ];
    boxes.forEach((b) => {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(b.x - 1, 41, 42, 22);
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, 42, 40, 20);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 7px monospace, sans-serif';
      ctx.fillText(b.label, b.x + 20, 52);
    });
  } else if (mode === 'calendar') {
    const cols = ['#FFE4E6', '#FECDD3', '#FBCFE8', '#CCFBF1', '#DBEAFE', '#FEF3C7'];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(15 + c * 22, 39 + r * 14, 18, 11);
        ctx.fillStyle = cols[(r + c) % cols.length];
        ctx.fillRect(16 + c * 22, 40 + r * 14, 16, 9);
      }
    }
  } else if (mode === 'noc') {
    // Đường sóng pixel bậc thang xanh dương & xanh lá
    const pts1 = [58, 50, 54, 44, 52, 46, 48, 40, 44, 42];
    const pts2 = [64, 62, 60, 58, 60, 56, 58, 54, 56, 54];
    pts1.forEach((py, i) => {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(16 + i * 13, py, 10, 3);
    });
    pts2.forEach((py, i) => {
      ctx.fillStyle = '#34D399';
      ctx.fillRect(16 + i * 13, py, 10, 2);
    });
  } else {
    // Biểu đồ cột tăng trưởng pixel + đường mũi tên xanh
    const barColors = ['#93C5FD', '#60A5FA', '#38BDF8', '#2DD4BF', '#10B981', '#22C55E'];
    barColors.forEach((col, i) => {
      const bh = 10 + i * 4;
      const bx = 22 + i * 20;
      const by = 66 - bh;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(bx - 1, by - 1, 14, bh + 2);
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, 12, bh);
    });
  }

  return makeNearestTexture(canvas);
}

/**
 * Biển tên khu vực mặt sàn dạng Pixel Art có viền tối sắc cạnh.
 */
export function makePixelZonePlateTexture(zone) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 30;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const accentHex = toHex(zone.accentColor);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 192, 30);
  ctx.fillStyle = accentHex;
  ctx.fillRect(2, 2, 188, 26);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(4, 4, 184, 22);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 10px monospace, Consolas, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`KV ${zone.zoneNumber} · ${zone.name.toUpperCase()}`, 96, 15);

  return makeNearestTexture(canvas);
}

/**
 * Bảng hiệu Logo NOVA sảnh chính & huy hiệu trung tâm dạng Pixel Art.
 */
export function makePixelNovaLogoTexture(variant = 'banner') {
  if (variant === 'medallion') {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 96, 96);

    const c = 47.5;
    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 96; x++) {
        const d = Math.hypot(x - c, y - c);
        if (d <= 46 && d > 42) {
          ctx.fillStyle = '#1E3A8A';
          ctx.fillRect(x, y, 1, 1);
        } else if (d <= 42 && d > 38) {
          ctx.fillStyle = '#2DD4BF';
          ctx.fillRect(x, y, 1, 1);
        } else if (d <= 38) {
          ctx.fillStyle = '#FFFDF9';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    ctx.fillStyle = '#1E3A8A';
    ctx.font = 'bold 18px monospace, Consolas, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NOVA', 48, 41);

    ctx.fillStyle = '#0D9488';
    ctx.font = 'bold 8px monospace, Consolas, sans-serif';
    ctx.fillText('ENTERPRISE', 48, 59);
    return makeNearestTexture(canvas);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 144;
  canvas.height = 52;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 144, 52);
  ctx.fillStyle = '#2DD4BF';
  ctx.fillRect(2, 2, 140, 48);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(4, 4, 136, 44);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px monospace, Consolas, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ NOVA', 72, 24);
  ctx.fillStyle = '#5EEAD4';
  ctx.font = 'bold 7px monospace, Consolas, sans-serif';
  ctx.fillText('ENTERPRISE HEADQUARTERS', 72, 39);
  return makeNearestTexture(canvas);
}

/**
 * Mặt trước tủ Server Rack KV 8 dạng Pixel Art có đèn LED nhấp nháy sắc nét.
 */
export function makePixelServerFrontTexture(phase = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 24, 48);

  for (let y = 3; y < 44; y += 6) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, y, 20, 4);
    ctx.fillStyle = (y + phase) % 12 === 0 ? '#f59e0b' : '#10b981';
    ctx.fillRect(4, y + 1, 2, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(8, y + 1, 6, 1);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(16, y + 1, 4, 2);
  }
  return makeNearestTexture(canvas);
}

/**
 * Bầu trời Pixel Art độ phân giải cao (256x128) có hiệu ứng Dithering chuyển sắc nghệ thuật:
 * - Ban ngày: Xanh thiên thanh rực rỡ, Mặt trời Pixel tỏa hào quang & dải mây chân trời.
 * - Hoàng hôn: Tím lam -> Hồng san hô -> Vàng cam rực rỡ, Mặt trời lặn cỡ lớn & mây ráng chiều.
 * - Ban đêm: Trời đêm sâu thẳm, Dải Ngân Hà Pixel, 90+ ngôi sao, Trăng lưỡi liềm & Cực quang xanh-tím!
 */
export function makePixelSkyTexture(mode = 'day') {
  const key = `sky-hd|${mode}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const palettes = {
    day: [
      '#0c4a6e', '#0369a1', '#0284c7', '#0ea5e9', '#38bdf8',
      '#7dd3fc', '#bae6fd', '#e0f2fe', '#f0f9ff', '#fef9c3', '#e0f2fe', '#93c5fd',
    ],
    sunset: [
      '#0f172a', '#1e1b4b', '#3b0764', '#6b21a8', '#a21caf',
      '#db2777', '#f43f5e', '#fb7185', '#fb923c', '#fdba74', '#fde68a', '#312e81',
    ],
    night: [
      '#020617', '#030a1c', '#061029', '#0b1736', '#0f1d45',
      '#152452', '#172554', '#1e293b', '#172554', '#0f172a', '#060b16', '#020617',
    ],
  };

  const bands = palettes[mode] || palettes.day;
  const stepH = H / bands.length;

  // Vẽ chuyển sắc có Pixel Dithering (ô bàn cờ xen kẽ giữa 2 dải màu) cho mượt mà chuẩn Pixel Art
  for (let y = 0; y < H; y++) {
    const f = y / stepH;
    const idx = Math.min(bands.length - 1, Math.floor(f));
    const nextIdx = Math.min(bands.length - 1, idx + 1);
    const frac = f - idx;
    ctx.fillStyle = bands[idx];
    ctx.fillRect(0, y, W, 1);

    if (frac > 0.62 && nextIdx !== idx) {
      ctx.fillStyle = bands[nextIdx];
      for (let x = 0; x < W; x += 2) {
        if ((x + y) % 2 === 0 || frac > 0.82) {
          ctx.fillRect(x + (y % 2), y, 1, 1);
        }
      }
    }
  }

  // Hàm vẽ hình tròn Pixel sắc nét
  const drawPixelCircle = (cx, cy, r, col, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) {
          ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
        }
      }
    }
    ctx.restore();
  };

  if (mode === 'day') {
    // Mặt trời Pixel tỏa hào quang ấm áp trên bầu trời sáng
    drawPixelCircle(198, 28, 17, '#fef08a', 0.22);
    drawPixelCircle(198, 28, 11, '#fef9c3', 0.48);
    drawPixelCircle(198, 28, 6, '#ffffff', 1);

    // Dải mây chân trời Pixel mềm mại ôm quanh thành phố
    const drawHorizonCloud = (cx, cy, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - w / 2, cy, w, h);
      ctx.fillRect(cx - w * 0.35, cy - Math.round(h * 0.6), Math.round(w * 0.7), Math.round(h * 0.7));
      ctx.fillRect(cx - w * 0.18, cy - h, Math.round(w * 0.36), Math.round(h * 0.5));
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(cx - w / 2, cy + h - 2, w, 2);
    };
    for (const [cx, cy, w, h] of [
      [24, 56, 36, 7], [78, 52, 46, 9], [140, 57, 38, 7], [218, 53, 44, 8], [112, 46, 26, 5],
    ]) {
      drawHorizonCloud(cx, cy, w, h);
    }
  } else if (mode === 'sunset') {
    // Mặt trời lặn khổng lồ màu vàng cam rực rỡ gần chân trời
    drawPixelCircle(84, 54, 24, '#fb923c', 0.24);
    drawPixelCircle(84, 54, 15, '#fde047', 0.55);
    drawPixelCircle(84, 54, 9, '#fef9c3', 1);

    // Dải mây ráng chiều cam-hồng
    for (const [cx, cy, w, h] of [[32, 50, 34, 5], [135, 48, 42, 6], [202, 52, 38, 5]]) {
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(cx, cy, w, h);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cx + 4, cy + h - 2, w - 8, 2);
    }
    // Những ngôi sao sớm trên đỉnh trời hoàng hôn
    ctx.fillStyle = '#fef9c3';
    for (let i = 0; i < 24; i++) {
      ctx.fillRect((i * 37 + 11) % W, 4 + ((i * 19) % 24), 1, 1);
    }
  } else if (mode === 'night') {
    // Dải Ngân Hà (Pixel Milky Way) chéo nhẹ đầy mơ mộng
    for (let i = 0; i < 180; i++) {
      const mx = (i * 17) % W;
      const my = Math.max(4, Math.min(54, Math.round(14 + Math.sin(mx * 0.04) * 12 + ((i * 13) % 14))));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(125,211,252,0.35)' : 'rgba(196,181,253,0.28)';
      ctx.fillRect(mx, my, 2, 1);
    }

    // Dải Cực Quang Pixel xanh ngọc - tím lung linh (Aurora Borealis)
    for (let x = 20; x < 145; x += 2) {
      const waveY = Math.round(24 + Math.sin(x * 0.08) * 6);
      ctx.fillStyle = 'rgba(34,211,238,0.28)';
      ctx.fillRect(x, waveY, 2, 12);
      ctx.fillStyle = 'rgba(52,211,153,0.25)';
      ctx.fillRect(x, waveY + 4, 2, 7);
      ctx.fillStyle = 'rgba(168,85,247,0.18)';
      ctx.fillRect(x, waveY - 3, 2, 5);
    }

    // 95 ngôi sao Pixel đa kích cỡ & đa sắc
    const starCols = ['#ffffff', '#fef9c3', '#bae6fd', '#e9d5ff'];
    for (let i = 0; i < 95; i++) {
      const sx = (i * 53 + 7) % W;
      const sy = 3 + ((i * 29 + 5) % 56);
      ctx.fillStyle = starCols[i % starCols.length];
      ctx.fillRect(sx, sy, 1, 1);
      if (i % 11 === 0) {
        // Ngôi sao sáng hình chữ thập nhỏ
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }

    // Mặt trăng lưỡi liềm Pixel phát hào quang dịu mắt
    drawPixelCircle(196, 24, 15, '#bae6fd', 0.18);
    drawPixelCircle(196, 24, 8, '#fef08a', 1);
    drawPixelCircle(200, 22, 7, '#061029', 1);
  }

  const tex = makeNearestTexture(canvas);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Texture đường nhựa nội bộ Pixel Art có vạch kẻ nét đứt trắng sắc nét.
 */
export function makePixelRoadTexture(repeatX = 12, repeatY = 1) {
  const key = `road|${repeatX}|${repeatY}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 32, 32);
  // Hạt nhựa pixel
  ctx.fillStyle = '#1e293b';
  for (let y = 0; y < 32; y += 4) {
    for (let x = (y % 8 === 0 ? 0 : 2); x < 32; x += 6) {
      ctx.fillRect(x, y, 2, 1);
    }
  }
  // Lề đường sáng hai bên
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 32, 2);
  ctx.fillRect(0, 30, 32, 2);
  // Vạch kẻ phân làn nét đứt giữa đường
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(4, 15, 14, 2);

  const tex = makeNearestTexture(canvas, repeatX, repeatY);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Texture bãi cỏ / thảm thực vật khuôn viên công nghệ Pixel Art.
 */
export function makePixelGrassTexture(repeatX = 24, repeatY = 24) {
  const key = `grass|${repeatX}|${repeatY}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, 0, 16, 2);
  ctx.fillRect(3, 5, 3, 2);
  ctx.fillRect(10, 9, 4, 2);
  ctx.fillRect(2, 13, 3, 2);
  ctx.fillStyle = '#86efac';
  ctx.fillRect(6, 3, 2, 1);
  ctx.fillRect(12, 13, 2, 1);

  const tex = makeNearestTexture(canvas, repeatX, repeatY);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Mặt kính tòa cao ốc văn phòng nền (Background Skyline) dạng Pixel Art.
 */
export function makePixelFacadeTexture(mode = 'day') {
  const key = `facade|${mode}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = mode === 'night' ? '#0b1120' : mode === 'sunset' ? '#1e293b' : '#334155';
  ctx.fillRect(0, 0, 16, 32);

  for (let y = 2; y < 30; y += 4) {
    for (let x = 2; x < 14; x += 4) {
      if (mode === 'night') {
        const lit = (x * 5 + y * 3) % 4 !== 0;
        ctx.fillStyle = lit ? ((x + y) % 6 === 0 ? '#22d3ee' : '#fde047') : '#1e293b';
      } else if (mode === 'sunset') {
        const lit = (x * 3 + y * 5) % 3 !== 0;
        ctx.fillStyle = lit ? ((x + y) % 4 === 0 ? '#38bdf8' : '#fde68a') : '#0f172a';
      } else {
        ctx.fillStyle = (x + y) % 4 === 0 ? '#bae6fd' : '#7dd3fc';
      }
      ctx.fillRect(x, y, 3, 2);
    }
  }

  const tex = makeNearestTexture(canvas, 2, 4);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Biển hiệu cổng chính "NOVA ENTERPRISE · TECH TOWER" phong cách Pixel Art.
 */
export function makePixelTowerSignTexture() {
  const key = 'tower-sign';
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 200, 48);
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(2, 2, 196, 44);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(4, 4, 192, 40);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px monospace, Consolas, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ NOVA TECH MEDIA', 100, 20);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 9px monospace, Consolas, sans-serif';
  ctx.fillText('QUẢN TRỊ CÔNG TY TRUYỀN THÔNG', 100, 36);

  const tex = makeNearestTexture(canvas);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Biển số tầng Pixel Art gắn mặt tiền từng tầng (TẦNG 1 .. TẦNG 4).
 */
export function makePixelFloorSignTexture(label, subtitle = '', accentHex = '#06B6D4') {
  const key = `floor-sign|${label}|${accentHex}`;
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 44;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 160, 44);
  ctx.fillStyle = accentHex;
  ctx.fillRect(2, 2, 156, 40);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(4, 4, 152, 36);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px monospace, Consolas, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 80, 19);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 8px monospace, Consolas, sans-serif';
  ctx.fillText(subtitle.toUpperCase().slice(0, 24), 80, 33);

  const tex = makeNearestTexture(canvas);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Texture bãi đỗ trực thăng (Helipad H phát sáng) trên tầng thượng Sky-Deck.
 */
export function makePixelHelipadTexture() {
  const key = 'pixel-helipad-h';
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, size, size);

  // Viền khung kỹ thuật ngoài
  ctx.fillStyle = '#334155';
  ctx.fillRect(2, 2, size - 4, size - 4);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(5, 5, size - 10, size - 10);

  // Vòng tròn phát sáng Cyan (vẽ dạng ô pixel rời)
  const cx = 32;
  const cy = 32;
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const d = Math.hypot(x + 1 - cx, y + 1 - cy);
      if (d >= 20 && d <= 23.5) {
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(x, y, 2, 2);
      } else if (d >= 18 && d < 20) {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Chữ H phát sáng màu vàng-trắng ở trung tâm
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(21, 18, 5, 28);
  ctx.fillRect(38, 18, 5, 28);
  ctx.fillRect(26, 29, 12, 6);

  // 4 góc đánh dấu an toàn
  ctx.fillStyle = '#facc15';
  for (const [gx, gy] of [[6, 6], [52, 6], [6, 52], [52, 52]]) {
    ctx.fillRect(gx, gy, 6, 6);
  }

  const tex = makeNearestTexture(canvas);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Mặt đồng hồ Pixel Art cho Tháp Đồng Hồ khu đô thị.
 */
export function makePixelClockTexture() {
  const key = 'pixel-clock-face';
  if (TEXTURE_CACHE.has(key)) return TEXTURE_CACHE.get(key);

  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(4, 4, size - 8, size - 8);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(4, 4, size - 8, 2);
  ctx.fillRect(4, size - 6, size - 8, 2);
  ctx.fillRect(4, 4, 2, size - 8);
  ctx.fillRect(size - 6, 4, 2, size - 8);

  // Vạch giờ 12, 3, 6, 9
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(22, 8, 4, 5);
  ctx.fillRect(22, 35, 4, 5);
  ctx.fillRect(8, 22, 5, 4);
  ctx.fillRect(35, 22, 5, 4);

  // Kim giờ & kim phút
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(23, 13, 2, 12);
  ctx.fillRect(23, 23, 11, 2);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(22, 22, 4, 4);

  const tex = makeNearestTexture(canvas);
  TEXTURE_CACHE.set(key, tex);
  return tex;
}
