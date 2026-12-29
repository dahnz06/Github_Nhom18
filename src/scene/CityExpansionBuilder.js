import * as THREE from 'three';
import {
  makePixelBoardTexture,
  makePixelFacadeTexture,
  makePixelRoadTexture,
  makePixelTileTexture,
} from './PixelTextureGenerator.js';

/**
 * Danh sách các địa danh nổi bật trong Thành Phố Pixel Mở Rộng để người dùng
 * bay camera khám phá nhanh ngoài trụ sở NOVA ENTERPRISE.
 */
export const CITY_LANDMARKS = [
  {
    id: 'nova-hq',
    label: '🏢 Trụ sở NOVA HQ (Trung tâm)',
    pos: [34, 24, 34],
    target: [0, 7.5, 0],
  },
  {
    id: 'nova-arena',
    label: '🏟️ Sân Vận Động NOVA Arena (Phía Đông)',
    pos: [122, 30, 52],
    target: [86, 4.5, 14],
  },
  {
    id: 'tv-tower',
    label: '🗼 Tháp Truyền Hình & Khu Tài Chính (Tây-Bắc)',
    pos: [-30, 38, -22],
    target: [-74, 16, -68],
  },
  {
    id: 'arc-de-triomphe',
    label: '🏛️ Khải Hoàn Môn & Đại lộ Paris (Phía Tây)',
    pos: [-64, 11, 31],
    target: [-86, 5, 29],
  },
  {
    id: 'canal-bridges',
    label: '🌉 Cầu Đá Kênh Đào & Thuyền Paris (Phía Nam)',
    pos: [-14, 11, 36],
    target: [-24, 1.0, 54],
  },
  {
    id: 'media-stage',
    label: '🎤 Sân Khấu Sự Kiện & Quảng Trường',
    pos: [32, 10, 31],
    target: [22, 2, 17],
  },
  {
    id: 'harbor-lighthouse',
    label: '⚓ Bến Cảng & Ngọn Hải Đăng (Đông-Nam)',
    pos: [118, 26, 94],
    target: [80, 5.0, 56],
  },
  {
    id: 'ferris-park',
    label: '🎡 Công Viên Vòng Quay Ven Sông (Tây-Nam)',
    pos: [-28, 18, 92],
    target: [-48, 9, 74],
  },
  {
    id: 'nova-skyport',
    label: '✈️ Sân Bay Quốc Tế NOVA Skyport (Đông-Bắc)',
    pos: [132, 34, -36],
    target: [88, 6, -78],
  },
  {
    id: 'tropical-beach',
    label: '🏖️ Bãi Biển Nhiệt Đới & Resort (Phía Nam)',
    pos: [24, 16, 138],
    target: [8, 3, 114],
  },
  {
    id: 'snow-mountain',
    label: '🏔️ Núi Tuyết, Thác Nước & Cáp Treo (Phía Bắc)',
    pos: [36, 38, -76],
    target: [-4, 14, -124],
  },
  {
    id: 'space-park',
    label: '🚀 Khu Vũ Trụ, Tên Lửa & Thiên Văn (Tây-Nam xa)',
    pos: [-68, 22, 114],
    target: [-94, 9, 92],
  },
  {
    id: 'city-overview',
    label: '🌍 Toàn Cảnh Đại Đô Thị Pixel 360°',
    pos: [155, 105, 170],
    target: [0, 8, 8],
  },
];

/**
 * Xây dựng 4 Khu Đô Thị & Công Trình Biểu Tượng Mở Rộng xung quanh thành phố NOVA
 * hoàn toàn theo phong cách Pixel Art / Voxel Pixel sắc nét (NearestFilter):
 * 1. Sân Vận Động Công Nghệ NOVA Arena (Phía Đông)
 * 2. Tháp Truyền Hình Pixel & Khu Tài Chính (Phía Tây-Bắc)
 * 3. Công Viên Chùa Tháp 3 Tầng & Hồ Sen (Phía Tây)
 * 4. Bến Cảng, Tàu Container & Ngọn Hải Đăng Xoay Đèn (Phía Đông-Nam)
 */
export class CityExpansionBuilder {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.lighthouseBeam = null;
    this.tvTowerRing = null;
    this.stadiumLights = [];
    this.harborShips = [];
    this.lotusSwans = [];
    this.atcRadar = null;
    this.airplane = null;
    this.waterfallDrops = [];
    this.cableCarA = null;
    this.cableCarB = null;
    this.spaceDishes = [];
    this.rocketSteam = [];
    this.beachSurf = null;

