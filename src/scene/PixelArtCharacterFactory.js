import * as THREE from 'three';
import { makePixelCircleTexture } from './PixelTextureGenerator.js';

const GRID_W = 28;
const GRID_H = 36;
const OUTLINE_COLOR = '#111827';

let sharedShadowMat = null;

function toHex(color, fallback = '#3b82f6') {
  if (typeof color === 'number') {
    return '#' + color.toString(16).padStart(6, '0');
  }
  if (typeof color === 'string' && color.startsWith('#')) {
    return color;
  }
  return fallback;
}

function shadeHex(hex, amount) {
  const clean = toHex(hex).slice(1);
  const num = parseInt(clean, 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/**
 * Lưới pixel 28x36 tạo sprite sắc nét, hỗ trợ tự động viền đen 1px (PIXEL OUTLINE)
 * và xuất ra THREE.CanvasTexture với NearestFilter để giữ nguyên ô vuông pixel.
 */
class PixelGrid {
  constructor(w = GRID_W, h = GRID_H) {
    this.w = w;
    this.h = h;
    this.cells = Array.from({ length: h }, () => Array(w).fill(null));
  }

  set(x, y, color) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.cells[iy][ix] = color;
  }

  get(x, y) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return null;
    return this.cells[y][x];
  }

  rect(x, y, w, h, color) {
    for (let py = y; py < y + h; py++) {
      for (let px = x; px < x + w; px++) {
        this.set(px, py, color);
      }
    }
  }

  applyOutline(outlineColor = OUTLINE_COLOR) {
    const toOutline = [];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.cells[y][x] !== null) continue;
        for (const [dx, dy] of dirs) {
          const neighbor = this.get(x + dx, y + dy);
          if (neighbor !== null && neighbor !== outlineColor) {
            toOutline.push([x, y]);
            break;
          }
        }
      }
    }
    for (const [x, y] of toOutline) {
      this.cells[y][x] = outlineColor;
    }
  }

  toCanvasTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.w, this.h);

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.cells[y][x];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
}

function getFloorShadowMaterial() {
  if (sharedShadowMat) return sharedShadowMat;
  const tex = makePixelCircleTexture('#0f172a', { ringOnly: false, alpha: 0.34 });
  sharedShadowMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  return sharedShadowMat;
}

