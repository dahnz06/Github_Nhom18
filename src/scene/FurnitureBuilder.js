import * as THREE from 'three';
import { OFFICE_ZONES } from '../config/zones.js';
import { NOVA_THEME } from '../config/novaTheme.js';
import { getFloorByNumber, getFloorForZone } from '../config/floors.js';
import { chairManager } from '../state/ChairManager.js';
import {
  makePixelBoardTexture,
  makePixelNovaLogoTexture,
  makePixelServerFrontTexture,
  makePixelTileTexture,
  makePixelZonePlateTexture,
} from './PixelTextureGenerator.js';

/**
 * Dựng toàn bộ nội thất, vách ngăn, thiết bị và đạo cụ cho 10 khu vực NOVA ENTERPRISE
 * theo phong cách Voxel / Pixel Art (NearestFilter) đồng bộ 100% với nhân vật Pixel Art,
 * đồng thời đăng ký đầy đủ hệ thống neo ghế (ChairManager) cho 7 AI Agent & 28 Nhân sự.
 */
export class FurnitureBuilder {
  constructor(furnitureGroup, officeScene = null) {
    this.rootGroup = furnitureGroup;
    this.officeScene = officeScene;
    this.group = furnitureGroup;
    this.floorContainers = {};
    this.emblemGroup = null;
    this.hologramGlobe = null;
    this.serverRackFronts = [];
    this.serverRackLeds = [];
    this.serverAlertActive = false;
    this._chairSeq = 0;
    chairManager.clear();
    this._initMaterials();
    this._initFloorContainers();
    this._buildAllZonesContent();
    this._buildCentralNovaMedallion();
  }

  _initFloorContainers() {
    for (const fNum of [1, 2, 3, 4]) {
      const fl = getFloorByNumber(fNum);
      const fg = new THREE.Group();
      fg.position.set(...fl.offset);
      const parent = this.officeScene?.getFloorLayer
        ? this.officeScene.getFloorLayer(fNum, 'furniture')
        : this.rootGroup;
      parent.add(fg);
      this.floorContainers[fNum] = fg;
    }
  }

  _useFloor(floorNum) {
    this.group = this.floorContainers[floorNum] || this.rootGroup;
  }

  setServerAlert(active = false) {
    this.serverAlertActive = Boolean(active);
    if (!this.serverAlertActive) {
      for (const m of this.serverRackFronts) {
        m.material.color.setHex(0xffffff);
      }
    }
  }

  update(t) {
    if (this.emblemGroup) {
      this.emblemGroup.rotation.z = Math.floor(t * 6) * 0.08;
      this.emblemGroup.children[1].rotation.y = t * 0.9;
    }
    if (this.hologramGlobe) {
      this.hologramGlobe.rotation.y = t * 0.85;
      this.hologramGlobe.position.y = 1.28 + Math.sin(t * 2.4) * 0.08;
    }
    if (this.serverRackLeds.length > 0 && !this.serverAlertActive) {
      for (let i = 0; i < this.serverRackLeds.length; i++) {
        const pulse = Math.sin(t * 4.5 + i * 1.1) > 0;
        this.serverRackLeds[i].material.color.setHex(
          i % 2 === 0 ? (pulse ? 0x22d3ee : 0x0284c7) : (pulse ? 0xc084fc : 0x7e22ce)
        );
      }
    }
    if (this.serverAlertActive && this.serverRackFronts.length > 0) {
      const flash = Math.sin(t * 10) > 0;
      for (let i = 0; i < this.serverRackFronts.length; i++) {
        this.serverRackFronts[i].material.color.setHex(
          (flash ? i % 2 === 0 : i % 2 === 1) ? 0xff4d4f : 0xfbbf24
        );
      }
    }
  }