    this._buildOuterConnectingRoads();
    this._buildNovaArenaStadium();
    this._buildTvTowerFinancialDistrict();
    this._buildHarborAndLighthouse();
    this._buildNovaSkyportAirport();
    this._buildTropicalBeachResort();
    this._buildSnowMountainAndWaterfall();
    this._buildSpaceRoboticsPark();
  }

  _buildOuterConnectingRoads() {
    const roadMatX = new THREE.MeshStandardMaterial({
      map: makePixelRoadTexture(32, 2),
      roughness: 0.85,
    });
    const roadMatZ = new THREE.MeshStandardMaterial({
      map: makePixelRoadTexture(26, 1),
      roughness: 0.85,
    });

    // Kéo dài đại lộ chính ra Đông (tới Sân vận động) & Tây (tới Công viên Chùa Hồ Sen)
    const eastExt = new THREE.Mesh(new THREE.BoxGeometry(110, 0.055, 10.2), roadMatX);
    eastExt.position.set(110, -0.855, 28.4);
    eastExt.receiveShadow = true;
    this.group.add(eastExt);

    const westExt = new THREE.Mesh(new THREE.BoxGeometry(110, 0.055, 10.2), roadMatX);
    westExt.position.set(-110, -0.855, 28.4);
    westExt.receiveShadow = true;
    this.group.add(westExt);

    // Tuyến đường vành đai Tây (X = -60) nối lên Khu Tài Chính & Tháp Truyền Hình
    const westRing = new THREE.Mesh(new THREE.BoxGeometry(140, 0.055, 7.6), roadMatZ);
    westRing.rotation.y = Math.PI / 2;
    westRing.position.set(-60, -0.855, -26);
    westRing.receiveShadow = true;
    this.group.add(westRing);

    // Tuyến đường vành đai Đông (X = 62) tách làm 2 đoạn Bắc & Nam kênh đào để không cắt ngang mặt nước (Z = 47..61)
    const eastRingNorth = new THREE.Mesh(new THREE.BoxGeometry(91.5, 0.055, 7.6), roadMatZ);
    eastRingNorth.rotation.y = Math.PI / 2;
    eastRingNorth.position.set(62, -0.855, 0.75);
    eastRingNorth.receiveShadow = true;
    this.group.add(eastRingNorth);

    const eastRingSouth = new THREE.Mesh(new THREE.BoxGeometry(23.5, 0.055, 7.6), roadMatZ);
    eastRingSouth.rotation.y = Math.PI / 2;
    eastRingSouth.position.set(62, -0.855, 73.25);
    eastRingSouth.receiveShadow = true;
    this.group.add(eastRingSouth);
  }

  /**
   * 1. SÂN VẬN ĐỘNG CÔNG NGHỆ "NOVA ARENA" (Phía Đông: X = 86, Z = 10)
   */
  _buildNovaArenaStadium() {
    const g = new THREE.Group();
    g.position.set(86, -0.82, 10);

    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.14, 38),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xdbe3ed, 'floor', 18, 16), roughness: 0.8 })
    );
    plaza.position.y = 0.07;
    plaza.receiveShadow = true;
    g.add(plaza);

    // Mặt sân cỏ Pixel xanh kẻ vạch sân bóng trắng
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.12, 16),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0x16a34a, 'grass', 8, 5), roughness: 0.85 })
    );
    pitch.position.y = 0.22;
    g.add(pitch);

    const whiteLine = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const midLine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 15.2), whiteLine);
    midLine.position.set(0, 0.3, 0);
    const borderN = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.04, 0.24), whiteLine);
    borderN.position.set(0, 0.3, -7.4);
    const borderS = borderN.clone();
    borderS.position.set(0, 0.3, 7.4);
    const borderW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 15.0), whiteLine);
    borderW.position.set(-11.2, 0.3, 0);
    const borderE = borderW.clone();
    borderE.position.set(11.2, 0.3, 0);
    g.add(midLine, borderN, borderS, borderW, borderE);

    // Khán đài 4 phía giật bậc + vỏ ngoài kim loại trắng-xanh & mái vòm LED Cyan
    const standMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0x334155, 'corridor', 6, 2), roughness: 0.7 });
    const shellMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xf1f5f9, 'wall', 8, 2), roughness: 0.65 });
    const seatColors = [0x3b82f6, 0x06b6d4, 0xf59e0b];
    const ledCyan = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    for (const [sx, sz, w, d] of [
      [0, -11.5, 32, 6.2],
      [0, 11.5, 32, 6.2],
      [-15.5, 0, 6.2, 23],
      [15.5, 0, 6.2, 23],
    ]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 5.6, d), shellMat);
      base.position.set(sx, 2.8, sz);
      base.castShadow = true;
      g.add(base);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.55, d + 1.2), standMat);
      roof.position.set(sx, 6.0, sz);
      g.add(roof);
      const led = new THREE.Mesh(new THREE.BoxGeometry(w + 1.35, 0.22, d + 1.35), ledCyan);
      led.position.set(sx, 6.35, sz);
      g.add(led);
    }

    // Dãy ghế màu bậc thang bên trong khán đài Bắc & Nam
    for (let tier = 0; tier < 3; tier++) {
      const m = new THREE.MeshStandardMaterial({ color: seatColors[tier] });
      const rowN = new THREE.Mesh(new THREE.BoxGeometry(23, 0.85, 1.3), m);
      rowN.position.set(0, 1.1 + tier * 1.1, -8.6 - tier * 1.2);
      const rowS = rowN.clone();
      rowS.position.set(0, 1.1 + tier * 1.1, 8.6 + tier * 1.2);
      g.add(rowN, rowS);
    }

    // 4 Tháp đèn pha Sân Vận Động rực sáng 4 góc
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const [fx, fz] of [[-17.5, -13.5], [17.5, -13.5], [-17.5, 13.5], [17.5, 13.5]]) {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.65, 14.5, 0.65), standMat);
      pole.position.set(fx, 7.25, fz);
      g.add(pole);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 0.8), lampMat);
      bank.position.set(fx, 14.6, fz);
      bank.lookAt(86, 0, 10);
      g.add(bank);
      this.stadiumLights.push(bank);
    }

    // Bảng hiệu LED NOVA ARENA phía Tây mặt tiền
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 2.4),
      new THREE.MeshBasicMaterial({
        map: makePixelBoardTexture('NOVA ARENA STADIUM', 'Esports · Tech Expo · 2026', '#06B6D4', 'bars'),
      })
    );
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(-18.7, 4.2, 0);
    g.add(sign);

    this.group.add(g);
  }

  /**
   * 2. THÁP TRUYỀN HÌNH PIXEL & KHU TÀI CHÍNH (Phía Tây-Bắc: X = -74, Z = -68)
   */
  _buildTvTowerFinancialDistrict() {
    const g = new THREE.Group();
    g.position.set(-74, -0.82, -68);

    const basePlaza = new THREE.Mesh(
      new THREE.BoxGeometry(48, 0.16, 44),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xcbd5e1, 'floor', 18, 16), roughness: 0.8 })
    );
    basePlaza.position.y = 0.08;
    g.add(basePlaza);

    // Tháp Truyền Hình & Đài Quan Sát Pixel cao 46m
    const steelMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xf8fafc, 'wall', 2, 8), roughness: 0.45 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });

    const podium = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 11), navyMat);
    podium.position.y = 2.6;
    podium.castShadow = true;
    g.add(podium);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.4, 24, 4.4), steelMat);
    shaft.position.y = 17.0;
    shaft.castShadow = true;
    g.add(shaft);

    // Đài quan sát kính tầng cao (y = 27) + Vòng LED xoay
    const deckLower = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.2, 9.6), navyMat);
    deckLower.position.y = 26.2;
    const deckGlass = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.2, 8.8), glassMat);
    deckGlass.position.y = 28.4;
    const deckUpper = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.1, 9.6), navyMat);
    deckUpper.position.y = 30.5;
    g.add(deckLower, deckGlass, deckUpper);

    const glowRing = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.38, 10.6), cyanGlow);
    glowRing.position.y = 28.4;
    this.tvTowerRing = glowRing;
    g.add(glowRing);

    // Ăng-ten vươn cao + đèn chớp đỏ trên đỉnh (y = 46)
    const spire = new THREE.Mesh(new THREE.BoxGeometry(0.95, 14.5, 0.95), steelMat);
    spire.position.y = 38.2;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    tip.position.y = 45.8;
    g.add(spire, tip);

    // 4 Tòa nhà Haussmann / Beaux-Arts vệ tinh thay cho cao ốc kính tối màu để đồng bộ kiến trúc Châu Âu
    const euroStoneMat = new THREE.MeshStandardMaterial({ color: 0xe8dfd1, roughness: 0.78 });
    const euroCopperMat = new THREE.MeshStandardMaterial({ color: 0x4f7d7a, roughness: 0.55 });
    const satTowers = [
      { x: -16, z: -12, w: 12, h: 16, d: 12 },
      { x: 16, z: -10, w: 13, h: 18, d: 12 },
      { x: -15, z: 13, w: 11, h: 14, d: 11 },
      { x: 15, z: 14, w: 12, h: 15, d: 11 },
    ];
    for (const tw of satTowers) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(tw.w, tw.h, tw.d), euroStoneMat);
      b.position.set(tw.x, tw.h / 2, tw.z);
      b.castShadow = true;
      g.add(b);
      const mansard = new THREE.Mesh(new THREE.CylinderGeometry(tw.w * 0.42, tw.w * 0.56, 3.0, 4), euroCopperMat);
      mansard.rotation.y = Math.PI / 4;
      mansard.position.set(tw.x, tw.h + 1.5, tw.z);
      mansard.castShadow = true;
      g.add(mansard);
    }

    this.group.add(g);
  }

  /**
   * 3. CÔNG VIÊN CHÙA THÁP 3 TẦNG & HỒ SEN (Phía Tây: X = -84, Z = 22)
   */
  _buildPagodaLotusPark() {
    const g = new THREE.Group();
    g.position.set(-84, -0.82, 22);

    // Hồ Sen xanh ngọc rộng 24x22m
    const rimMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xcbd5e1, 'wall', 4, 4), roughness: 0.75 });
    const rim = new THREE.Mesh(new THREE.BoxGeometry(28, 0.38, 26), rimMat);
    rim.position.y = 0.19;
    g.add(rim);

    const pond = new THREE.Mesh(
      new THREE.BoxGeometry(25.6, 0.12, 23.6),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, transparent: true, opacity: 0.88 })
    );
    pond.position.y = 0.35;
    g.add(pond);

    // Đảo trung tâm + Chùa Tháp 3 tầng đỏ-vàng phong cách Pixel Á Đông
    const island = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.72, 10.5), rimMat);
    island.position.y = 0.42;
    g.add(island);

    const redWall = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
    const goldRoof = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const creamWall = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });

    const tiers = [
      { y: 0.8, w: 6.4, h: 3.0, rw: 8.6 },
      { y: 4.3, w: 4.8, h: 2.6, rw: 6.8 },
      { y: 7.4, w: 3.4, h: 2.2, rw: 5.2 },
    ];
    for (const tr of tiers) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(tr.w, tr.h, tr.w), creamWall);
      body.position.y = tr.y + tr.h / 2;
      body.castShadow = true;
      g.add(body);
      const pillarBand = new THREE.Mesh(new THREE.BoxGeometry(tr.w + 0.18, 0.4, tr.w + 0.18), redWall);
      pillarBand.position.y = tr.y + tr.h - 0.25;
      g.add(pillarBand);
      const eaves = new THREE.Mesh(new THREE.BoxGeometry(tr.rw, 0.55, tr.rw), goldRoof);
      eaves.position.y = tr.y + tr.h + 0.25;
      eaves.castShadow = true;
      g.add(eaves);
    }
    const finial = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), goldRoof);
    finial.position.y = 11.2;
    g.add(finial);

    // Cầu gỗ đỏ dẫn ra đảo Chùa & Cổng Torii đỏ ở lối vào phía Đông
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.24, 2.6), redWall);
    bridge.position.set(9.5, 0.68, 0);
    g.add(bridge);

    for (const tz of [-2.4, 2.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.55), redWall);
      col.position.set(14.8, 2.6, tz);
      g.add(col);
    }
    const toriiTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 6.8), redWall);
    toriiTop.position.set(14.8, 5.3, 0);
    g.add(toriiTop);

    // Lá sen xanh & Hoa sen hồng nổi quanh hồ + 2 Thiên nga trắng bơi nhẹ
    const padMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const lotusMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    const lotusCoords = [[-8, -7], [-10, 4], [-6, 8], [7, -8], [9, 7], [-9, -1], [4, 9], [-3, -9]];
    for (const [lx, lz] of lotusCoords) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 1.1), padMat);
      pad.position.set(lx, 0.44, lz);
      const flower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), lotusMat);
      flower.position.set(lx, 0.6, lz);
      g.add(pad, flower);
    }

    const swanMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let s = 0; s < 2; s++) {
      const sw = new THREE.Group();
      const sb = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 0.45), swanMat);
      const sn = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.2), swanMat);
      sn.position.set(0.32, 0.32, 0);
      sw.add(sb, sn);
      g.add(sw);
      this.lotusSwans.push({ mesh: sw, phase: s * Math.PI, r: 8.6 + s * 1.4 });
    }

    // Vườn cây anh đào hồng bao quanh công viên Chùa
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f });
    const pinkMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xf9a8d4, 'leaf', 2, 2), roughness: 0.75 });
    for (const [tx, tz] of [[-16, -14], [-16, 0], [-16, 14], [0, -16], [14, -15], [0, 16], [14, 15]]) {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 0.55), trunkMat);
      tr.position.set(tx, 1.1, tz);
      const cr = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 3.2), pinkMat);
      cr.position.set(tx, 3.1, tz);
      g.add(tr, cr);
    }

    this.group.add(g);
  }

  /**
   * 4. BẾN CẢNG & NGỌN HẢI ĐĂNG XOAY ĐÈN (Phía Đông-Nam: X = 80, Z = 56)
   */
  _buildHarborAndLighthouse() {
    const g = new THREE.Group();
    g.position.set(80, -0.82, 56);

    // Vịnh nước mở rộng phía Đông-Nam nối liền dòng sông chính
    const bay = new THREE.Mesh(
      new THREE.BoxGeometry(58, 0.14, 42),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, transparent: true, opacity: 0.9 })
    );
    bay.position.set(6, -0.06, 2);
    g.add(bay);

    // Cầu cảng bê tông & gỗ (Harbor Quay)
    const quayMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0x94a3b8, 'corridor', 8, 4), roughness: 0.8 });
    const quay = new THREE.Mesh(new THREE.BoxGeometry(46, 0.85, 11), quayMat);
    quay.position.set(-2, 0.35, -14);
    quay.castShadow = true;
    g.add(quay);

    // Ngọn Hải Đăng sọc Đỏ-Trắng Pixel cao 18m ở mũi cầu cảng (X_local = -20, Z_local = -14)
    const lh = new THREE.Group();
    lh.position.set(-20, 0.78, -14);
    for (let i = 0; i < 6; i++) {
      const w = 3.6 - i * 0.26;
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(w, 2.4, w),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xef4444 : 0xf8fafc, roughness: 0.6 })
      );
      seg.position.y = 1.2 + i * 2.4;
      seg.castShadow = true;
      lh.add(seg);
    }
    const lanternRoom = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 2.2), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lanternRoom.position.y = 15.4;
    const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    lhRoof.position.y = 17.5;
    lhRoof.rotation.y = Math.PI / 4;
    lh.add(lanternRoom, lhRoof);

    // Luồng ánh sáng Hải Đăng quét vòng 360° trên mặt vịnh
    const beamGroup = new THREE.Group();
    beamGroup.position.y = 15.4;
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.28, depthWrite: false });
    const beamA = new THREE.Mesh(new THREE.BoxGeometry(26, 1.4, 2.8), beamMat);
    beamA.position.x = 14;
    const beamB = new THREE.Mesh(new THREE.BoxGeometry(26, 1.4, 2.8), beamMat);
    beamB.position.x = -14;
    beamGroup.add(beamA, beamB);
    lh.add(beamGroup);
    this.lighthouseBeam = beamGroup;
    g.add(lh);

    // Cần cẩu bốc dỡ container màu cam + dãy container đủ màu trên cầu cảng
    const craneOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    const cTower = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9.5, 1.2), craneOrange);
    cTower.position.set(6, 5.2, -13);
    const cArm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 13.5), craneOrange);
    cArm.position.set(6, 9.8, -8.5);
    g.add(cTower, cArm);

    const contCols = [0xef4444, 0x2563eb, 0x10b981, 0xf59e0b, 0x06b6d4];
    for (let i = 0; i < 6; i++) {
      const ct = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.65, 1.8),
        new THREE.MeshStandardMaterial({ color: contCols[i % contCols.length], roughness: 0.65 })
      );
      ct.position.set(-8 + (i % 3) * 4.4, 1.6 + Math.floor(i / 3) * 1.7, -15.5);
      ct.castShadow = true;
      g.add(ct);
    }

    // Tàu chở hàng Container Pixel đang neo & nhấp nhô nhẹ bên cầu cảng
    const ship = new THREE.Group();
    ship.position.set(8, 0.15, -3);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(16, 1.8, 5.2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    hull.position.y = 0.9;
    ship.add(hull);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 4.6), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    bridge.position.set(-5.4, 3.6, 0);
    ship.add(bridge);
    for (let c = 0; c < 4; c++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.6, 3.8),
        new THREE.MeshStandardMaterial({ color: contCols[(c + 1) % contCols.length] })
      );
      box.position.set(-1.2 + c * 2.6, 2.5, 0);
      ship.add(box);
    }
    g.add(ship);
    this.harborShips.push({ mesh: ship, baseY: 0.15, phase: 0 });

    this.group.add(g);
  }

  /**
   * 5. SÂN BAY QUỐC TẾ "NOVA SKYPORT" (Phía Đông-Bắc: X = 88, Z = -78)
   * Gồm đường băng 90m có đèn nhấp nháy, nhà ga kính, tháp không lưu có radar xoay & máy bay cất/hạ cánh!
   */
  _buildNovaSkyportAirport() {
    const g = new THREE.Group();
    g.position.set(88, -0.82, -78);

    const tarmac = new THREE.Mesh(
      new THREE.BoxGeometry(92, 0.14, 42),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0x334155, 'corridor', 22, 10), roughness: 0.85 })
    );
    tarmac.position.y = 0.07;
    tarmac.receiveShadow = true;
    g.add(tarmac);

    // Vạch tim đường băng trắng & đèn dẫn đường xanh/vàng hai bên
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const rwLedMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (let rx = -38; rx <= 38; rx += 7.5) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 0.55), whiteMat);
      dash.position.set(rx, 0.16, 6);
      g.add(dash);
      for (const rz of [0.2, 11.8]) {
        const dot = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.35), rwLedMat);
        dot.position.set(rx, 0.24, rz);
        g.add(dot);
      }
    }

    // Nhà ga hành khách kính hiện đại (Terminal) + Biển NOVA SKYPORT
    const termMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xf1f5f9, 'wall', 8, 2), roughness: 0.6 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
    const termBody = new THREE.Mesh(new THREE.BoxGeometry(34, 6.2, 11), termMat);
    termBody.position.set(-4, 3.1, -12);
    termBody.castShadow = true;
    g.add(termBody);
    const termGlass = new THREE.Mesh(new THREE.BoxGeometry(31, 3.8, 0.14), glassMat);
    termGlass.position.set(-4, 3.0, -6.4);
    g.add(termGlass);
    const termRoof = new THREE.Mesh(new THREE.BoxGeometry(36, 0.65, 13.5), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    termRoof.position.set(-4, 6.5, -12);
    g.add(termRoof);
    const termSign = new THREE.Mesh(
      new THREE.PlaneGeometry(12.5, 2.2),
      new THREE.MeshBasicMaterial({ map: makePixelBoardTexture('NOVA SKYPORT INTL', 'Terminal 1 · Global Flights', '#06B6D4', 'noc') })
    );
    termSign.position.set(-4, 7.8, -5.2);
    g.add(termSign);

    // Tháp Không Lưu (ATC Tower) có Radar xoay trên đỉnh
    const atcBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16.5, 4.2), termMat);
    atcBase.position.set(22, 8.25, -11);
    atcBase.castShadow = true;
    g.add(atcBase);
    const atcCab = new THREE.Mesh(new THREE.BoxGeometry(7.0, 3.2, 7.0), glassMat);
    atcCab.position.set(22, 17.8, -11);
    const atcTop = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.7, 7.6), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    atcTop.position.set(22, 19.7, -11);
    const radar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 0.45), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    radar.position.set(22, 20.6, -11);
    this.atcRadar = radar;
    g.add(atcCab, atcTop, radar);

    // Máy bay hành khách Pixel Art (NOVA Air) chạy đà cất cánh & bay vòng quanh thành phố!
    const plane = new THREE.Group();
    const fuseMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.85, 1.85), fuseMat);
    fuse.position.y = 1.6;
    fuse.castShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 1.45), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    nose.position.set(5.8, 1.5, 0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 12.2), fuseMat);
    wing.position.set(0.4, 1.4, 0);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.28), tailMat);
    tailFin.position.set(-4.4, 3.4, 0);
    const tailWing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 4.4), tailMat);
    tailWing.position.set(-4.6, 1.9, 0);
    plane.add(fuse, nose, wing, tailFin, tailWing);
    plane.position.set(-34, 0.2, 6);
    g.add(plane);
    this.airplane = plane;

    this.group.add(g);
  }

  /**
   * 6. BÃI BIỂN NHIỆT ĐỚI & KHU NGHỈ DƯỠNG RESORT (Phía Nam: X = 8, Z = 114)
   */
  _buildTropicalBeachResort() {
    const g = new THREE.Group();
    g.position.set(8, -0.82, 114);

    // Bãi cát vàng Pixel & Biển xanh ngọc có dải sóng trắng
    const sand = new THREE.Mesh(
      new THREE.BoxGeometry(130, 0.22, 26),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xfde68a, 'floor', 24, 5), roughness: 0.9 })
    );
    sand.position.set(0, 0.05, -14);
    sand.receiveShadow = true;
    g.add(sand);

    const ocean = new THREE.Mesh(
      new THREE.BoxGeometry(160, 0.14, 52),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.22, transparent: true, opacity: 0.9 })
    );
    ocean.position.set(0, -0.06, 22);
    g.add(ocean);

    const surf = new THREE.Mesh(
      new THREE.BoxGeometry(130, 0.06, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 })
    );
    surf.position.set(0, 0.04, -1.5);
    this.beachSurf = surf;
    g.add(surf);

    // Cầu gỗ vươn ra biển + 2 Bungalow nghỉ dưỡng trên mặt nước
    const woodMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xb47b47, 'wood', 4, 2), roughness: 0.75 });
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 24), woodMat);
    pier.position.set(0, 0.75, 10);
    g.add(pier);

    for (const bx of [-7.2, 7.2]) {
      const bg = new THREE.Group();
      bg.position.set(bx, 0.75, 18);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.28, 7.5), woodMat);
      const hut = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 5.2), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
      hut.position.y = 1.6;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.8, 4), thatchMat);
      roof.position.y = 4.4;
      roof.rotation.y = Math.PI / 4;
      bg.add(deck, hut, roof);
      g.add(bg);
    }

    // 10 Cây Dừa Bãi Biển Pixel & 8 Ô dù nhiều màu trên cát
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e });
    const palmLeaf = new THREE.MeshStandardMaterial({ color: 0x16a34a });
    for (let i = 0; i < 10; i++) {
      const px = -46 + i * 10.2;
      const pz = -18 + (i % 2) * 5;
      const pg = new THREE.Group();
      pg.position.set(px, 0.16, pz);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), trunkMat);
      tr.position.y = 2.6;
      tr.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
      pg.add(tr);
      for (let f = 0; f < 4; f++) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.9), palmLeaf);
        frond.position.set(Math.cos((f * Math.PI) / 2) * 1.4, 5.1, Math.sin((f * Math.PI) / 2) * 1.4);
        frond.rotation.y = (f * Math.PI) / 2;
        pg.add(frond);
      }
      g.add(pg);
    }
    const umbCols = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899];
    for (let u = 0; u < 8; u++) {
      const ux = -36 + u * 10.4;
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), trunkMat);
      pole.position.set(ux, 1.3, -8);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 2.8), new THREE.MeshBasicMaterial({ color: umbCols[u % umbCols.length] }));
      top.position.set(ux, 2.55, -8);
      g.add(pole, top);
    }

    this.group.add(g);
  }

  /**
   * 7. DÃY NÚI TUYẾT PIXEL, THÁC NƯỚC ĐỘNG & CÁP TREO (Phía Bắc: X = -4, Z = -124)
   */
  _buildSnowMountainAndWaterfall() {
    const g = new THREE.Group();
    g.position.set(-4, -0.82, -124);

    const footMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0x166534, 'leaf', 6, 4), roughness: 0.85 });
    const rockMat = new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0x475569, 'wall', 6, 4), roughness: 0.82 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });

    // Đỉnh núi chính giật cấp 6 tầng (cao 42m) + 2 đỉnh phụ hai bên
    const peaks = [
      { cx: 0, cz: 0, baseW: 54, layers: 6, stepH: 6.8 },
      { cx: -38, cz: 8, baseW: 38, layers: 5, stepH: 5.5 },
      { cx: 40, cz: 6, baseW: 40, layers: 5, stepH: 5.8 },
    ];
    for (const pk of peaks) {
      for (let l = 0; l < pk.layers; l++) {
        const w = pk.baseW * (1 - l * 0.155);
        const mat = l === 0 ? footMat : l >= pk.layers - 2 ? snowMat : rockMat;
        const block = new THREE.Mesh(new THREE.BoxGeometry(w, pk.stepH, w * 0.82), mat);
        block.position.set(pk.cx, pk.stepH / 2 + l * pk.stepH, pk.cz);
        block.castShadow = true;
        g.add(block);
      }
    }

    // Thác nước Pixel đổ từ tầng núi xuống hồ nước trong xanh phía trước
    const wfBody = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 22, 1.4),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
    );
    wfBody.position.set(0, 11.2, 15.8);
    g.add(wfBody);

    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    for (let i = 0; i < 14; i++) {
      const drop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.9), dropMat);
      g.add(drop);
      this.waterfallDrops.push({ mesh: drop, x: -2.0 + (i % 5) * 1.0, phase: i * 0.21 });
    }

    const lake = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.18, 18),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, transparent: true, opacity: 0.9 })
    );
    lake.position.set(0, 0.12, 26);
    g.add(lake);

    // Tuyến Cáp Treo 2 Cabin đỏ-vàng chạy qua lại từ chân núi lên đỉnh (Z: 28 -> 6, Y: 6 -> 26)
    const cableGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(18, 6, 32),
      new THREE.Vector3(18, 28, 4),
    ]);
    const cable = new THREE.Line(cableGeo, new THREE.LineBasicMaterial({ color: 0x0f172a }));
    g.add(cable);

    const makeCabin = (col) => {
      const c = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 2.2), new THREE.MeshStandardMaterial({ color: col }));
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.85, 2.26), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      c.add(box, win);
      return c;
    };
    this.cableCarA = makeCabin(0xef4444);
    this.cableCarB = makeCabin(0xf59e0b);
    g.add(this.cableCarA, this.cableCarB);

    this.group.add(g);
  }

  /**
   * 8. KHU CÔNG NGHỆ CAO & VIỆN VŨ TRỤ (Phía Tây-Nam xa: X = -94, Z = 92)
   * Gồm Tên Lửa Vũ Trụ trên bệ phóng có khói bay, Nhà Vòm Thiên Văn & 2 Chảo Radar xoay!
   */
  _buildSpaceRoboticsPark() {
    const g = new THREE.Group();
    g.position.set(-94, -0.82, 92);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(48, 0.18, 44),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xcbd5e1, 'corridor', 16, 14), roughness: 0.78 })
    );
    pad.position.y = 0.09;
    g.add(pad);

    // 1. Tên Lửa Vũ Trụ NOVA-X cao 28m trên bệ phóng kèm tháp giàn phóng
    const rWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const rRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    const rDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(3.6, 20, 3.6), rWhite);
    rBody.position.set(-8, 12, -4);
    rBody.castShadow = true;
    const rBand = new THREE.Mesh(new THREE.BoxGeometry(3.75, 2.2, 3.75), rRed);
    rBand.position.set(-8, 17, -4);
    const rCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.2, 4), rRed);
    rCone.position.set(-8, 25.1, -4);
    rCone.rotation.y = Math.PI / 4;
    const gantry = new THREE.Mesh(new THREE.BoxGeometry(2.4, 24, 2.4), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    gantry.position.set(-13.5, 12, -4);
    g.add(rBody, rBand, rCone, gantry);

    const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 8; i++) {
      const puff = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), steamMat);
      g.add(puff);
      this.rocketSteam.push({ mesh: puff, ang: (i / 8) * Math.PI * 2, phase: i * 0.35 });
    }

    // 2. Nhà Vòm Thiên Văn (Planetarium Dome) màu trắng phát sáng viền Cyan
    const domeBase = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 16), rDark);
    domeBase.position.set(10, 2.1, 6);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), rWhite);
    dome.position.set(10, 4.2, 6);
    const domeLed = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.35, 16.4), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    domeLed.position.set(10, 4.2, 6);
    g.add(domeBase, dome, domeLed);

    // 3. 2 Chảo Radar Không Gian xoay chậm
    for (const [dx, dz, ph] of [[12, -12, 0], [-14, 12, 2.2]]) {
      const dg = new THREE.Group();
      dg.position.set(dx, 0.2, dz);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.5, 2.4), rDark);
      ped.position.y = 2.25;
      dg.add(ped);
      const dishWrap = new THREE.Group();
      dishWrap.position.y = 5.2;
      const dish = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 0.8), rWhite);
      dish.rotation.x = -0.55;
      dishWrap.add(dish);
      dg.add(dishWrap);
      g.add(dg);
      this.spaceDishes.push({ mesh: dishWrap, phase: ph });
    }

    this.group.add(g);
  }

  update(t) {
    if (this.lighthouseBeam) {
      this.lighthouseBeam.rotation.y = t * 0.65;
    }
    if (this.tvTowerRing) {
      this.tvTowerRing.rotation.y = t * 0.45;
    }
    if (this.atcRadar) {
      this.atcRadar.rotation.y = t * 2.2;
    }
    // Máy bay NOVA Air chạy đà đường băng -> cất cánh -> bay vòng -> hạ cánh (chu kỳ 32s)
    if (this.airplane) {
      const p = (t % 32) / 32;
      if (p < 0.25) {
        const u = p / 0.25;
        this.airplane.position.set(-36 + u * 72, 0.2 + Math.max(0, (u - 0.55) * 16), 6);
        this.airplane.rotation.set(0, 0, u > 0.55 ? 0.18 : 0);
      } else if (p < 0.78) {
        const u = (p - 0.25) / 0.53;
        const ang = u * Math.PI * 2;
        const ax = Math.cos(ang) * 62;
        const az = 6 + Math.sin(ang) * 44;
        const ay = 18 + Math.sin(ang * 2) * 4;
        this.airplane.position.set(ax, ay, az);
        this.airplane.rotation.set(0, -ang - Math.PI / 2, 0.12);
      } else {
        const u = (p - 0.78) / 0.22;
        this.airplane.position.set(-36 + u * 26, 0.2 + (1 - u) * 10, 6);
        this.airplane.rotation.set(0, 0, -0.1 * (1 - u));
      }
    }
    // Thác nước đổ & Cáp treo 2 cabin chạy ngược chiều
    for (const wd of this.waterfallDrops) {
      const c = (t * 0.95 + wd.phase) % 1;
      wd.mesh.position.set(wd.x, 22 - c * 21.5, 16.5 + c * 1.2);
    }
    if (this.cableCarA && this.cableCarB) {
      const u = (Math.sin(t * 0.35) + 1) * 0.5;
      this.cableCarA.position.set(18, 5.2 + u * 21.5, 32 - u * 28);
      this.cableCarB.position.set(18, 26.7 - u * 21.5, 4 + u * 28);
    }
    // Chảo radar xoay & hơi khói bệ phóng Tên lửa + sóng biển
    for (const sd of this.spaceDishes) {
      sd.mesh.rotation.y = Math.sin(t * 0.5 + sd.phase) * 1.2;
    }
    for (const st of this.rocketSteam) {
      const c = (t * 0.8 + st.phase) % 1;
      st.mesh.position.set(-8 + Math.cos(st.ang) * (2.2 + c * 4.5), 1.4 + c * 2.2, -4 + Math.sin(st.ang) * (2.2 + c * 4.5));
      const sc = 0.7 + c * 1.2;
      st.mesh.scale.set(sc, sc, sc);
    }
    if (this.beachSurf) {
      this.beachSurf.position.z = -1.5 + Math.sin(t * 1.8) * 1.1;
    }
    for (const s of this.harborShips) {
      s.mesh.position.y = s.baseY + Math.sin(t * 1.8 + s.phase) * 0.12;
      s.mesh.rotation.z = Math.sin(t * 1.2 + s.phase) * 0.02;
    }
    for (const sw of this.lotusSwans) {
      const a = t * 0.45 + sw.phase;
      sw.mesh.position.set(Math.cos(a) * sw.r, 0.56, Math.sin(a) * sw.r);
      sw.mesh.rotation.y = -a + Math.PI / 2;
    }
  }
}