function drawHead(g, dy, opts) {
  const skin = toHex(opts.skin, '#f5d6ba');
  const skinShadow = shadeHex(skin, -24);
  const hair = toHex(opts.hairColor, '#292524');
  const hairHi = shadeHex(hair, 28);
  const hairSh = shadeHex(hair, -22);

  // Tai trái (góc nhìn 3/4 hướng phải)
  g.rect(9, 14 + dy, 1, 2, skinShadow);

  // Khuôn mặt chibi gọn 8x8
  g.rect(10, 11 + dy, 8, 7, skin);
  g.rect(11, 18 + dy, 6, 1, skin);
  g.rect(10, 16 + dy, 1, 2, skinShadow);

  // Đôi mắt sắc nét + má hồng + miệng nhỏ
  g.rect(12, 14 + dy, 1, 2, OUTLINE_COLOR);
  g.rect(15, 14 + dy, 1, 2, OUTLINE_COLOR);
  g.set(11, 16 + dy, '#fda4af');
  g.set(16, 16 + dy, '#fda4af');
  if (opts.smile !== false) {
    g.rect(13, 17 + dy, 2, 1, '#b45309');
  }

  // Kính (Director / Technical / Finance)
  if (opts.hasGlasses) {
    g.set(11, 14 + dy, '#38bdf8');
    g.set(13, 14 + dy, OUTLINE_COLOR);
    g.set(14, 14 + dy, OUTLINE_COLOR);
    g.set(16, 14 + dy, '#38bdf8');
  }

  // Kiểu tóc
  const hs = opts.hairStyle || 'sidepart';
  if (hs === 'beanie') {
    const hat = '#dc2626';
    const hatHi = '#ef4444';
    const hatBr = '#991b1b';
    g.rect(12, 6 + dy, 3, 2, '#f8fafc');
    g.rect(10, 8 + dy, 8, 2, hat);
    g.rect(11, 8 + dy, 5, 1, hatHi);
    g.rect(9, 10 + dy, 10, 2, hatBr);
    g.rect(9, 11 + dy, 2, 3, hair);
    // Râu ngắn cá tính cho Marketing
    g.rect(10, 17 + dy, 1, 1, hairSh);
    g.rect(12, 18 + dy, 4, 1, hairSh);
  } else if (hs === 'cap') {
    g.rect(10, 9 + dy, 8, 2, '#1e3a8a');
    g.rect(11, 9 + dy, 5, 1, '#3b82f6');
    g.rect(10, 11 + dy, 10, 1, '#0f172a');
    g.rect(9, 12 + dy, 2, 2, hair);
  } else if (hs === 'bun') {
    g.rect(9, 7 + dy, 4, 3, hair);
    g.set(10, 7 + dy, hairHi);
    g.rect(10, 10 + dy, 8, 2, hair);
    g.set(11, 10 + dy, hairHi);
    g.set(14, 10 + dy, hairHi);
    g.rect(9, 11 + dy, 1, 4, hairSh);
    g.set(11, 12 + dy, hair);
    g.set(16, 12 + dy, hair);
  } else if (hs === 'bob') {
    g.rect(10, 9 + dy, 8, 3, hair);
    g.rect(11, 9 + dy, 5, 1, hairHi);
    g.rect(9, 11 + dy, 1, 6, hairSh);
    g.rect(17, 11 + dy, 1, 4, hair);
    g.set(13, 12 + dy, hair);
  } else if (hs === 'wavy') {
    g.rect(10, 9 + dy, 8, 3, hair);
    g.rect(12, 9 + dy, 4, 1, hairHi);
    g.rect(8, 11 + dy, 2, 8, hairSh);
    g.rect(17, 11 + dy, 1, 5, hair);
  } else if (hs === 'shortfade') {
    g.rect(10, 9 + dy, 8, 2, hair);
    g.rect(12, 9 + dy, 4, 1, hairHi);
    g.rect(10, 11 + dy, 7, 1, hair);
    g.rect(9, 11 + dy, 1, 3, hairSh);
    g.set(16, 12 + dy, hair);
  } else {
    // sidepart
    g.rect(10, 9 + dy, 8, 2, hair);
    g.rect(11, 9 + dy, 4, 1, hairHi);
    g.rect(10, 11 + dy, 8, 1, hair);
    g.rect(9, 11 + dy, 1, 3, hairSh);
    g.set(11, 12 + dy, hair);
    g.set(12, 12 + dy, hair);
  }

  // Tai nghe tổng đài CRM
  if (opts.roleTag === 'crm') {
    g.rect(11, 8 + dy, 6, 1, '#475569');
    g.rect(9, 12 + dy, 2, 4, '#64748b');
    g.set(9, 13 + dy, '#38bdf8');
    g.rect(10, 16 + dy, 3, 1, OUTLINE_COLOR);
  }
}

function drawTorsoAndArms(g, dy, opts, pose) {
  const outfit = toHex(opts.outfit, '#3b82f6');
  const outfitHi = shadeHex(outfit, 24);
  const outfitSh = shadeHex(outfit, -26);
  const tie = toHex(opts.tie, '#06b6d4');
  const skin = toHex(opts.skin, '#f5d6ba');

  const isHoodie = opts.roleTag === 'technical';

  // Thân áo 8x8
  g.rect(10, 19 + dy, 8, 8, outfit);
  g.rect(10, 19 + dy, 1, 8, outfitSh);
  g.rect(17, 20 + dy, 1, 6, outfitHi);

  if (isHoodie) {
    // Cổ hoodie & dây rút trắng
    g.rect(11, 19 + dy, 6, 2, outfitSh);
    g.rect(12, 21 + dy, 1, 3, '#f8fafc');
    g.rect(15, 21 + dy, 1, 3, '#f8fafc');
    g.rect(11, 25 + dy, 6, 2, outfitSh);
  } else {
    // Cổ sơ mi trắng + cà vạt công sở
    g.rect(12, 19 + dy, 4, 2, '#f8fafc');
    g.rect(13, 20 + dy, 2, 5, tie);
    g.rect(10, 26 + dy, 8, 1, '#334155');
    g.rect(13, 26 + dy, 2, 1, '#fbbf24');
  }

  // Tay trái & tay phải theo động tác
  const armOffset = pose.walkStep === 1 ? -1 : pose.walkStep === 2 ? 1 : 0;
  // Tay trái (phía sau)
  g.rect(8, 20 + dy + armOffset, 2, 5, outfitSh);
  g.rect(8, 25 + dy + armOffset, 2, 1, skin);

  // Tay phải (phía trước)
  if (pose.raiseRightArm) {
    g.rect(18, 19 + dy, 2, 3, outfit);
    g.rect(20, 18 + dy, 1, 2, skin);
  } else if (pose.holdForward) {
    g.rect(18, 21 + dy, 3, 2, outfit);
    g.rect(20, 22 + dy, 2, 2, skin);
  } else {
    g.rect(18, 20 + dy - armOffset, 2, 5, outfit);
    g.rect(18, 25 + dy - armOffset, 2, 1, skin);
  }
}