  _initMaterials() {
    const { colors } = NOVA_THEME;
    const pix = (col, style, rx = 1, ry = 1) =>
      new THREE.MeshStandardMaterial({
        map: makePixelTileTexture(col, style, rx, ry),
        roughness: 0.72,
        metalness: 0.04,
      });

    this.mat = {
      deskWood: pix(0xd6b084, 'wood', 2, 1),
      walnutWood: pix(0x8b5a34, 'wood', 3, 2),
      deskCream: pix(0xf8fafc, 'wall', 2, 1),
      deskLeg: pix(0xcbd5e1, 'cabinet', 1, 1),
      execDesk: pix(0x7c4d2b, 'wood', 4, 2),
      slatWood: pix(0xc8965c, 'wood', 1, 3),
      leatherNavy: pix(0x1e3a8a, 'upholstery', 2, 2),
      leatherCognac: pix(0xb4693e, 'upholstery', 2, 2),
      goldTrim: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.35 }),
      chairBlue: pix(0x60a5fa, 'upholstery', 1, 1),
      chairMint: pix(0x5eead4, 'upholstery', 1, 1),
      chairPurple: pix(0xc084fc, 'upholstery', 1, 1),
      chairEmerald: pix(0x34d399, 'upholstery', 1, 1),
      chairRose: pix(0xfda4af, 'upholstery', 1, 1),
      sofaOat: pix(0xf1f5f9, 'upholstery', 3, 1),
      sofaMint: pix(0x99f6e4, 'upholstery', 3, 1),
      sofaRose: pix(0xffe4e6, 'upholstery', 3, 1),
      pillowYellow: pix(0xfde68a, 'upholstery', 1, 1),
      pillowPink: pix(0xfbcfe8, 'upholstery', 1, 1),
      poufCoral: pix(0xfb7185, 'upholstery', 1, 1),
      poufYellow: pix(0xfacc15, 'upholstery', 1, 1),
      poufViolet: pix(0xa78bfa, 'upholstery', 1, 1),
      rugWarm: pix(0xefe5d5, 'rug', 4, 3),
      rugMint: pix(0xdff8f3, 'rug', 4, 3),
      rugNavy: pix(0xdbeafe, 'rug', 4, 3),
      rugLavender: pix(0xf3e8ff, 'rug', 4, 3),
      rugPeach: pix(0xffe4e6, 'rug', 4, 3),
      cabinet: pix(0xf8fafc, 'cabinet', 1, 2),
      cabinetWood: pix(0xd6b084, 'wood', 2, 1),
      monitorFrame: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4 }),
      monitorDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }),
      glass: new THREE.MeshBasicMaterial({
        map: makePixelTileTexture(colors.glassTint, 'glass', 4, 1),
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
      mullion: pix(0x94a3b8, 'cabinet', 2, 1),
      potPeach: pix(0xe2a878, 'wall', 1, 1),
      potCream: pix(0xf8fafc, 'wall', 1, 1),
      trunk: pix(0x854d0e, 'wood', 1, 2),
      leaf: pix(colors.plantLeaf, 'leaf', 2, 2),
      leafDark: pix(colors.plantGreen, 'leaf', 2, 2),
      navyAccent: pix(colors.navy, 'wall', 2, 1),
      serverFrame: pix(0xcbd5e1, 'cabinet', 1, 2),
      tealGlow: new THREE.MeshBasicMaterial({ color: colors.teal }),
      emeraldGlow: new THREE.MeshBasicMaterial({ color: 0x10b981 }),
    };
  }

  _registerChair(zoneId, x, z, rotY, kind = 'desk', customEntry = null) {
    this._chairSeq++;
    const fl = getFloorForZone(zoneId);
    const [ox, oy, oz] = fl.offset;
    const fwdX = -Math.sin(rotY);
    const fwdZ = -Math.cos(rotY);
    const facingDirection = Math.atan2(fwdX, fwdZ);
    const rawEntry = customEntry || [x - fwdX * 0.5, 0, z - fwdZ * 0.5];

    chairManager.registerChair({
      id: `${zoneId}-${kind}-${this._chairSeq}`,
      zoneId,
      kind,
      sitPosition: [x + ox, oy, z + oz],
      entryPosition: [rawEntry[0] + ox, oy, rawEntry[2] + oz],
      facingDirection,
    });
  }

  _addZoneSign(zone) {
    const tex = makePixelZonePlateTexture(zone);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(3.15, 0.49),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    plate.rotation.x = -Math.PI / 2;
    plate.position.set(zone.x, 0.042, zone.z + zone.depth / 2 - 0.38);
    this.group.add(plate);
  }

  _addRug(x, z, rx, rz, mat = this.mat.rugWarm) {
    const rug = new THREE.Mesh(new THREE.BoxGeometry(rx * 2, 0.018, rz * 2), mat);
    rug.position.set(x, 0.032, z);
    rug.receiveShadow = true;
    this.group.add(rug);
  }

  _addRectMat(x, z, w, d, mat = this.mat.rugNavy) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, d), mat);
    m.position.set(x, 0.032, z);
    m.receiveShadow = true;
    this.group.add(m);
  }

  _addGlassPartition(x, z, length, height = 1.65, horizontal = true) {
    const group = new THREE.Group();
    const h = Math.min(height, 1.72);
    const w = horizontal ? length : 0.08;
    const d = horizontal ? 0.08 : length;

    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.38, d), this.mat.deskCream);
    lowWall.position.set(x, 0.19, z);
    lowWall.castShadow = true;
    lowWall.receiveShadow = true;
    group.add(lowWall);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? length : 0.04, h - 0.38, horizontal ? 0.04 : length),
      this.mat.glass
    );
    glass.position.set(x, 0.38 + (h - 0.38) / 2, z);
    group.add(glass);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.05, d + 0.03), this.mat.mullion);
    topBar.position.set(x, h, z);
    group.add(topBar);

    this.group.add(group);
  }

  _addVoxelChair(x, z, rotY = 0, cushionMat = this.mat.chairBlue) {
    const chair = new THREE.Group();
    chair.position.set(x, 0, z);
    chair.rotation.y = rotY;

    // Chân chữ thập voxel vuông vức
    const footA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.08), this.mat.monitorDark);
    footA.position.y = 0.02;
    chair.add(footA);
    const footB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.42), this.mat.monitorDark);
    footB.position.y = 0.02;
    chair.add(footB);

    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), this.mat.monitorDark);
    stem.position.y = 0.21;
    chair.add(stem);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.44), cushionMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.09), cushionMat);
    back.position.set(0, 0.65, 0.19);
    back.castShadow = true;
    chair.add(back);

    return chair;
  }

  _addPixelPrinter(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.64, 0.56), this.mat.cabinet);
    stand.position.y = 0.32;
    stand.castShadow = true;
    g.add(stand);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.3, 0.46), this.mat.deskLeg);
    body.position.y = 0.79;
    body.castShadow = true;
    g.add(body);

    const topSlot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), this.mat.monitorDark);
    topSlot.position.set(0, 0.95, -0.05);
    g.add(topSlot);

    // Tờ giấy trắng đang nhô ra từ máy in theo phong cách Pixel Art văn phòng
    const paperIn = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    paperIn.position.set(0, 1.04, -0.08);
    g.add(paperIn);

    const paperOut = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.02, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    paperOut.position.set(0, 0.74, 0.3);
    paperOut.rotation.x = 0.25;
    g.add(paperOut);

    const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), this.mat.emeraldGlow);
    statusLed.position.set(0.22, 0.86, 0.24);
    g.add(statusLed);

    this.group.add(g);
  }

  _addWorkstation(x, z, rotY = 0, opts = {}) {
    const {
      zoneId = null,
      dualMonitor = false,
      tripleMonitor = false,
      chairMat = this.mat.chairBlue,
      screenColor = 0x38bdf8,
      dividerMat = null,
      darkMonitor = false,
    } = opts;

    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const top = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.07, 0.78), this.mat.deskWood);
    top.position.y = 0.73;
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);

    for (const lx of [-0.66, 0.66]) {
      for (const lz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.71, 0.07), this.mat.deskLeg);
        leg.position.set(lx, 0.355, lz);
        leg.castShadow = true;
        g.add(leg);
      }
    }

    if (dividerMat) {
      const div = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 0.05), dividerMat);
      div.position.set(0, 0.92, -0.35);
      g.add(div);
    }

    const frameMat = darkMonitor ? this.mat.monitorDark : this.mat.monitorFrame;
    const addMonitor = (mx, mz, ry = 0) => {
      const mg = new THREE.Group();
      mg.position.set(mx, 0, mz);
      mg.rotation.y = ry;

      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.07), this.mat.monitorDark);
      stand.position.y = 0.84;
      mg.add(stand);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.14), this.mat.monitorDark);
      base.position.y = 0.775;
      mg.add(base);

      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.35, 0.045), frameMat);
      screen.position.y = 1.02;
      screen.castShadow = true;
      mg.add(screen);

      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.27, 0.012),
        new THREE.MeshBasicMaterial({ color: screenColor })
      );
      glow.position.set(0, 1.02, 0.025);
      mg.add(glow);
      g.add(mg);
    };

    if (tripleMonitor) {
      addMonitor(-0.48, -0.14, 0.22);
      addMonitor(0, -0.2, 0);
      addMonitor(0.48, -0.14, -0.22);
    } else if (dualMonitor) {
      addMonitor(-0.3, -0.18, 0.08);
      addMonitor(0.3, -0.18, -0.08);
    } else {
      addMonitor(0, -0.18, 0);
    }

    // Bàn phím, chuột voxel, tập hồ sơ & cốc cà phê pixel vuông vức
    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.14), this.mat.monitorDark);
    keyboard.position.set(-0.04, 0.775, 0.12);
    g.add(keyboard);

    const mousePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.16), this.mat.chairBlue);
    mousePad.position.set(0.32, 0.768, 0.12);
    g.add(mousePad);

    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.08), this.mat.deskCream);
    mouse.position.set(0.32, 0.788, 0.12);
    g.add(mouse);

    const folderStack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.28), this.mat.pillowYellow);
    folderStack.position.set(-0.54, 0.79, 0.1);
    g.add(folderStack);

    const cup = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.08), this.mat.tealGlow);
    cup.position.set(0.58, 0.81, 0.16);
    g.add(cup);

    g.add(this._addVoxelChair(0, 0.58, 0, chairMat));
    this.group.add(g);

    // Tự động đăng ký vị trí ghế vào ChairManager
    if (zoneId) {
      const sitX = x + 0.58 * Math.sin(rotY);
      const sitZ = z + 0.58 * Math.cos(rotY);
      this._registerChair(zoneId, sitX, sitZ, rotY, 'desk');
    }
  }

  _addDisplayScreen(x, z, w, h, title, subtitle, rotY = 0, accent = '#2DD4BF', mode = 'bars') {
    const g = new THREE.Group();
    const compactW = Math.min(w, 2.15);
    const compactH = Math.min(h, 1.02);
    g.position.set(x, 1.34, z);
    g.rotation.y = rotY;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(compactW + 0.12, compactH + 0.12, 0.07),
      mode === 'noc' ? this.mat.monitorDark : this.mat.cabinetWood
    );
    frame.castShadow = true;
    g.add(frame);

    const tex = makePixelBoardTexture(title, subtitle, accent, mode);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(compactW, compactH),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    panel.position.z = 0.04;
    g.add(panel);

    this.group.add(g);
  }

  _addBinderShelf(x, z, rotY = 0, binderColors = [0x3b82f6, 0x10b981, 0xf59e0b]) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.45, 0.44), this.mat.cabinet);
    body.position.y = 0.725;
    body.castShadow = true;
    g.add(body);

    const topWood = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.07, 0.48), this.mat.cabinetWood);
    topWood.position.y = 1.47;
    g.add(topWood);

    for (const sy of [0.55, 1.05]) {
      for (let i = 0; i < 6; i++) {
        const col = binderColors[i % binderColors.length];
        const binder = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.28, 0.07),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
        );
        binder.position.set(-0.42 + i * 0.17, sy, 0.21);
        g.add(binder);
      }
    }

    this.group.add(g);
  }

  /**
   * Chậu cây Voxel Pixel Art: chậu vuông giật cấp + thân gỗ hộp + các khối tán lá pixel xếp tầng.
   */
  _addPlant(x, z, scale = 1, creamPot = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const potMat = creamPot ? this.mat.potCream : this.mat.potPeach;
    const potBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.38), potMat);
    potBase.position.y = 0.13;
    potBase.castShadow = true;
    g.add(potBase);

    const potRim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.46), potMat);
    potRim.position.y = 0.3;
    potRim.castShadow = true;
    g.add(potRim);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), this.mat.trunk);
    soil.position.y = 0.35;
    g.add(soil);

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.1), this.mat.trunk);
    trunk.position.y = 0.54;
    g.add(trunk);

    const cube1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.56), this.mat.leafDark);
    cube1.position.set(0, 0.92, 0);
    cube1.castShadow = true;
    g.add(cube1);

    const cube2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.38), this.mat.leaf);
    cube2.position.set(0.14, 1.18, 0.08);
    cube2.castShadow = true;
    g.add(cube2);

    const cube3 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.3), this.mat.leaf);
    cube3.position.set(-0.15, 1.08, -0.06);
    cube3.castShadow = true;
    g.add(cube3);

    this.group.add(g);
  }

  _addSofa(x, z, length = 2.4, rotY = 0, mat = this.mat.sofaOat) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const base = new THREE.Mesh(new THREE.BoxGeometry(length, 0.34, 0.82), mat);
    base.position.y = 0.21;
    base.castShadow = true;
    g.add(base);

    const back = new THREE.Mesh(new THREE.BoxGeometry(length, 0.4, 0.22), mat);
    back.position.set(0, 0.54, -0.3);
    back.castShadow = true;
    g.add(back);

    for (const ax of [-length / 2 + 0.11, length / 2 - 0.11]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.8), mat);
      arm.position.set(ax, 0.4, 0);
      arm.castShadow = true;
      g.add(arm);
    }

    if (length >= 1.8) {
      const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.14), this.mat.pillowYellow);
      pillow1.position.set(-length * 0.26, 0.48, -0.14);
      g.add(pillow1);

      const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.14), this.mat.pillowPink);
      pillow2.position.set(length * 0.26, 0.48, -0.14);
      g.add(pillow2);
    }

    this.group.add(g);
  }

  _addStool(x, z, seatMat = this.mat.chairMint, zoneId = null, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), this.mat.monitorDark);
    foot.position.y = 0.02;
    g.add(foot);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), this.mat.deskLeg);
    leg.position.y = 0.28;
    g.add(leg);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.38), seatMat);
    seat.position.y = 0.57;
    seat.castShadow = true;
    g.add(seat);
    this.group.add(g);

    if (zoneId) {
      this._registerChair(zoneId, x, z, rotY, 'stool', [x - 0.42, 0, z + 0.42]);
    }
  }

  _buildCentralNovaMedallion() {
    this._useFloor(1);
    const medallion = new THREE.Group();
    medallion.position.set(0, 0.036, 10.5);

    const tex = makePixelNovaLogoTexture('medallion');
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 2.55),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.008;
    medallion.add(disc);

    this.group.add(medallion);
  }

  _buildAllZonesContent() {
    for (const zone of OFFICE_ZONES) {
      this._useFloor(zone.floor || 1);
      this._addZoneSign(zone);
    }

    this._useFloor(1);
    this._buildReception();
    this._buildLounge();

    this._useFloor(2);
    this._buildSalesOffice();
    this._buildCrmOffice();
    this._buildMarketingOffice();

    this._useFloor(3);
    this._buildFinanceOffice();
    this._buildHrOffice();
    this._buildTechnicalOffice();

    this._useFloor(4);
    this._buildDirectorOffice();
    this._buildMeetingRoom();

    // Lấp đầy sảnh phụ & góc thư giãn cánh Đông của Tầng 2, 3, 4 (không còn khoảng sàn trống)
    this._buildEastAtriumBreakouts();
  }

  _buildEastAtriumBreakouts() {
    for (const fNum of [2, 3, 4]) {
      const fl = getFloorByNumber(fNum);
      const container = new THREE.Group();
      const parent = this.officeScene?.getFloorLayer
        ? this.officeScene.getFloorLayer(fNum, 'furniture')
        : this.rootGroup;
      parent.add(container);
      this.group = container;

      const fy = fl.y;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.04, 11.5), this.mat.deskWood);
      deck.position.set(10.2, fy + 0.02, 4.2);
      deck.receiveShadow = true;
      container.add(deck);

      // Bộ ghế sofa tiếp khách & bàn trao đổi nhanh trên sảnh Đông mỗi tầng
      const sofaG = new THREE.Group();
      sofaG.position.set(0, fy, 0);
      this.group = sofaG;
      container.add(sofaG);

      this._addSofa(13.8, 4.2, 2.8, -Math.PI / 2, fNum === 4 ? this.mat.leatherCognac : this.mat.sofaMint);
      this._addSofa(10.2, 8.2, 2.6, Math.PI, this.mat.sofaOat);
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.1), this.mat.deskCream);
      tbl.position.set(10.6, 0.2, 4.2);
      tbl.castShadow = true;
      sofaG.add(tbl);

      this._addBinderShelf(6.4, 8.8, Math.PI, [0x2563eb, 0x06b6d4, 0xf59e0b]);
      this._addPlant(6.2, 0.2, 1.05, true);
      this._addPlant(14.8, 8.6, 1.12, false);
      this._addDisplayScreen(
        10.2,
        -1.2,
        2.1,
        0.96,
        `SANH TANG ${fNum} · NOVA HQ`,
        fl.title,
        0,
        fl.accentHex,
        fNum === 3 ? 'noc' : 'bars'
      );
    }
  }

  /**
   * KV 1 – SẢNH LỄ TÂN (Pixel Art Counter + Pixel Logo + Sơ đồ chào đón)
   */
  _buildReception() {
    const wallBacking = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 0.16), this.mat.deskCream);
    wallBacking.position.set(-10.8, 1.1, 7.35);
    wallBacking.castShadow = true;
    this.group.add(wallBacking);

    const centerNavy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.65, 0.08), this.mat.leatherNavy);
    centerNavy.position.set(-10.8, 1.18, 7.45);
    this.group.add(centerNavy);

    for (let sx = -13.9; sx <= -7.7; sx += 0.34) {
      if (sx > -12.55 && sx < -9.05) continue;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.16, 0.09), this.mat.slatWood);
      slat.position.set(sx, 1.1, 7.46);
      this.group.add(slat);
    }

    const logoTex = makePixelNovaLogoTexture('banner');
    const logoSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.85, 1.04),
      new THREE.MeshBasicMaterial({ map: logoTex, transparent: true })
    );
    logoSign.position.set(-10.8, 1.2, 7.51);
    this.group.add(logoSign);

    const emblemG = new THREE.Group();
    emblemG.position.set(-13.15, 1.38, 7.54);
    const hexRing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.08), this.mat.tealGlow);
    emblemG.add(hexRing);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.16), this.mat.leatherNavy);
    emblemG.add(core);
    this.emblemGroup = emblemG;
    this.group.add(emblemG);

    // Quầy lễ tân kiểu bậc thang Voxel + viền sáng Cyan
    const counterGroup = new THREE.Group();
    counterGroup.position.set(-10.8, 0, 9.45);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.84), this.mat.leatherNavy);
    plinth.position.y = 0.07;
    counterGroup.add(plinth);

    const midBody = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.82, 0.86), this.mat.deskCream);
    midBody.position.y = 0.52;
    midBody.castShadow = true;
    counterGroup.add(midBody);

    const midTop = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.09, 0.98), this.mat.deskWood);
    midTop.position.y = 0.97;
    midTop.castShadow = true;
    counterGroup.add(midTop);

    const tealStrip = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.08, 0.06), this.mat.tealGlow);
    tealStrip.position.set(0, 0.76, 0.44);
    counterGroup.add(tealStrip);
    const lowerLedStrip = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.06, 0.06), this.mat.tealGlow);
    lowerLedStrip.position.set(0, 0.16, 0.44);
    counterGroup.add(lowerLedStrip);
    // Bo góc cong hiện đại hai đầu quầy lễ tân
    for (const cx of [-2.05, 2.05]) {
      const curveCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, 0.72), this.mat.deskCream);
      curveCap.position.set(cx, 0.52, -0.05);
      counterGroup.add(curveCap);
    }

    const recScreen = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.045), this.mat.monitorDark);
    recScreen.position.set(-0.6, 1.18, -0.1);
    counterGroup.add(recScreen);
    const recGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.24, 0.015),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    recGlow.position.set(-0.6, 1.18, -0.07);
    counterGroup.add(recGlow);

    // Cánh chữ L mở rộng cho quầy lễ tân sang trọng + màn hình WELCOME TO NOVA
    const wingBody = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.82, 1.75), this.mat.deskCream);
    wingBody.position.set(1.85, 0.52, -0.82);
    wingBody.castShadow = true;
    counterGroup.add(wingBody);
    const wingTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 1.85), this.mat.deskWood);
    wingTop.position.set(1.85, 0.97, -0.82);
    counterGroup.add(wingTop);

    this.group.add(counterGroup);
    this._addDisplayScreen(-10.8, 7.56, 2.15, 0.95, 'WELCOME TO NOVA', 'Tru so Cong nghe 4 Tang', 0, '#06B6D4', 'bars');

    this._addPlant(-14.6, 7.6, 1.22, true);
    this._addPlant(-7.0, 7.6, 1.22, true);
    this._addRectMat(-10.8, 11.4, 3.6, 1.5, this.mat.rugNavy);

    // Khu ghế chờ khách voxel
    this._addRug(-16.6, 11.6, 2.2, 1.75, this.mat.rugWarm);
    this._addSofa(-18.2, 11.5, 2.5, Math.PI / 2, this.mat.sofaMint);
    this._addSofa(-16.2, 13.3, 2.3, Math.PI, this.mat.sofaOat);
    const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 1.1), this.mat.deskWood);
    coffeeTable.position.set(-16.4, 0.18, 11.5);
    coffeeTable.castShadow = true;
    this.group.add(coffeeTable);
  }

  /**
   * KV 2 – PHÒNG GIÁM ĐỐC
   */
  _buildDirectorOffice() {
    this._addGlassPartition(-3.15, -8.0, 3.7, 1.5, true);
    this._addGlassPartition(3.15, -8.0, 3.7, 1.5, true);
    this._addGlassPartition(-5.0, -11.5, 7.0, 1.5, false);
    this._addGlassPartition(5.0, -11.5, 7.0, 1.5, false);

    this._addRug(-0.6, -12.0, 2.6, 1.85, this.mat.rugNavy);

    const deskG = new THREE.Group();
    deskG.position.set(-0.6, 0, -12.5);

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.68, 0.92), this.mat.leatherNavy);
    base.position.y = 0.34;
    base.castShadow = true;
    deskG.add(base);

    const goldLine = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.05, 0.96), this.mat.goldTrim);
    goldLine.position.y = 0.66;
    deskG.add(goldLine);

    const mainTop = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.09, 1.16), this.mat.walnutWood);
    mainTop.position.y = 0.73;
    mainTop.castShadow = true;
    deskG.add(mainTop);

    const sideReturn = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.71, 1.45), this.mat.walnutWood);
    sideReturn.position.set(-1.22, 0.355, -0.65);
    sideReturn.castShadow = true;
    deskG.add(sideReturn);

    const lampStem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), this.mat.goldTrim);
    lampStem.position.set(1.05, 0.94, -0.2);
    deskG.add(lampStem);
    const lampShade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.26), this.mat.goldTrim);
    lampShade.position.set(1.05, 1.14, -0.2);
    deskG.add(lampShade);

    const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.3, 0.04), this.mat.monitorDark);
    laptop.position.set(0, 0.93, -0.15);
    deskG.add(laptop);

    this.group.add(deskG);

    // Ghế lãnh đạo Voxel lưng cao + đăng ký ChairManager
    const execChair = this._addVoxelChair(-0.6, -13.55, Math.PI, this.mat.leatherNavy);
    const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.09), this.mat.leatherNavy);
    headRest.position.set(0, 0.92, 0.19);
    execChair.add(headRest);
    this.group.add(execChair);
    this._registerChair('kv2-director', -0.6, -13.55, Math.PI, 'exec', [0.35, 0, -13.55]);

    this._addBinderShelf(-3.5, -14.55, 0, [0x1e3a8a, 0xf59e0b, 0x0ea5e9]);
    // Tủ trưng bày giải thưởng & 3 cúp vàng Giám đốc
    for (const [tx, th] of [[-3.85, 0.24], [-3.5, 0.34], [-3.15, 0.22]]) {
      const trophyCup = new THREE.Mesh(new THREE.BoxGeometry(0.18, th, 0.18), this.mat.goldTrim);
      trophyCup.position.set(tx, 1.52 + th / 2, -14.55);
      this.group.add(trophyCup);
    }

    // Bệ chiếu Hologram Dữ liệu Toàn cầu phát sáng xoay nhẹ ở Phòng Giám đốc
    const holoBase = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), this.mat.leatherNavy);
    holoBase.position.set(-3.2, 0.325, -10.8);
    this.group.add(holoBase);
    const holoRing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.92), this.mat.tealGlow);
    holoRing.position.set(-3.2, 0.68, -10.8);
    this.group.add(holoRing);
    const holoGlobe = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.56, 0.56),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
    );
    holoGlobe.position.set(-3.2, 1.28, -10.8);
    this.hologramGlobe = holoGlobe;
    this.group.add(holoGlobe);

    this._addDisplayScreen(0.2, -14.85, 2.75, 1.18, 'DIEU HANH TONG THE NOVA', 'KPI Chien luoc · 7 Phong ban', 0, '#F59E0B', 'bars');
    this._addDisplayScreen(-4.85, -11.4, 2.4, 1.12, 'HOLOGRAM DATA TOAN CAU', 'Thi truong · Doi tac · Tang truong', Math.PI / 2, '#3B82F6', 'noc');

    this._addRug(3.1, -11.2, 1.4, 1.6, this.mat.rugWarm);
    this._addSofa(3.6, -11.2, 2.1, -Math.PI / 2, this.mat.leatherCognac);
    const vipTable = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.38, 0.84), this.mat.deskCream);
    vipTable.position.set(2.55, 0.19, -11.2);
    this.group.add(vipTable);

    this._addPlant(-4.2, -8.8, 1.08, true);
    this._addPlant(4.2, -14.2, 1.08);

    this._addWorkstation(2.8, -13.8, 0, { zoneId: 'kv2-director', chairMat: this.mat.chairBlue, screenColor: 0x38bdf8 });
  }

  /**
   * KV 3 – PHÒNG KINH DOANH
   */
  _buildSalesOffice() {
    this._addGlassPartition(-7.5, 1.7, 4.1, 1.48, false);

    const salesDiv = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.68 });
    this._addWorkstation(-18.4, -1.15, 0, { zoneId: 'kv3-sales', chairMat: this.mat.chairBlue, screenColor: 0x60a5fa, dividerMat: salesDiv });
    this._addWorkstation(-15.0, -1.15, 0, { zoneId: 'kv3-sales', chairMat: this.mat.chairBlue, screenColor: 0x60a5fa, dividerMat: salesDiv });
    this._addWorkstation(-18.4, 2.15, Math.PI, { zoneId: 'kv3-sales', chairMat: this.mat.chairBlue, screenColor: 0x60a5fa, dividerMat: salesDiv });
    this._addWorkstation(-15.0, 2.15, Math.PI, { zoneId: 'kv3-sales', chairMat: this.mat.chairBlue, screenColor: 0x60a5fa, dividerMat: salesDiv });

    this._addDisplayScreen(-16.8, -2.55, 2.75, 1.22, 'DASHBOARD DOANH SO LIVE', '148 Don · 3,42 Ty · Win 31,4%', 0, '#3B82F6', 'bars');

    const podium = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.88, 0.48), this.mat.deskCream);
    podium.position.set(-12.6, 0.44, -2.15);
    podium.castShadow = true;
    this.group.add(podium);
    const bell = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), this.mat.goldTrim);
    bell.position.set(-12.6, 0.97, -2.15);
    this.group.add(bell);

    this._addRug(-10.2, 2.2, 1.35, 1.35, this.mat.rugNavy);
    const roundTable = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 1.3), this.mat.deskWood);
    roundTable.position.set(-10.2, 0.7, 2.2);
    roundTable.castShadow = true;
    this.group.add(roundTable);
    const roundStem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.32), this.mat.deskCream);
    roundStem.position.set(-10.2, 0.34, 2.2);
    this.group.add(roundStem);
    this._addStool(-11.15, 2.2, this.mat.chairBlue);
    this._addStool(-9.25, 2.2, this.mat.chairBlue);

    // Kệ Kho & Xuất hàng voxel
    const whRack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 0.55), this.mat.deskLeg);
    whRack.position.set(-20.0, 0.675, -2.1);
    whRack.castShadow = true;
    this.group.add(whRack);
    const boxMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xd9a066, 'wood', 1, 1),
      roughness: 0.75,
    });
    for (const [bx, by, bz] of [[-20.3, 0.35, -2.1], [-19.7, 0.35, -2.1], [-20.0, 0.88, -2.1], [-20.2, 1.48, -2.1]]) {
      const pkg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.42), boxMat);
      pkg.position.set(bx, by, bz);
      pkg.castShadow = true;
      this.group.add(pkg);
    }

    this._addPlant(-20.3, 3.0, 0.95);
  }

  /**
   * KV 4 – PHÒNG KHÁCH HÀNG (CRM)
   */
  _buildCrmOffice() {
    this._addGlassPartition(-14.25, -3.5, 13.5, 1.48, true);
    this._addGlassPartition(-7.5, -5.0, 3.0, 1.48, false);

    const crmBoothMat = new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.65 });
    this._addWorkstation(-18.4, -7.3, 0, { zoneId: 'kv4-crm', chairMat: this.mat.chairMint, screenColor: 0x2dd4bf, dividerMat: crmBoothMat });
    this._addWorkstation(-15.2, -7.3, 0, { zoneId: 'kv4-crm', chairMat: this.mat.chairMint, screenColor: 0x2dd4bf, dividerMat: crmBoothMat });
    this._addWorkstation(-12.0, -7.3, 0, { zoneId: 'kv4-crm', chairMat: this.mat.chairMint, screenColor: 0x2dd4bf, dividerMat: crmBoothMat });
    this._addWorkstation(-9.3, -5.2, Math.PI, { zoneId: 'kv4-crm', chairMat: this.mat.chairMint, screenColor: 0x2dd4bf, dividerMat: crmBoothMat });

    this._addDisplayScreen(-15.2, -9.25, 2.55, 1.12, 'TRUNG TAM CSKH · ONLINE', 'CSAT 4.6/5 · 111 Dung SLA', 0, '#06B6D4', 'tickets');

    this._addRug(-9.3, -7.8, 1.25, 1.25, this.mat.rugMint);
    this._addSofa(-9.3, -8.55, 1.55, 0, this.mat.sofaMint);
    const teaTable = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.36, 0.78), this.mat.deskCream);
    teaTable.position.set(-9.3, 0.18, -7.55);
    this.group.add(teaTable);

    const coolerBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.85, 0.38), this.mat.deskCream);
    coolerBase.position.set(-20.2, 0.425, -4.3);
    this.group.add(coolerBase);
    const waterJug = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.4, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.82 })
    );
    waterJug.position.set(-20.2, 1.05, -4.3);
    this.group.add(waterJug);

    this._addPlant(-20.2, -8.8, 0.98, true);
  }

  /**
   * KV 5 – PHÒNG MARKETING
   */
  _buildMarketingOffice() {
    this._addGlassPartition(-14.25, -10.5, 13.5, 1.48, true);
    this._addGlassPartition(-7.5, -11.8, 2.6, 1.48, false);

    this._addWorkstation(-18.2, -13.6, 0, { zoneId: 'kv5-marketing', dualMonitor: true, chairMat: this.mat.chairPurple, screenColor: 0xc084fc });
    this._addWorkstation(-14.6, -13.6, 0, { zoneId: 'kv5-marketing', dualMonitor: true, chairMat: this.mat.chairPurple, screenColor: 0xf472b6 });

    this._addDisplayScreen(-17.8, -15.25, 2.35, 1.12, 'CREATIVE MOODBOARD', 'Y tuong · Mau sac · Storyboard', 0, '#A855F7', 'moodboard');
    this._addDisplayScreen(-13.2, -15.25, 2.2, 1.08, 'CHIEN DICH MARKETING', '420 Leads · B2B & Social', 0, '#EC4899', 'bars');

    // Góc Studio quay hình: Phông xanh (Green Screen) + 2 đèn Softbox + Máy quay phim
    const greenScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.95, 2.6),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    greenScreen.position.set(-20.45, 0.98, -12.0);
    this.group.add(greenScreen);

    for (const [sx, sz, ry] of [[-20.0, -11.0, 0.6], [-20.0, -13.0, -0.6]]) {
      const tripod = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), this.mat.monitorDark);
      tripod.position.set(sx, 0.675, sz);
      this.group.add(tripod);
      const softbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.46, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      softbox.position.set(sx, 1.48, sz);
      softbox.rotation.y = ry;
      this.group.add(softbox);
    }

    const camStand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.1), this.mat.monitorDark);
    camStand.position.set(-19.1, 0.52, -12.3);
    this.group.add(camStand);
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), this.mat.monitorDark);
    camBody.position.set(-19.1, 1.12, -12.3);
    this.group.add(camBody);
    const camLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), this.mat.tealGlow);
    camLens.position.set(-18.92, 1.12, -12.3);
    this.group.add(camLens);

    // Góc Brainstorm Pixel với ghế lười Voxel nhiều màu
    this._addRug(-10.3, -13.5, 1.9, 1.45, this.mat.rugLavender);
    const poufs = [
      { x: -11.3, z: -13.9, m: this.mat.poufCoral },
      { x: -9.4, z: -14.0, m: this.mat.poufYellow },
      { x: -10.3, z: -12.6, m: this.mat.poufViolet },
    ];
    for (const p of poufs) {
      const bean = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.62), p.m);
      bean.position.set(p.x, 0.18, p.z);
      bean.castShadow = true;
      this.group.add(bean);
    }
    const ideaTable = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.36, 0.86), this.mat.deskCream);
    ideaTable.position.set(-10.3, 0.18, -13.5);
    this.group.add(ideaTable);

    const lampPole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.08), this.mat.goldTrim);
    lampPole.position.set(-8.6, 0.75, -14.7);
    this.group.add(lampPole);
    const lampBall = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lampBall.position.set(-8.6, 1.6, -14.7);
    this.group.add(lampBall);

    this._addPlant(-20.2, -14.6, 0.96);
  }

  /**
   * KV 6 – PHÒNG TÀI CHÍNH – KẾ TOÁN
   */
  _buildFinanceOffice() {
    this._addGlassPartition(14.25, -10.5, 13.5, 1.48, true);
    this._addGlassPartition(7.5, -11.8, 2.6, 1.48, false);

    this._addWorkstation(10.8, -13.6, 0, { zoneId: 'kv6-finance', dualMonitor: true, chairMat: this.mat.chairEmerald, screenColor: 0x34d399 });
    this._addWorkstation(14.3, -13.6, 0, { zoneId: 'kv6-finance', dualMonitor: true, chairMat: this.mat.chairEmerald, screenColor: 0x34d399 });
    this._addWorkstation(17.7, -13.6, 0, { zoneId: 'kv6-finance', chairMat: this.mat.chairMint, screenColor: 0x2dd4bf });

    this._addBinderShelf(20.1, -14.0, -Math.PI / 2, [0x10b981, 0x1e3a8a, 0x0284c7]);
    this._addBinderShelf(20.1, -12.3, -Math.PI / 2, [0x10b981, 0x1e3a8a, 0x0284c7]);

    const safeBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.6), this.mat.monitorDark);
    safeBox.position.set(18.2, 0.425, -14.8);
    safeBox.castShadow = true;
    this.group.add(safeBox);
    const safeWheel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), this.mat.goldTrim);
    safeWheel.position.set(18.2, 0.45, -14.48);
    this.group.add(safeWheel);

    // Máy in văn phòng Pixel Art có giấy in nhô ra
    this._addPixelPrinter(9.1, -14.7, 0);

    this._addDisplayScreen(13.5, -15.25, 2.65, 1.15, 'CHI SO TAI CHINH & NGAN SACH', 'Thu 3,42 Ty · Loi nhuan 1,24 Ty', 0, '#10B981', 'bars');
  }

  /**
   * KV 7 – PHÒNG NHÂN SỰ
   */
  _buildHrOffice() {
    this._addGlassPartition(14.25, -3.5, 13.5, 1.48, true);
    this._addGlassPartition(7.5, -5.0, 3.0, 1.48, false);

    this._addWorkstation(10.6, -7.3, 0, { zoneId: 'kv7-hr', chairMat: this.mat.chairRose, screenColor: 0xfda4af });
    this._addWorkstation(13.8, -7.3, 0, { zoneId: 'kv7-hr', chairMat: this.mat.chairRose, screenColor: 0xfda4af });
    this._addWorkstation(17.0, -7.3, 0, { zoneId: 'kv7-hr', chairMat: this.mat.chairMint, screenColor: 0x5eead4 });

    // Trạm chấm công Voxel
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.15, 0.36), this.mat.deskCream);
    kiosk.position.set(8.5, 0.575, -8.3);
    kiosk.castShadow = true;
    this.group.add(kiosk);
    const kioskScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x5eead4 })
    );
    kioskScreen.position.set(8.5, 0.85, -8.11);
    this.group.add(kioskScreen);

    this._addBinderShelf(18.4, -8.95, 0, [0xfb7185, 0xfbbf24, 0x34d399]);
    this._addDisplayScreen(13.6, -9.25, 2.45, 1.08, 'VAN HOA & SO DO NHAN SU', '40 Nhan su · Chuyen can 98,2%', 0, '#F43F5E', 'calendar');

    this._addRug(18.5, -5.5, 1.65, 1.4, this.mat.rugPeach);
    this._addSofa(19.6, -5.5, 2.0, -Math.PI / 2, this.mat.sofaRose);
    const welcomeTable = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.84), this.mat.deskWood);
    welcomeTable.position.set(18.3, 0.18, -5.5);
    this.group.add(welcomeTable);

    this._addPlant(20.2, -8.5, 1.05, true);
    this._addPlant(20.1, -4.1, 1.02);
  }

  /**
   * KV 8 – PHÒNG KỸ THUẬT
   */
  _buildTechnicalOffice() {
    this._addGlassPartition(7.5, 1.7, 4.1, 1.48, false);

    this._addWorkstation(11.2, -1.05, 0, {
      zoneId: 'kv8-technical',
      tripleMonitor: true,
      chairMat: this.mat.chairBlue,
      screenColor: 0x38bdf8,
      darkMonitor: true,
    });
    this._addWorkstation(14.8, -1.05, 0, {
      zoneId: 'kv8-technical',
      dualMonitor: true,
      chairMat: this.mat.chairMint,
      screenColor: 0x2dd4bf,
      darkMonitor: true,
    });

    // Cụm 6 tủ Server Rack cao kịch trần nhấp nháy đèn xanh/tím + hệ thống ống làm mát
    const rackZs = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
    for (let i = 0; i < rackZs.length; i++) {
      const sz = rackZs[i];
      const outer = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.85, 0.88), this.mat.serverFrame);
      outer.position.set(19.9, 1.425, sz);
      outer.castShadow = true;
      this.group.add(outer);

      const frontTex = makePixelServerFrontTexture(i * 4);
      const bayFront = new THREE.Mesh(
        new THREE.PlaneGeometry(0.74, 2.55),
        new THREE.MeshBasicMaterial({ map: frontTex })
      );
      bayFront.rotation.y = -Math.PI / 2;
      bayFront.position.set(19.45, 1.42, sz);
      this.group.add(bayFront);
      this.serverRackFronts.push(bayFront);

      // Dải đèn LED dọc nhấp nháy xanh/tím công nghệ cao trên mặt mỗi tủ Server
      const ledBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 2.4, 0.08),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x22d3ee : 0xc084fc })
      );
      ledBar.position.set(19.44, 1.42, sz + 0.34);
      this.group.add(ledBar);
      this.serverRackLeds.push(ledBar);
    }

    const cableTray = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 6.2), this.mat.tealGlow);
    cableTray.position.set(19.85, 2.9, 0);
    this.group.add(cableTray);
    const coolPipe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 6.2), this.mat.deskLeg);
    coolPipe.position.set(19.45, 3.04, 0);
    this.group.add(coolPipe);

    const floorConduit = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.015, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
    );
    floorConduit.position.set(17.3, 0.032, -1.55);
    this.group.add(floorConduit);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 0.78), this.mat.deskCream);
    bench.position.set(13.2, 0.36, 2.65);
    bench.castShadow = true;
    this.group.add(bench);
    const antiStaticMat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.52), this.mat.chairBlue);
    antiStaticMat.position.set(12.8, 0.73, 2.65);
    this.group.add(antiStaticMat);
    const diagBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.36), this.mat.monitorDark);
    diagBox.position.set(13.9, 0.86, 2.65);
    this.group.add(diagBox);

    this._addDisplayScreen(13.2, -2.55, 2.85, 1.24, 'GIAM SAT MANG & HA TANG NOC', 'Uptime 99,92% · 6 Server Racks', 0, '#0EA5E9', 'noc');
  }

  /**
   * KV 9 – PHÒNG HỌP (Đăng ký đủ 9 ghế quanh bàn họp trong ChairManager để 2 nhân sự + 7 AI Agent không trùng ghế)
   */
  _buildMeetingRoom() {
    this._addGlassPartition(-3.1, -4.5, 3.8, 1.5, true);
    this._addGlassPartition(3.1, -4.5, 3.8, 1.5, true);
    this._addGlassPartition(-3.1, 3.5, 3.8, 1.5, true);
    this._addGlassPartition(3.1, 3.5, 3.8, 1.5, true);
    this._addGlassPartition(-5.0, -0.5, 8.0, 1.5, false);
    this._addGlassPartition(5.0, -0.5, 8.0, 1.5, false);

    this._addRug(0, -0.45, 3.6, 2.25, this.mat.rugMint);

    const confBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.66, 1.2), this.mat.deskCream);
    confBase.position.set(0, 0.33, -0.45);
    confBase.castShadow = true;
    this.group.add(confBase);

    const confTop = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.1, 2.2), this.mat.execDesk);
    confTop.position.set(0, 0.71, -0.45);
    confTop.castShadow = true;
    this.group.add(confTop);
    // Viền bo oval cách điệu & dải đèn trung tâm bàn họp hội nghị
    const confLedStrip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 0.12), this.mat.tealGlow);
    confLedStrip.position.set(0, 0.77, -0.45);
    this.group.add(confLedStrip);

    const mediaBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 0.22), this.mat.deskLeg);
    mediaBar.position.set(0, 0.76, -0.45);
    this.group.add(mediaBar);
    for (const mx of [-1.0, 0, 1.0]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.18), this.mat.monitorDark);
      pod.position.set(mx, 0.78, -0.45);
      this.group.add(pod);
    }

    let idx = 0;
    for (const cx of [-2.25, -0.75, 0.75, 2.25]) {
      const cMat = idx % 2 === 0 ? this.mat.chairMint : this.mat.chairBlue;
      this.group.add(this._addVoxelChair(cx, -2.05, Math.PI, cMat));
      this._registerChair('kv9-meeting', cx, -2.05, Math.PI, 'meeting', [cx, 0, -2.65]);
      idx++;
    }
    for (const cx of [-2.25, -0.75, 0.75, 2.25]) {
      const cMat = idx % 2 === 0 ? this.mat.chairMint : this.mat.chairBlue;
      this.group.add(this._addVoxelChair(cx, 1.25, 0, cMat));
      this._registerChair('kv9-meeting', cx, 1.25, 0, 'meeting', [cx, 0, 1.85]);
      idx++;
    }
    // 3 ghế bổ sung hai đầu & bên bàn họp (tổng 11 ghế -> đủ cho 4 nhân sự KV 9 + 7 AI Agent không trùng chỗ)
    this.group.add(this._addVoxelChair(-3.35, -0.45, -Math.PI / 2, this.mat.chairBlue));
    this._registerChair('kv9-meeting', -3.35, -0.45, -Math.PI / 2, 'meeting', [-3.95, 0, -0.45]);
    this.group.add(this._addVoxelChair(3.35, -0.45, Math.PI / 2, this.mat.chairMint));
    this._registerChair('kv9-meeting', 3.35, -0.45, Math.PI / 2, 'meeting', [3.95, 0, -0.45]);
    this.group.add(this._addVoxelChair(3.35, -1.45, Math.PI / 2, this.mat.chairBlue));
    this._registerChair('kv9-meeting', 3.35, -1.45, Math.PI / 2, 'meeting', [3.95, 0, -1.45]);

    this._addDisplayScreen(0, -4.38, 3.4, 1.32, 'TRUNG TAM HOP LIEN PHONG NOVA', 'Tong hop 7 AI Agent · KPI Chien luoc', 0, '#14B8A6', 'bars');
  }

  /**
   * KV 10 – KHU VỰC LÀM VIỆC CHUNG
   */
  _buildLounge() {
    const barCounter = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 4.2), this.mat.deskCream);
    barCounter.position.set(18.6, 0.475, 10.4);
    barCounter.castShadow = true;
    this.group.add(barCounter);

    const barTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 4.35), this.mat.deskWood);
    barTop.position.set(18.6, 0.98, 10.4);
    barTop.castShadow = true;
    this.group.add(barTop);

    const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.55), this.mat.leatherNavy);
    espresso.position.set(18.7, 1.22, 9.2);
    espresso.castShadow = true;
    this.group.add(espresso);
    const miniFridge = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.92, 0.72), this.mat.cabinet);
    miniFridge.position.set(18.6, 0.46, 13.0);
    miniFridge.castShadow = true;
    this.group.add(miniFridge);
    // Biển menu NOVA BARISTA + Kệ sách cao kịch trần + Đèn thả trần ấm áp khu cộng tác
    this._addDisplayScreen(19.2, 10.4, 1.9, 0.82, 'NOVA BARISTA LOUNGE', 'Espresso · Matcha · Cold Brew', -Math.PI / 2, '#F59E0B', 'bars');
    const tallShelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.35, 0.44), this.mat.cabinetWood);
    tallShelf.position.set(9.2, 1.175, 7.6);
    tallShelf.castShadow = true;
    this.group.add(tallShelf);
    for (const [px, pz] of [[7.2, 11.2], [12.2, 9.2], [15.1, 11.8]]) {
      const cord = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.25, 0.04), this.mat.monitorDark);
      cord.position.set(px, 3.6, pz);
      this.group.add(cord);
      const shade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), this.mat.goldTrim);
      shade.position.set(px, 2.95, pz);
      this.group.add(shade);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bulb.position.set(px, 2.8, pz);
      this.group.add(bulb);
    }
    for (const bz of [9.0, 10.4, 11.8]) {
      this._addStool(17.45, bz, this.mat.chairMint);
    }

    this._addRug(6.8, 11.4, 2.7, 1.95, this.mat.rugMint);
    this._addSofa(5.1, 11.2, 2.7, Math.PI / 2, this.mat.sofaMint);
    this._addSofa(7.4, 13.2, 2.6, Math.PI, this.mat.sofaOat);

    const loungeTable = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 1.3), this.mat.deskWood);
    loungeTable.position.set(7.2, 0.44, 11.2);
    loungeTable.castShadow = true;
    this.group.add(loungeTable);
    const loungeStem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), this.mat.deskCream);
    loungeStem.position.set(7.2, 0.21, 11.2);
    this.group.add(loungeStem);

    const bistroTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.15), this.mat.deskWood);
    bistroTop.position.set(12.2, 0.74, 9.2);
    bistroTop.castShadow = true;
    this.group.add(bistroTop);
    const bistroStem = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.28), this.mat.deskCream);
    bistroStem.position.set(12.2, 0.36, 9.2);
    this.group.add(bistroStem);
    this._addStool(13.1, 9.2, this.mat.chairEmerald);
    this._addStool(12.2, 10.1, this.mat.chairBlue);

    const planterBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 3.4), this.mat.deskCream);
    planterBox.position.set(2.8, 0.21, 10.6);
    planterBox.castShadow = true;
    this.group.add(planterBox);
    for (const pz of [9.4, 10.6, 11.8]) {
      const bush = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.54), this.mat.leafDark);
      bush.position.set(2.8, 0.62, pz);
      bush.castShadow = true;
      this.group.add(bush);
    }

    this._addWorkstation(14.2, 11.8, 0, { zoneId: 'kv10-lounge', chairMat: this.mat.chairBlue, screenColor: 0x38bdf8 });
    this._addWorkstation(16.0, 11.8, 0, { zoneId: 'kv10-lounge', chairMat: this.mat.chairMint, screenColor: 0x2dd4bf });

    this._addPlant(19.2, 7.6, 1.18, true);
    this._addPlant(14.5, 13.4, 1.12);
    this._addPlant(3.4, 7.6, 1.1);

    // Khu vực Showroom Sản phẩm Truyền thông (Tầng 1 - góc Đông-Nam KV 10, phục vụ Cảnh 6 Video Giới thiệu)
    this._useFloor(1);
    const showroomBaseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
    const showroomDisplays = [
      { x: 17.5, z: 8.2, label: 'TVC 4K · AN BÌNH', col: 0x06b6d4 },
      { x: 18.6, z: 10.5, label: 'BRAND KIT 2026', col: 0x3b82f6 },
      { x: 17.5, z: 12.8, label: 'CHIẾN DỊCH IMC', col: 0x8b5cf6 },
    ];
    for (const sd of showroomDisplays) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), showroomBaseMat);
      ped.position.set(sd.x, 0.45, sd.z);
      ped.castShadow = true;
      this.group.add(ped);
      const scr = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.45, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: sd.col, emissiveIntensity: 0.55 })
      );
      scr.position.set(sd.x + 0.35, 1.65, sd.z);
      this.group.add(scr);
    }

    // KV 11 – Studio Quay Phim & Podcast (Tầng 2, x: 2.5, z: -2.0)
    this._useFloor(2);
    this._addWorkstation(1.2, -3.2, 0, { zoneId: 'kv11-studio', chairMat: this.mat.chairPurple, screenColor: 0xa855f7, dualMonitor: true });
    this._addWorkstation(3.8, -1.8, Math.PI, { zoneId: 'kv11-studio', chairMat: this.mat.chairBlue, screenColor: 0x38bdf8 });
    const greenScreen = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 2.5, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.7 })
    );
    greenScreen.position.set(2.5, 1.25, -6.2);
    greenScreen.castShadow = true;
    this.group.add(greenScreen);
    for (const lx of [0.6, 4.4]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.0, 8), this.mat.metalDark);
      pole.position.set(lx, 1.0, -4.6);
      this.group.add(pole);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.45, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.6 })
      );
      lamp.position.set(lx, 2.05, -4.55);
      this.group.add(lamp);
    }
    this._addPlant(6.8, -5.8, 1.05);

    // KV 12 – Phòng Dựng Phim & Kỹ Xảo VFX (Tầng 3, x: 31.0, z: -2.0 -> world X: +8.75)
    this._useFloor(3);
    this._addWorkstation(29.5, -3.0, 0, { zoneId: 'kv12-postprod', chairMat: this.mat.chairCyan, screenColor: 0x06b6d4, dualMonitor: true });
    this._addWorkstation(32.5, -1.6, Math.PI, { zoneId: 'kv12-postprod', chairMat: this.mat.chairMint, screenColor: 0x22d3ee, dualMonitor: true });
    this._addWorkstation(29.5, 0.4, 0, { zoneId: 'kv12-postprod', chairMat: this.mat.chairBlue, screenColor: 0x38bdf8, dualMonitor: true });
    const vfxScreen = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 1.8, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x06b6d4, emissiveIntensity: 0.5 })
    );
    vfxScreen.position.set(31.0, 1.9, -6.3);
    this.group.add(vfxScreen);
    this._addPlant(26.8, -5.8, 1.05);
  }
}