function drawLegsAndShoes(g, dy, opts, walkStep) {
  const pants = toHex(opts.pants, '#1e293b');
  const pantsSh = shadeHex(pants, -16);
  const skin = toHex(opts.skin, '#f5d6ba');
  const shoe = '#1e293b';
  const shoeHi = '#475569';

  if (opts.useSkirt) {
    g.rect(10, 27 + dy, 8, 4, pants);
    g.rect(10, 27 + dy, 1, 4, pantsSh);
    const legTop = 31 + dy;
    const legH = Math.max(1, 33 - legTop);
    if (walkStep === 1) {
      g.rect(11, legTop, 1, legH, skin);
      g.rect(16, legTop, 1, Math.max(1, 32 - legTop), skin);
      g.rect(10, 33, 3, 2, shoe);
      g.rect(15, 32, 3, 2, shoe);
    } else if (walkStep === 2) {
      g.rect(11, legTop, 1, Math.max(1, 32 - legTop), skin);
      g.rect(15, legTop, 1, legH, skin);
      g.rect(11, 32, 2, 2, shoe);
      g.rect(15, 33, 3, 2, shoe);
    } else {
      g.rect(11, legTop, 1, legH, skin);
      g.rect(15, legTop, 1, legH, skin);
      g.rect(11, 33, 2, 2, shoe);
      g.rect(15, 33, 2, 2, shoe);
    }
    return;
  }

  const legTop = 27 + dy;
  const fullLegH = Math.max(3, 33 - legTop);
  const liftedLegH = Math.max(3, 32 - legTop);

  if (walkStep === 1) {
    // Chân trái bước tới, chân phải lùi nhẹ
    g.rect(10, legTop, 3, fullLegH, pants);
    g.rect(14, legTop, 3, liftedLegH, pantsSh);
    g.rect(10, 33, 3, 2, shoe);
    g.set(11, 33, shoeHi);
    g.rect(14, 32, 3, 2, shoe);
  } else if (walkStep === 2) {
    // Chân phải bước tới, chân trái lùi nhẹ
    g.rect(11, legTop, 3, liftedLegH, pantsSh);
    g.rect(14, legTop, 3, fullLegH, pants);
    g.rect(11, 32, 3, 2, shoe);
    g.rect(14, 33, 4, 2, shoe);
    g.set(15, 33, shoeHi);
  } else {
    // Đứng thẳng vững vàng: đế giày kết thúc ở y = 34 -> viền đen ở y = 35 chạm sàn
    g.rect(10, legTop, 3, fullLegH, pants);
    g.rect(14, legTop, 3, fullLegH, pantsSh);
    g.rect(13, legTop + 1, 1, Math.max(2, fullLegH - 1), OUTLINE_COLOR);
    g.rect(10, 33, 3, 2, shoe);
    g.rect(14, 33, 4, 2, shoe);
    g.set(11, 33, shoeHi);
    g.set(15, 33, shoeHi);
  }
}

function drawStandingProp(g, dy, opts, frameIdx, isActive) {
  const roleTag = opts.roleTag;
  const propTag = opts.propTag;

  if (roleTag === 'director') {
    // Cặp da điều hành bên tay trái + điện thoại giơ lên bên tay phải
    g.rect(5, 24 + dy, 4, 5, '#78350f');
    g.rect(6, 25 + dy, 2, 2, '#b45309');
    g.rect(6, 23 + dy, 2, 1, '#451a03');
    // Điện thoại sáng màn hình
    g.rect(20, 15 + dy, 3, 4, '#0f172a');
    g.rect(21, 16 + dy, 1, 2, isActive && frameIdx === 1 ? '#38bdf8' : '#0284c7');
  } else if (roleTag === 'sales') {
    // Bảng biểu đồ tăng trưởng mũi tên xanh + cặp chốt đơn
    g.rect(19, 17 + dy, 8, 7, '#f8fafc');
    g.rect(19, 17 + dy, 8, 1, '#cbd5e1');
    g.rect(20, 22 + dy, 1, 1, '#16a34a');
    g.rect(21, 21 + dy, 2, 1, '#16a34a');
    g.rect(23, 20 + dy, 1, 1, '#16a34a');
    g.rect(24, 19 + dy, 2, 2, isActive && frameIdx === 1 ? '#4ade80' : '#22c55e');
    // Chân giá vẽ mini
    g.rect(20, 24 + dy, 1, 5, '#64748b');
    g.rect(25, 24 + dy, 1, 5, '#64748b');
  } else if (roleTag === 'crm') {
    // Cầm máy tính bảng chăm sóc khách hàng
    g.rect(19, 20 + dy, 5, 6, '#94a3b8');
    g.rect(20, 21 + dy, 3, 4, isActive && frameIdx === 1 ? '#67e8f9' : '#e0f2fe');
    g.set(21, 22 + dy, '#0284c7');
  } else if (roleTag === 'marketing') {
    // Cầm laptop ý tưởng
    g.rect(16, 22 + dy, 6, 4, '#cbd5e1');
    g.rect(17, 23 + dy, 4, 2, '#f8fafc');
    g.set(19, 24 + dy, '#8b5cf6');
  } else if (roleTag === 'finance') {
    // Cầm sổ bảng tính tài chính + bút đỏ kiểm toán
    g.rect(18, 20 + dy, 5, 6, '#b45309');
    g.rect(19, 21 + dy, 3, 4, '#fffbeb');
    g.set(20, 22 + dy, '#10b981');
    g.set(20, 23 + dy, '#0f172a');
    g.rect(7, 22 + dy, 2, 3, '#ef4444');
  } else if (roleTag === 'hr') {
    // Ôm bộ hồ sơ nhân sự / onboarding
    g.rect(17, 21 + dy, 6, 5, '#d97706');
    g.rect(18, 20 + dy, 2, 1, '#22c55e');
    g.rect(20, 20 + dy, 2, 1, '#f43f5e');
    g.rect(18, 22 + dy, 4, 3, '#fef3c7');
  } else if (roleTag === 'technical') {
    // Ôm laptop công nghệ
    g.rect(16, 22 + dy, 7, 4, '#94a3b8');
    g.rect(17, 23 + dy, 5, 2, '#0f172a');
    g.set(18, 23 + dy, '#4ade80');
    g.set(20, 24 + dy, '#38bdf8');
  } else if (propTag === 'box') {
    // Nhân viên vận chuyển / kho cầm thùng hồ sơ đầy màu sắc
    g.rect(15, 21 + dy, 8, 5, '#b45309');
    g.rect(16, 22 + dy, 6, 3, '#d97706');
    g.rect(16, 19 + dy, 2, 2, '#22c55e');
    g.rect(19, 19 + dy, 2, 2, '#3b82f6');
    g.rect(21, 20 + dy, 2, 1, '#f59e0b');
  } else if (propTag === 'clipboard') {
    g.rect(19, 21 + dy, 4, 5, '#92400e');
    g.rect(20, 22 + dy, 2, 3, '#f8fafc');
  } else if (propTag === 'tablet') {
    g.rect(19, 21 + dy, 4, 5, '#475569');
    g.rect(20, 22 + dy, 2, 3, '#bae6fd');
  } else if (propTag === 'coffee') {
    g.rect(19, 23 + dy, 3, 3, '#0ea5e9');
    g.rect(20, 22 + dy, 1, 1, '#f8fafc');
  } else if (propTag === 'walkie') {
    g.rect(19, 20 + dy, 2, 5, '#0f172a');
    g.set(20, 19 + dy, '#38bdf8');
  }
}

function drawFloatingEffects(g, dy, opts, frameIdx, isActive) {
  const roleTag = opts.roleTag;
  const flicker = frameIdx === 1;

  // Kỹ thuật: các hạt tín hiệu code xanh bay quanh laptop
  if (roleTag === 'technical') {
    const dots = flicker
      ? [[22, 18], [24, 15], [21, 13]]
      : [[23, 19], [25, 16], [20, 14]];
    dots.forEach(([x, y]) => g.set(x, y + dy, '#22c55e'));
  }

  // Marketing / AI Agent khi Active: bóng đèn sáng tạo 💡 hoặc bong bóng suy nghĩ pixel
  if (roleTag === 'marketing' || isActive) {
    const bx = 18;
    const by = 0;
    // Bong bóng pixel viền đen nền trắng sắc nét
    g.rect(bx + 1, by, 7, 1, OUTLINE_COLOR);
    g.rect(bx, by + 1, 1, 6, OUTLINE_COLOR);
    g.rect(bx + 8, by + 1, 1, 6, OUTLINE_COLOR);
    g.rect(bx + 1, by + 7, 7, 1, OUTLINE_COLOR);
    g.rect(bx + 1, by + 1, 7, 6, '#ffffff');
    g.set(bx + 2, by + 8, OUTLINE_COLOR);
    g.set(bx + 1, by + 9, OUTLINE_COLOR);

    if (roleTag === 'marketing') {
      // Bóng đèn vàng nhỏ bên trong
      const bulb = flicker ? '#fef08a' : '#facc15';
      g.rect(bx + 3, by + 2, 3, 3, bulb);
      g.set(bx + 4, by + 1, '#f59e0b');
      g.rect(bx + 3, by + 5, 3, 1, '#64748b');
    } else {
      // 3 chấm suy nghĩ cyan/xanh dương đang nhảy
      const cols = ['#2563eb', '#06b6d4', '#14b8a6'];
      cols.forEach((c, idx) => {
        const jump = flicker && idx === 1 ? -1 : !flicker && idx === 2 ? -1 : 0;
        g.set(bx + 2 + idx * 2, by + 4 + jump, c);
      });
    }
  }
}

function drawSeatedWorkerGrid(opts, frameIdx, isActive = false) {
  const g = new PixelGrid(GRID_W, GRID_H);
  // Đầu & thân trên căn khớp để phần đùi ngồi nằm ở hàng y=26 (~0.45m trên mặt ghế 3D),
  // tay đặt ở hàng y=19..21 (~0.75m ngang mặt bàn 3D) và đế giày chạm sàn y=35 (0m).
  const dy = 2;
  drawHead(g, dy, opts);

  const outfit = toHex(opts.outfit, '#22c55e');
  const outfitSh = shadeHex(outfit, -26);
  const pants = toHex(opts.pants, '#1e293b');
  const pantsSh = shadeHex(pants, -18);
  const tie = toHex(opts.tie, '#ffffff');
  const skin = toHex(opts.skin, '#f5d6ba');

  // Thân áo ngồi ngay ngắn trên ghế 3D
  g.rect(10, 19 + dy, 7, 6, outfit);
  g.rect(10, 19 + dy, 1, 6, outfitSh);
  if (opts.roleTag === 'technical') {
    g.rect(11, 19 + dy, 5, 2, outfitSh);
    g.rect(12, 21 + dy, 1, 3, '#f8fafc');
  } else {
    g.rect(12, 19 + dy, 3, 2, '#f8fafc');
    g.rect(13, 20 + dy, 1, 4, tie);
  }

  // Đùi & cẳng chân gập 90 độ đặt lên mặt ghế, bàn chân chạm sàn y=34..35
  g.rect(10, 27, 8, 3, pants);
  g.rect(10, 29, 7, 1, pantsSh);
  g.rect(15, 28, 3, 5, pants);
  g.rect(15, 33, 4, 2, '#1e293b');
  g.set(16, 33, '#475569');

  // Tay đặt lên bàn/gõ phím chuyển động nhẹ giữa frame 0 và 1
  const handY = frameIdx === 1 ? 21 : 22;
  g.rect(14, 20, 4, 2, outfit);
  g.rect(18, handY, 2, 2, skin);

  g.applyOutline();
  if (isActive || opts.roleTag === 'marketing') {
    drawFloatingEffects(g, dy, opts, frameIdx, isActive);
  }
  return g.toCanvasTexture();
}

function buildStandingTexture(opts, pose, frameIdx, isActive = false) {
  const g = new PixelGrid(GRID_W, GRID_H);
  const dy = pose.dy || 0;
  drawHead(g, dy, opts);
  drawTorsoAndArms(g, dy, opts, pose);
  drawLegsAndShoes(g, dy, opts, pose.walkStep || 0);
  drawStandingProp(g, dy, opts, frameIdx, isActive);
  g.applyOutline();
  drawFloatingEffects(g, dy, opts, frameIdx, isActive);
  return g.toCanvasTexture();
}

/**
 * Tạo nhân vật Pixel Art đồng bộ cho cả 7 AI Agent và 28 Nhân sự văn phòng.
 */
export function createPixelCharacterSprite(options = {}) {
  const isAgent = Boolean(options.isAgent);
  const roleTag = options.roleTag || null;
  const useSkirt =
    options.useSkirt ??
    (roleTag === 'crm' || roleTag === 'finance' || options.hairStyle === 'bun' || options.hairStyle === 'bob');

  const spriteOpts = {
    ...options,
    roleTag,
    useSkirt,
    hasGlasses: options.hasGlasses ?? (roleTag === 'director' || roleTag === 'technical'),
    hairStyle: roleTag === 'marketing' ? 'beanie' : options.hairStyle || 'sidepart',
  };

  const basePose = {
    dy: 0,
    walkStep: 0,
    raiseRightArm: roleTag === 'director',
    holdForward:
      roleTag === 'crm' ||
      roleTag === 'marketing' ||
      roleTag === 'finance' ||
      roleTag === 'hr' ||
      roleTag === 'technical' ||
      roleTag === 'sales' ||
      Boolean(spriteOpts.propTag),
  };

  const idleFrames = [
    buildStandingTexture(spriteOpts, { ...basePose, dy: 0 }, 0, false),
    buildStandingTexture(spriteOpts, { ...basePose, dy: 1 }, 1, false),
  ];
  const walkFrames = [
    buildStandingTexture(spriteOpts, { ...basePose, dy: 0, walkStep: 1 }, 0, false),
    buildStandingTexture(spriteOpts, { ...basePose, dy: -1, walkStep: 0 }, 1, false),
    buildStandingTexture(spriteOpts, { ...basePose, dy: 0, walkStep: 2 }, 0, false),
    buildStandingTexture(spriteOpts, { ...basePose, dy: -1, walkStep: 0 }, 1, false),
  ];
  const activeFrames = [
    buildStandingTexture(spriteOpts, { ...basePose, dy: 0 }, 0, true),
    buildStandingTexture(spriteOpts, { ...basePose, dy: -1 }, 1, true),
  ];
  const sittingFrames = [
    drawSeatedWorkerGrid(spriteOpts, 0, false),
    drawSeatedWorkerGrid(spriteOpts, 1, false),
  ];
  const sittingActiveFrames = [
    drawSeatedWorkerGrid(spriteOpts, 0, true),
    drawSeatedWorkerGrid(spriteOpts, 1, true),
  ];

  const root = new THREE.Group();

  // Bóng đổ pixel trên sàn dưới chân sprite 2.5D
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(isAgent ? 1.04 : 0.9, isAgent ? 0.72 : 0.62),
    getFloorShadowMaterial()
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.018;
  root.add(shadowMesh);

  const spriteHeight = isAgent ? 1.8 : 1.66;
  const spriteWidth = spriteHeight * (GRID_W / GRID_H);

  const initialFrame = options.isSitting ? sittingFrames[0] : idleFrames[0];
  const spriteMat = new THREE.SpriteMaterial({
    map: initialFrame,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.center.set(0.5, 0);
  sprite.position.set(0, 0, 0);
  sprite.scale.set(spriteWidth, spriteHeight, 1);
  sprite.renderOrder = 4;
  root.add(sprite);

  let currentFacingRight = true;
  let currentTex = initialFrame;

  const updateFrame = (mode, timeSec, facingRight = true) => {
    let frames = idleFrames;
    let fps = 2.4;
    if (mode === 'walk') {
      frames = walkFrames;
      fps = 7.5;
    } else if (mode === 'active') {
      frames = activeFrames;
      fps = 3.6;
    } else if (mode === 'sitting') {
      frames = sittingFrames;
      fps = 2.2;
    } else if (mode === 'sitting_active') {
      frames = sittingActiveFrames;
      fps = 3.4;
    }

    const idx = Math.floor(timeSec * fps) % frames.length;
    const nextTex = frames[idx];
    if (nextTex !== currentTex) {
      currentTex = nextTex;
      spriteMat.map = nextTex;
      spriteMat.needsUpdate = true;
    }
    if (facingRight !== currentFacingRight) {
      currentFacingRight = facingRight;
      sprite.scale.x = facingRight ? spriteWidth : -spriteWidth;
    }
    shadowMesh.visible = mode !== 'sitting' && mode !== 'sitting_active';
  };

  const dispose = () => {
    const unique = new Set([
      ...idleFrames,
      ...walkFrames,
      ...activeFrames,
      ...sittingFrames,
      ...sittingActiveFrames,
    ]);
    unique.forEach((t) => t.dispose());
    spriteMat.dispose();
  };

  return {
    spriteRoot: root,
    sprite,
    spriteMat,
    shadowMesh,
    spriteWidth,
    spriteHeight,
    updateFrame,
    dispose,
  };
}
