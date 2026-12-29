import * as THREE from 'three';
import {
  getStoneFacadeTexture,
  getVerdigrisCopperTexture,
  getSlateRoofTexture,
  getTerracottaTileTexture,
  getRoofBumpTexture,
  getBrickSidewalkTexture,
  getAsphaltTexture,
  getStripedAwningTexture,
  getGroundFloorStoneTexture,
  getHaussmannOuterBlockTexture,
  getCanalWaterRippleTexture,
  createMediaBillboardTexture,
  makeMorrisPosterTexture,
} from './DioramaTextureFactory.js';
import { createPixelCharacterSprite } from './PixelArtCharacterFactory.js';

/**
 * Xây dựng Cảnh quan Đô thị Châu Âu Low-Poly / Stylized Diorama (cảm hứng Paris thu nhỏ)
 * bao quanh trụ sở chính NOVA ENTERPRISE 4 tầng:
 * - Dãy nhà Haussmann kem/be, mái Mansard đồng xanh ngọc & mái ngói cam đỏ, mái hiên sọc, ki-ốt lục giác
 * - Tháp khung sắt thu nhỏ & Tháp chuông Gothic điểm nhấn đường chân trời
 * - Vỉa hè gạch đỏ bó vỉa trắng, đường nhựa xám đậm có vạch qua đường, đèn giao thông
 * - Kênh đào xanh ngọc có lốp đệm bờ, bến gỗ, 3 thuyền chạy kèm hạt bọt nước
 * - Quảng trường đài phun nước tượng đá + lối xuống ga Metro + cột đồng hồ
 * - Cây xanh Icosahedron flatShading (InstancedMesh), xe buýt/taxi/vespa có khói xả, máy bay đỏ, xe nâng bảo trì
 */
export class EuropeanDioramaBuilder {
  constructor(group, officeScene) {
    this.group = group;
    this.officeScene = officeScene;
    this.boats = [];
    this.vehicles = [];
    this.biplane = null;
    this.gulls = [];
    this.canalWaterMat = null;
    this.tram = null;
    this.pedestrianMesh = null;
    this.pedestrianData = [];
    this.nightBulbMat = null;
    this.hqUplights = [];
    this.billboardMeshes = [];
    this.interactiveObjects = [];
    this.fountainJets = [];
    this.fountainBoostUntil = 0;
    this.stagePartyUntil = 0;
    this.boatBoostUntil = 0;
    this.heroVan = null;
    this.heroVanDish = null;
    this.heroVanBeacons = [];
    this.drones = [];
    this.premiereSpotlights = [];
    this.outdoorSoftboxes = [];
    this._raycaster = new THREE.Raycaster();
    this._dummy = new THREE.Object3D();

    this._buildStreetAndPlaza();
    this._buildHaussmannDistrict();
    this._buildOuterHaussmannRings();
    this._buildLandmarks();
    this._buildCanalAndBoats();
    this._buildCanalBridges();
    this._buildFountainAndMetro();
    this._buildLowPolyTreesInstanced();
    this._buildBoulevardPropsInstanced();
    this._buildParisTramway();
    this._buildCanalPedestrians();
    this._buildOutdoorMediaStageAndBillboards();
    this._buildOutdoorShootSetAndPremiere();
    this._buildMaintenanceVignette();
    this._buildDioramaVehicles();
    this._buildBiplaneAndSeagulls();
    this._buildCameraDrones();

    this.officeScene.onTick((t, dt = 0.016) => this._update(t, dt));
  }

  _buildStreetAndPlaza() {
    // Vỉa hè gạch đỏ cổ điển quanh khu đô thị (giữ nguyên mặt tiền thoáng trước NOVA HQ)
    const brickSidewalkMat = new THREE.MeshStandardMaterial({
      map: getBrickSidewalkTexture(),
      roughness: 0.85,
    });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xe8dfd1, roughness: 0.7 });
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: getAsphaltTexture(),
      roughness: 0.82,
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // Đại lộ Đông-Tây (gồm 2 trục chính và 2 trục vành đai ngoài)
    for (const rz of [29, -32, -78, 86]) {
      const road = new THREE.Mesh(new THREE.BoxGeometry(280, 0.08, 10), asphaltMat);
      road.position.set(0, -0.79, rz);
      road.receiveShadow = true;
      this.group.add(road);

      // Vạch kẻ đường & vạch sang đường (zebra crossing)
      for (let zx = -90; zx <= 90; zx += 30) {
        for (let s = -3.6; s <= 3.6; s += 1.2) {
          const zebra = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.55), stripeMat);
          zebra.position.set(zx, -0.74, rz + s);
          this.group.add(zebra);
        }
      }
      // Bó vỉa đá trắng hai bên đường
      for (const side of [-5.25, 5.25]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(280, 0.14, 0.45), curbMat);
        curb.position.set(0, -0.76, rz + side);
        this.group.add(curb);
      }
    }

    // Đại lộ Bắc-Nam (tách làm 2 đoạn Bắc & Nam kênh đào Z=47..61 để không cắt ngang mặt nước)
    const nsSegments = [
      { len: 177, cz: -41.5 }, // z: -130 .. +47.0
      { len: 69, cz: 95.5 },   // z: +61.0 .. +130
    ];
    for (const rx of [-41, 41, -92, 92]) {
      for (const seg of nsSegments) {
        const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.075, seg.len), asphaltMat);
        nsRoad.position.set(rx, -0.795, seg.cz);
        nsRoad.receiveShadow = true;
        this.group.add(nsRoad);
        for (const side of [-5.0, 5.0]) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, seg.len), curbMat);
          curb.position.set(rx + side, -0.76, seg.cz);
          this.group.add(curb);
        }
      }
    }

    // Dải vỉa hè gạch đỏ phủ kín các ô phố Tây, Đông, Bắc, Nam & 4 góc
    const sidewalks = [
      [-66, -2, 38, 54],
      [66, -2, 38, 54],
      [0, -54, 175, 34],
      [-52, 40, 54, 16],
      [52, 40, 54, 16],
      [-118, -2, 44, 180],
      [118, -2, 44, 180],
      [0, -108, 260, 48],
      [0, 114, 260, 44],
    ];
    for (const [sx, sz, sw, sd] of sidewalks) {
      const swMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.1, sd), brickSidewalkMat);
      swMesh.position.set(sx, -0.8, sz);
      swMesh.receiveShadow = true;
      this.group.add(swMesh);
    }

    // Đèn giao thông xanh-đỏ-vàng ở 2 ngã tư phía trước
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.5 });
    for (const [tx, tz] of [[-24, 24], [24, 24]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.6, 8), poleMat);
      pole.position.set(tx, 1.0, tz);
      this.group.add(pole);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.42), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      box.position.set(tx, 2.5, tz);
      this.group.add(box);
      [0xef4444, 0xfacc15, 0x22c55e].forEach((c, idx) => {
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.46), new THREE.MeshBasicMaterial({ color: c }));
        bulb.position.set(tx, 2.8 - idx * 0.3, tz);
        this.group.add(bulb);
      });
    }
  }

  _createHaussmannBuilding(w, h, d, roofType = 'mansard', wallHex = 0xe8dfd1, awningHex = null) {
    const g = new THREE.Group();
    const hexStr = '#' + wallHex.toString(16).padStart(6, '0');
    const wallMat = new THREE.MeshStandardMaterial({
      map: getStoneFacadeTexture(hexStr),
      roughness: 0.8,
    });
    const groundMat = new THREE.MeshStandardMaterial({
      map: getGroundFloorStoneTexture('#9c9082'),
      roughness: 0.85,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8f5f0, roughness: 0.65 });
    const shutterMat = new THREE.MeshStandardMaterial({ color: roofType === 'terracotta' ? 0x6b4c35 : 0x4f772d, roughness: 0.7 });
    const winGlassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.22, metalness: 0.35 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });

    // 1. Tầng trệt ốp đá sẫm màu (0 .. 2.8m)
    const groundH = 2.8;
    const groundBody = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, groundH, d + 0.08), groundMat);
    groundBody.position.y = groundH / 2;
    groundBody.castShadow = true;
    groundBody.receiveShadow = true;
    g.add(groundBody);

    // 2. Các tầng giữa đá vôi kem/be (2.8 .. h)
    const upperH = Math.max(3.5, h - groundH);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), wallMat);
    body.position.y = groundH + upperH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Phào chỉ ngang nhô ra chia tầng + lan can áp mái
    const floors = Math.max(3, Math.round(h / 3.0));
    for (let f = 1; f <= floors; f++) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.24, d + 0.28), trimMat);
      ledge.position.y = (h / floors) * f;
      g.add(ledge);
    }
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.24, d + 0.22), ironMat);
    parapet.position.y = h + 0.14;
    g.add(parapet);

    // Cửa sổ cao các tầng giữa + chớp gỗ olive/nâu + ban công sắt rèn đen
    const cols = Math.max(2, Math.floor(w / 2.6));
    for (let f = 1; f < floors; f++) {
      const wy = groundH + (f - 0.5) * (upperH / Math.max(1, floors - 1));
      for (let c = 0; c < cols; c++) {
        const wx = -w / 2 + 1.4 + c * ((w - 2.8) / Math.max(1, cols - 1));
        for (const zSide of [d / 2 + 0.03, -d / 2 - 0.03]) {
          const glass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.42, 0.08), winGlassMat);
          glass.position.set(wx, wy, zSide);
          g.add(glass);

          const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.36, 0.04), shutterMat);
          shutter.position.set(wx, wy, zSide * 0.99);
          g.add(shutter);

          const rail = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.38, 0.28), ironMat);
          rail.position.set(wx, wy - 0.64, zSide + (zSide > 0 ? 0.15 : -0.15));
          g.add(rail);
        }
      }
    }

    // Cửa vòm cửa hàng/bistro tầng trệt + Mái hiên vải kẻ sọc (đỏ-trắng, xanh rêu-kem, vàng-trắng)
    const archMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.7 });
    for (const zDir of [1, -1]) {
      const archDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.16, 10, 1, false, 0, Math.PI), archMat);
      archDoor.rotation.z = Math.PI / 2;
      archDoor.rotation.y = Math.PI / 2;
      archDoor.position.set(0, 1.3, zDir * (d / 2 + 0.06));
      g.add(archDoor);
    }

    const chosenAwning = awningHex || (roofType === 'terracotta' ? '#c95a2b' : roofType === 'slate' ? '#4f772d' : '#d97706');
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.76, 0.22, 1.35),
      new THREE.MeshStandardMaterial({ map: getStripedAwningTexture(chosenAwning), roughness: 0.75 })
    );
    awning.position.set(0, 2.45, d / 2 + 0.66);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    g.add(awning);

    // Hệ mái Mansard 3 tông (#4f7d7a, #525e6b, #c85b2c) kèm cửa sổ áp mái nhô ra & cụm ống khói gạch
    const roofMap =
      roofType === 'slate'
        ? getSlateRoofTexture()
        : roofType === 'terracotta'
        ? getTerracottaTileTexture()
        : getVerdigrisCopperTexture();
    const mansardMat = new THREE.MeshStandardMaterial({
      map: roofMap,
      bumpMap: getRoofBumpTexture(),
      bumpScale: 0.12,
      roughness: 0.58,
    });
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.56, 2.7, 4), mansardMat);
    roof.scale.set(1, 1, d / w);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + 1.45;
    roof.castShadow = true;
    g.add(roof);

    const dormerCount = Math.max(2, Math.floor(w / 3.4));
    for (let dm = 0; dm < dormerCount; dm++) {
      const dx = -w * 0.32 + dm * ((w * 0.64) / Math.max(1, dormerCount - 1));
      for (const zDir of [1, -1]) {
        const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.95), trimMat);
        dormer.position.set(dx, h + 1.1, zDir * (d * 0.43));
        dormer.castShadow = true;
        g.add(dormer);
        const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.65, 0.1), winGlassMat);
        dGlass.position.set(dx, h + 1.1, zDir * (d * 0.43 + 0.48));
        g.add(dGlass);
      }
    }

    const skylight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.25, d * 0.34), winGlassMat);
    skylight.position.y = h + 2.72;
    g.add(skylight);

    const brickMat = new THREE.MeshStandardMaterial({ map: getBrickSidewalkTexture(), roughness: 0.85 });
    for (const cx of [-w * 0.26, 0, w * 0.26]) {
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.55, 0.62), brickMat);
      chimney.position.set(cx, h + 2.5, -d * 0.14);
      chimney.castShadow = true;
      g.add(chimney);
    }

    return g;
  }

  _createHaussmannCornerBuilding(r = 5.5, h = 11.5, wallHex = 0xefe6d5) {
    const g = new THREE.Group();
    const hexStr = '#' + wallHex.toString(16).padStart(6, '0');
    const wallMat = new THREE.MeshStandardMaterial({ map: getStoneFacadeTexture(hexStr), roughness: 0.78 });
    const groundMat = new THREE.MeshStandardMaterial({ map: getGroundFloorStoneTexture('#9c9082'), roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8f5f0, roughness: 0.65 });
    const copperMat = new THREE.MeshStandardMaterial({ map: getVerdigrisCopperTexture(), roughness: 0.48, metalness: 0.18 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.22, metalness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.6 });

    const groundCyl = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.15, r + 0.2, 2.8, 12), groundMat);
    groundCyl.position.y = 1.4;
    groundCyl.castShadow = true;
    g.add(groundCyl);

    const upperH = h - 2.8;
    const bodyCyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, upperH, 12), wallMat);
    bodyCyl.position.y = 2.8 + upperH / 2;
    bodyCyl.castShadow = true;
    bodyCyl.receiveShadow = true;
    g.add(bodyCyl);

    for (const ly of [2.8, h * 0.56, h]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.24, r + 0.24, 0.24, 12), trimMat);
      ring.position.y = ly;
      g.add(ring);
    }

    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      const wx = Math.cos(ang) * (r + 0.04);
      const wz = Math.sin(ang) * (r + 0.04);
      for (const wy of [4.6, 7.8]) {
        const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.18), winMat);
        wPane.position.set(wx, wy, wz);
        wPane.rotation.y = -ang + Math.PI / 2;
        g.add(wPane);
      }
    }

    // Chóp mái vòm đồng xanh ngọc + chóp nhọn vàng đồng
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.96, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), copperMat);
    dome.scale.set(1, 1.15, 1);
    dome.position.y = h + 0.1;
    dome.castShadow = true;
    g.add(dome);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 8), goldMat);
    spire.position.y = h + r * 1.15 + 0.7;
    g.add(spire);
    return g;
  }

  _buildHaussmannDistrict() {
    // Dãy nhà liên kế chữ L / chữ U xây sát vách ôm sát vỉa hè nội đô
    const blocks = [
      // Dãy phía Tây (liên tục sát vách)
      { x: -51, z: -15, w: 13, h: 11.0, d: 13, roof: 'slate', col: 0xefe6d5, aw: '#c95a2b' },
      { x: -51, z: -2, w: 13, h: 9.8, d: 13, roof: 'terracotta', col: 0xd9cfc1, aw: '#4f772d' },
      { x: -51, z: 11, w: 13, h: 11.4, d: 13, roof: 'mansard', col: 0xe8dfd1, aw: '#d97706' },
      { x: -65, z: -14, w: 15, h: 11.8, d: 14, roof: 'mansard', col: 0xe8dfd1, aw: '#c95a2b' },
      { x: -65, z: 0, w: 15, h: 10.6, d: 14, roof: 'slate', col: 0xd9cfc1, aw: '#4f772d' },
      { x: -65, z: 14, w: 15, h: 11.2, d: 14, roof: 'terracotta', col: 0xefe6d5, aw: '#d97706' },
      // Dãy phía Đông (liên tục sát vách)
      { x: 51, z: -15, w: 13, h: 10.8, d: 13, roof: 'terracotta', col: 0xe8dfd1, aw: '#4f772d' },
      { x: 51, z: -2, w: 13, h: 9.8, d: 13, roof: 'slate', col: 0xd9cfc1, aw: '#c95a2b' },
      { x: 51, z: 11, w: 13, h: 11.2, d: 13, roof: 'mansard', col: 0xefe6d5, aw: '#d97706' },
      { x: 65, z: -14, w: 15, h: 11.6, d: 14, roof: 'slate', col: 0xefe6d5, aw: '#c95a2b' },
      { x: 65, z: 0, w: 15, h: 10.5, d: 14, roof: 'mansard', col: 0xd9cfc1, aw: '#4f772d' },
      { x: 65, z: 14, w: 15, h: 11.4, d: 14, roof: 'terracotta', col: 0xe8dfd1, aw: '#c95a2b' },
      // Dãy phía Bắc (sau lưng NOVA HQ, liên kế sát vách)
      { x: -27, z: -45, w: 18, h: 11.5, d: 12, roof: 'mansard', col: 0xe8dfd1, aw: '#c95a2b' },
      { x: -9, z: -45, w: 18, h: 10.4, d: 12, roof: 'terracotta', col: 0xd9cfc1, aw: '#4f772d' },
      { x: 9, z: -45, w: 18, h: 11.8, d: 12, roof: 'mansard', col: 0xefe6d5, aw: '#d97706' },
      { x: 27, z: -45, w: 18, h: 10.6, d: 12, roof: 'slate', col: 0xd9cfc1, aw: '#c95a2b' },
      { x: -27, z: -59, w: 18, h: 11.2, d: 14, roof: 'slate', col: 0xd9cfc1, aw: '#4f772d' },
      { x: -9, z: -59, w: 18, h: 12.2, d: 14, roof: 'mansard', col: 0xe8dfd1, aw: '#c95a2b' },
      { x: 9, z: -59, w: 18, h: 10.8, d: 14, roof: 'terracotta', col: 0xefe6d5, aw: '#d97706' },
      { x: 27, z: -59, w: 18, h: 11.6, d: 14, roof: 'mansard', col: 0xd9cfc1, aw: '#4f772d' },
      // Ô phố góc Nam-Tây & Nam-Đông + lấp đầy các góc trung tâm
      { x: -56, z: 40, w: 15, h: 9.2, d: 10, roof: 'terracotta', col: 0xe8dfd1, aw: '#c95a2b' },
      { x: -72, z: 40, w: 16, h: 10.2, d: 10, roof: 'mansard', col: 0xd9cfc1, aw: '#4f772d' },
      { x: 56, z: 40, w: 15, h: 9.4, d: 10, roof: 'mansard', col: 0xd9cfc1, aw: '#d97706' },
      { x: 72, z: 40, w: 16, h: 10.4, d: 10, roof: 'slate', col: 0xefe6d5, aw: '#c95a2b' },
      // Ô phố góc Nam-Đông (giữ trống khu vực x: -63..-27, z: 72 làm Công viên Vòng Quay Ven Sông)
      { x: -18, z: 72, w: 18, h: 10.4, d: 12, roof: 'terracotta', col: 0xefe6d5, aw: '#d97706' },
      { x: 0, z: 72, w: 18, h: 11.2, d: 12, roof: 'mansard', col: 0xd9cfc1, aw: '#c95a2b' },
      { x: 18, z: 72, w: 18, h: 9.8, d: 12, roof: 'slate', col: 0xe8dfd1, aw: '#4f772d' },
      { x: 36, z: 72, w: 18, h: 10.8, d: 12, roof: 'mansard', col: 0xefe6d5, aw: '#d97706' },
      { x: 54, z: 72, w: 18, h: 10.2, d: 12, roof: 'terracotta', col: 0xd9cfc1, aw: '#c95a2b' },
    ];

    for (const b of blocks) {
      const building = this._createHaussmannBuilding(b.w, b.h, b.d, b.roof, b.col, b.aw);
      building.position.set(b.x, -0.75, b.z);
      this.group.add(building);
    }

    // Tòa nhà góc bo tròn Haussmann đội chóp mái vòm đồng xanh ngọc tại các ngã tư
    const corners = [
      [-48, 20, 5.2, 11.6, 0xefe6d5],
      [48, 20, 5.2, 11.6, 0xe8dfd1],
      [-48, -23, 5.2, 11.4, 0xd9cfc1],
      [48, -23, 5.2, 11.4, 0xefe6d5],
      [-52, -41, 5.0, 11.8, 0xe8dfd1],
      [52, -41, 5.0, 11.8, 0xd9cfc1],
    ];
    for (const [cx, cz, cr, ch, col] of corners) {
      const corner = this._createHaussmannCornerBuilding(cr, ch, col);
      corner.position.set(cx, -0.75, cz);
      this.group.add(corner);
    }

    // Ki-ốt bán báo/hoa hình lục giác màu xanh rêu (tách khỏi NOVA Coffee, Billboard & Trạm xe buýt)
    const kioskMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.65, flatShading: true });
    for (const [kx, kz] of [[-36, 21.5], [29.5, 21.5]]) {
      const kiosk = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.35, 2.5, 6), kioskMat);
      kiosk.position.set(kx, 0.5, kz);
      kiosk.castShadow = true;
      this.group.add(kiosk);
      const kRoof = new THREE.Mesh(
        new THREE.ConeGeometry(1.65, 1.1, 6),
        new THREE.MeshStandardMaterial({ color: 0x4f7d7a, flatShading: true })
      );
      kRoof.position.set(kx, 2.25, kz);
      this.group.add(kRoof);
    }

    const baseIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    for (const [cx, cz, ucol] of [
      [-43, 15, 0xc95a2b], [-43, 19, 0x2563eb], [-43, 2, 0x06b6d4],
      [43, 15, 0x06b6d4], [43, 19, 0xf59e0b], [43, 2, 0xc95a2b],
    ]) {
      const uBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 8), baseIronMat);
      uBase.position.set(cx, -0.71, cz);
      this.group.add(uBase);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), baseIronMat);
      stick.position.set(cx, 0.35, cz);
      this.group.add(stick);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.55, 8), new THREE.MeshStandardMaterial({ color: ucol, flatShading: true }));
      umb.position.set(cx, 1.55, cz);
      this.group.add(umb);
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8), tableMat);
      tbl.position.set(cx, -0.1, cz);
      this.group.add(tbl);
      const chr = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.35), chairMat);
      chr.position.set(cx + 0.65, -0.52, cz);
      this.group.add(chr);
    }
  }

  /**
   * 2 vòng ô phố Haussmann vành đai ngoài chạy bao kín 4 phía tới tận chân trời,
   * sử dụng InstancedMesh cho mái, cửa sổ áp mái & ống khói để tối ưu FPS.
   */
  _buildOuterHaussmannRings() {
    const landmarkClearZones = [
      { x: 86, z: 14, r: 28 },   // NOVA Arena
      { x: -74, z: -68, r: 28 }, // TV Tower
      { x: 80, z: 56, r: 26 },   // Harbor & Lighthouse
      { x: 88, z: -78, r: 34 },  // NOVA Skyport Airport
      { x: 8, z: 114, r: 32 },   // Tropical Beach
      { x: -4, z: -124, r: 32 }, // Snow Mountain
      { x: -94, z: 92, r: 28 },  // Space Park
      { x: -34, z: 57, r: 22 },  // Ferris Park
      { x: -86, z: 29, r: 18 },  // Arc de Triomphe
    ];
    const hitsLandmark = (x, z) => landmarkClearZones.some((lz) => Math.hypot(x - lz.x, z - lz.z) < lz.r);

    const outerSpecs = [];
    // Vòng 1 & 2 phía Tây (x = -108, -130)
    for (const x of [-108, -130]) {
      for (let z = -115; z <= 115; z += 22) {
        if (Math.abs(z - 29) < 12 || Math.abs(z - 54) < 12 || Math.abs(z + 78) < 12 || Math.abs(z - 86) < 12) continue;
        if (hitsLandmark(x, z)) continue;
        outerSpecs.push({ x, z, w: 18, h: 10.5 + ((Math.abs(x + z) % 5) * 0.6), d: 18 });
      }
    }
    // Vòng 1 & 2 phía Đông (x = 108, 130)
    for (const x of [108, 130]) {
      for (let z = -115; z <= 115; z += 22) {
        if (Math.abs(z - 29) < 12 || Math.abs(z - 54) < 12 || Math.abs(z + 78) < 12 || Math.abs(z - 86) < 12) continue;
        if (hitsLandmark(x, z)) continue;
        outerSpecs.push({ x, z, w: 18, h: 10.2 + ((Math.abs(x - z) % 5) * 0.6), d: 18 });
      }
    }
    // Vòng 1 & 2 phía Bắc (z = -96, -118, -140)
    for (const z of [-96, -118, -140]) {
      for (let x = -110; x <= 110; x += 22) {
        if (Math.abs(x + 41) < 12 || Math.abs(x - 41) < 12 || Math.abs(x + 92) < 12 || Math.abs(x - 92) < 12) continue;
        if (hitsLandmark(x, z)) continue;
        outerSpecs.push({ x, z, w: 19, h: 11.0 + ((Math.abs(x + z) % 4) * 0.7), d: 16 });
      }
    }
    // Vòng 1 & 2 phía Nam (z = 102, 124)
    for (const z of [102, 124]) {
      for (let x = -110; x <= 110; x += 22) {
        if (Math.abs(x + 41) < 12 || Math.abs(x - 41) < 12 || Math.abs(x + 92) < 12 || Math.abs(x - 92) < 12) continue;
        if (hitsLandmark(x, z)) continue;
        outerSpecs.push({ x, z, w: 19, h: 10.0 + ((Math.abs(x - z) % 4) * 0.6), d: 16 });
      }
    }

    const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
    const bodyMat = new THREE.MeshStandardMaterial({ map: getHaussmannOuterBlockTexture('#e8dfd1'), roughness: 0.8 });
    const roofGeo = new THREE.CylinderGeometry(0.42, 0.56, 1, 4);
    const roofMats = [
      new THREE.MeshStandardMaterial({ map: getVerdigrisCopperTexture(), roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ map: getSlateRoofTexture(), roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ map: getTerracottaTileTexture(), roughness: 0.68 }),
    ];
    const dormerGeo = new THREE.BoxGeometry(1.0, 1.0, 0.9);
    const dormerMat = new THREE.MeshStandardMaterial({ color: 0xf8f5f0, roughness: 0.65 });
    const chimneyGeo = new THREE.BoxGeometry(0.65, 1.6, 0.65);
    const chimneyMat = new THREE.MeshStandardMaterial({ map: getBrickSidewalkTexture(), roughness: 0.85 });

    const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, outerSpecs.length);
    bodies.castShadow = true;
    bodies.receiveShadow = true;

    const bucket = [[], [], []];
    outerSpecs.forEach((sp, i) => {
      this._dummy.position.set(sp.x, sp.h / 2 - 0.75, sp.z);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(sp.w, sp.h, sp.d);
      this._dummy.updateMatrix();
      bodies.setMatrixAt(i, this._dummy.matrix);
      bucket[i % 3].push(sp);
    });
    this.group.add(bodies);

    bucket.forEach((list, bIdx) => {
      if (!list.length) return;
      const roofs = new THREE.InstancedMesh(roofGeo, roofMats[bIdx], list.length);
      roofs.castShadow = true;
      const dormers = new THREE.InstancedMesh(dormerGeo, dormerMat, list.length * 2);
      const chimneys = new THREE.InstancedMesh(chimneyGeo, chimneyMat, list.length * 2);
      list.forEach((sp, j) => {
        this._dummy.position.set(sp.x, sp.h + 0.68, sp.z);
        this._dummy.rotation.set(0, Math.PI / 4, 0);
        this._dummy.scale.set(sp.w, 2.7, sp.d);
        this._dummy.updateMatrix();
        roofs.setMatrixAt(j, this._dummy.matrix);

        for (let k = 0; k < 2; k++) {
          const dx = sp.x + (k === 0 ? -sp.w * 0.25 : sp.w * 0.25);
          this._dummy.position.set(dx, sp.h + 0.3, sp.z + sp.d * 0.43);
          this._dummy.rotation.set(0, 0, 0);
          this._dummy.scale.set(1, 1, 1);
          this._dummy.updateMatrix();
          dormers.setMatrixAt(j * 2 + k, this._dummy.matrix);

          this._dummy.position.set(dx, sp.h + 1.8, sp.z - sp.d * 0.15);
          this._dummy.updateMatrix();
          chimneys.setMatrixAt(j * 2 + k, this._dummy.matrix);
        }
      });
      this.group.add(roofs, dormers, chimneys);
    });
  }

  _buildLandmarks() {
    // 1. Tháp khung sắt thu nhỏ phong cách Paris ở góc Tây-Bắc xa (-68, -56)
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x7c5c3e, roughness: 0.6, metalness: 0.4, wireframe: true });
    const towerGroup = new THREE.Group();
    towerGroup.position.set(-68, -0.75, -56);
    const baseT = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.2, 12, 4), ironMat);
    baseT.position.y = 6;
    towerGroup.add(baseT);
    const midT = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 14, 4), ironMat);
    midT.position.y = 19;
    towerGroup.add(midT);
    const topT = new THREE.Mesh(new THREE.ConeGeometry(1.2, 10, 4), ironMat);
    topT.position.y = 31;
    towerGroup.add(topT);
    this.group.add(towerGroup);

    // 2. Tháp chuông Gothic cửa kính màu ở góc Đông-Bắc xa (72, -58)
    const gothic = new THREE.Group();
    gothic.position.set(72, -0.75, -58);
    const gBody = new THREE.Mesh(
      new THREE.BoxGeometry(8, 20, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9cfc1, roughness: 0.78, flatShading: true })
    );
    gBody.position.y = 10;
    gBody.castShadow = true;
    gothic.add(gBody);
    const stainedGlass = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 9, 8.2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x2563eb, emissiveIntensity: 0.35 })
    );
    stainedGlass.position.y = 11;
    gothic.add(stainedGlass);
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(4.8, 9.5, 4),
      new THREE.MeshStandardMaterial({ color: 0x4f7d7a, flatShading: true })
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 24.7;
    gothic.add(spire);
    // 3. Khải Hoàn Môn thu nhỏ (Mini Arc de Triomphe) ở cuối đại lộ phía Tây (-86, 29)
    const arc = new THREE.Group();
    arc.position.set(-86, -0.75, 29);
    const arcStone = new THREE.MeshStandardMaterial({ map: getStoneFacadeTexture('#e8dfd1'), roughness: 0.78 });
    for (const az of [-3.6, 3.6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(5.5, 9.5, 2.8), arcStone);
      pier.position.set(0, 4.75, az);
      pier.castShadow = true;
      arc.add(pier);
    }
    const arcTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 10.6), arcStone);
    arcTop.position.set(0, 11.2, 0);
    arcTop.castShadow = true;
    arc.add(arcTop);
    const arcLedge = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.55, 11.2), new THREE.MeshStandardMaterial({ color: 0xf8f5f0 }));
    arcLedge.position.set(0, 13.0, 0);
    arc.add(arcLedge);
    this.group.add(arc);

    // 4. Hai Cột áp phích Colonne Morris Paris chi tiết (đế đá bát giác, poster NOVA TECH, diềm mái, chóp vàng đồng)
    const morrisMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.55 });
    const morrisStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.78 });
    const morrisGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.7 });
    const morrisPosterMat = new THREE.MeshStandardMaterial({ map: makeMorrisPosterTexture(), roughness: 0.55 });
    for (const [mx, mz] of [[-15.5, 22.0], [16.5, 22.0]]) {
      const mGroup = new THREE.Group();
      mGroup.position.set(mx, -0.75, mz);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.45, 8), morrisStoneMat);
      plinth.position.y = 0.225;
      plinth.castShadow = true;
      mGroup.add(plinth);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 2.2, 12), morrisPosterMat);
      drum.position.y = 1.55;
      drum.castShadow = true;
      mGroup.add(drum);
      const valance = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 0.26, 8), morrisMat);
      valance.position.y = 2.75;
      mGroup.add(valance);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), morrisMat);
      dome.position.y = 2.86;
      mGroup.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 8), morrisGoldMat);
      finial.position.y = 3.78;
      mGroup.add(finial);
      this.group.add(mGroup);
    }

    // Vườn Pháp cắt tỉa hình học (Jardin à la française) hai bên trục vào sảnh chính
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x4f772d, roughness: 0.8, flatShading: true });
    for (const hx of [-6.2, 6.2]) {
      for (const hz of [17.5, 20.5]) {
        const hedge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 1.4), hedgeMat);
        hedge.position.set(hx, -0.35, hz);
        hedge.castShadow = true;
        this.group.add(hedge);
      }
    }
  }

  _buildCanalAndBoats() {
    // Kênh đào nước xanh ngọc có gợn sóng chuyển động chạy dọc phía Nam (z = 54)
    const waterMat = new THREE.MeshStandardMaterial({
      map: getCanalWaterRippleTexture(),
      color: 0x38b6a8,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.92,
    });
    this.canalWaterMat = waterMat;
    const stoneWallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, flatShading: true });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });

    const canalBed = new THREE.Mesh(
      new THREE.BoxGeometry(290, 0.2, 13.2),
      new THREE.MeshStandardMaterial({ color: 0x134e4a, roughness: 0.95 })
    );
    canalBed.position.set(0, -1.25, 54);
    this.group.add(canalBed);

    const canalWater = new THREE.Mesh(new THREE.BoxGeometry(290, 0.18, 13), waterMat);
    canalWater.position.set(0, -0.92, 54);
    this.group.add(canalWater);

    // Hai bên kè bờ đá + lốp xe đệm bờ màu đen
    for (const wz of [47.1, 60.9]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(290, 1.1, 0.9), stoneWallMat);
      wall.position.set(0, -0.45, wz);
      this.group.add(wall);
    }
    for (let tx = -75; tx <= 75; tx += 15) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.18, 6, 10), tireMat);
      tire.position.set(tx, -0.42, 47.7);
      this.group.add(tire);
    }

    // Bến gỗ nhỏ nâng cao độ chuẩn kèm cọc gỗ & lan can gọn gàng (không chạm làn thuyền Z=52)
    const pierGroup = new THREE.Group();
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 2.5), woodMat);
    pierDeck.position.set(-14, -0.25, 48.85);
    pierDeck.castShadow = true;
    pierGroup.add(pierDeck);
    for (const [px, pz] of [[-16.5, 47.8], [-11.5, 47.8], [-16.5, 49.9], [-11.5, 49.9]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.85, 6), woodMat);
      post.position.set(px, -0.35, pz);
      pierGroup.add(post);
    }
    for (const rx of [-16.5, -11.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.2), woodMat);
      rail.position.set(rx, 0.35, 48.85);
      pierGroup.add(rail);
    }
    this.group.add(pierGroup);

    // 3 chiếc thuyền / sà lan low-poly kèm hạt bọt nước
    const boatConfigs = [
      { x: -45, z: 52, dir: 1, speed: 3.4, hull: 0xc95a2b, cabin: 0xf8fafc },
      { x: 20, z: 56, dir: -1, speed: 2.8, hull: 0x1e3a8a, cabin: 0xfacc15 },
      { x: 55, z: 52, dir: 1, speed: 3.1, hull: 0x4f7d7a, cabin: 0xe8dfd1 },
    ];
    const foamGeo = new THREE.BoxGeometry(0.32, 0.12, 0.32);
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });

    for (const bc of boatConfigs) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, 1.65), new THREE.MeshStandardMaterial({ color: bc.hull, flatShading: true }));
      hull.position.y = 0.2;
      boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.2), new THREE.MeshStandardMaterial({ color: bc.cabin, flatShading: true }));
      cabin.position.set(-0.5, 0.9, 0);
      boat.add(cabin);
      // Hạt bọt nước trắng phía sau đuôi thuyền
      const wakes = [];
      for (let w = 0; w < 4; w++) {
        const f = new THREE.Mesh(foamGeo, foamMat);
        f.position.set(-2.5 - w * 0.75, 0.02, (w % 2 === 0 ? 0.25 : -0.25));
        boat.add(f);
        wakes.push(f);
      }
      boat.position.set(bc.x, -0.78, bc.z);
      if (bc.dir < 0) boat.rotation.y = Math.PI;
      this.group.add(boat);
      this.boats.push({ mesh: boat, dir: bc.dir, speed: bc.speed, wakes });
    }
  }

  _buildFountainAndMetro() {
    // Quảng trường Đài phun nước Tượng đá (-36, 38)
    const plazaGroup = new THREE.Group();
    plazaGroup.position.set(-36, -0.75, 38);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.65, 12), new THREE.MeshStandardMaterial({ color: 0xd9cfc1, flatShading: true }));
    basin.position.y = 0.32;
    plazaGroup.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    water.position.y = 0.64;
    plazaGroup.add(water);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xe8dfd1, flatShading: true }));
    plinth.position.y = 1.4;
    plazaGroup.add(plinth);
    const statue = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), new THREE.MeshStandardMaterial({ color: 0x4f7d7a, flatShading: true }));
    statue.position.y = 2.95;
    plazaGroup.add(statue);
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 });
    for (let j = 0; j < 6; j++) {
      const jet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.18), jetMat);
      jet.position.set(Math.cos((j / 6) * Math.PI * 2) * 1.4, 1.2, Math.sin((j / 6) * Math.PI * 2) * 1.4);
      plazaGroup.add(jet);
      this.fountainJets.push({ mesh: jet, phase: j * 1.1 });
    }
    plazaGroup.userData.interactiveLandmark = {
      id: 'fountain',
      title: '⛲ Quảng Trường Đài Phun Nước Paris',
      desc: 'Tâm điểm giao lưu cư dân, không gian nghỉ ngơi & bối cảnh quay ngoại cảnh.',
      actionLabel: '💦 Phun Nước Cao',
      actionType: 'fountain-boost',
      camPos: [-24, 10, 50],
      camTarget: [-36, 1.5, 38],
    };
    this.interactiveObjects.push(plazaGroup);
    this.group.add(plazaGroup);

    // Lối xuống ga Metro + cột đồng hồ công cộng (36, 38)
    const metro = new THREE.Group();
    metro.position.set(36, -0.75, 38);
    metro.userData.interactiveLandmark = {
      id: 'metro',
      title: '🚇 Ga Tàu Điện Ngầm Metro Paris',
      desc: 'Kết nối giao thông công cộng hiện đại dẫn thẳng tới trụ sở NOVA TECH.',
      actionLabel: '🔔 Phát Chuông Ga Metro',
      actionType: 'metro-chime',
      camPos: [48, 10, 50],
      camTarget: [36, 1.5, 38],
    };
    this.interactiveObjects.push(metro);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.45 });
    const stairBox = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.4, 3.2), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    stairBox.position.y = 0.1;
    metro.add(stairBox);
    for (const rz of [-1.5, 1.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.95, 0.14), railMat);
      rail.position.set(0, 0.65, rz);
      metro.add(rail);
    }
    const clockPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.8, 8), railMat);
    clockPost.position.set(-3.1, 1.9, 1.4);
    metro.add(clockPost);
    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 12), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(-3.1, 3.85, 1.4);
    metro.add(clockFace);
    this.group.add(metro);
  }

  _buildLowPolyTreesInstanced() {
    // Hàng cây xanh Low-Poly dọc hai bên đại lộ & các ô phố vòng ngoài (tránh mặt đường Z=24..34 & Trạm xe buýt)
    const treePositions = [
      [-43, 35], [-29, 35], [-43, 42], [-29, 42],
      [29, 35], [43, 35], [29, 42], [43, 42],
      [-43, -24], [-43, -12], [-43, 0], [-43, 12],
      [43, -24], [43, -12], [43, 0], [43, 12],
      [-34, -39], [-16, -39], [16, -39], [34, -39],
      [-55, -72], [-35, -72], [-15, -72], [15, -72], [35, -72], [55, -72],
      [-55, 25], [-72, 25], [55, 25], [72, 25],
      [-86, -48], [-86, -18], [-86, 12], [86, -48], [86, -18], [86, 12],
      [-65, 80], [-35, 80], [-10, 80], [10, 80], [35, 80], [65, 80],
    ];
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 1.8, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, flatShading: true });
    const crownGeo = new THREE.IcosahedronGeometry(1.45, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x6ab04c, roughness: 0.78, flatShading: true });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length * 2);
    crowns.castShadow = true;

    const palette = [new THREE.Color(0x5eb83c), new THREE.Color(0x78cc45), new THREE.Color(0x44bd32)];
    treePositions.forEach(([x, z], i) => {
      const s = 0.85 + (i % 3) * 0.2;
      this._dummy.position.set(x, 0.15, z);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(s, s, s);
      this._dummy.updateMatrix();
      trunks.setMatrixAt(i, this._dummy.matrix);

      // Tán chính + tán phụ lệch tạo hình khối đa giác rõ nét dưới nắng
      this._dummy.position.set(x, 1.85 * s, z);
      this._dummy.rotation.set(0, i * 0.7, 0);
      this._dummy.scale.set(s, s, s);
      this._dummy.updateMatrix();
      crowns.setMatrixAt(i * 2, this._dummy.matrix);
      crowns.setColorAt(i * 2, palette[i % palette.length]);

      this._dummy.position.set(x + 0.55 * s, 2.35 * s, z - 0.35 * s);
      this._dummy.rotation.set(0, i * 1.4, 0);
      this._dummy.scale.set(s * 0.72, s * 0.72, s * 0.72);
      this._dummy.updateMatrix();
      crowns.setMatrixAt(i * 2 + 1, this._dummy.matrix);
      crowns.setColorAt(i * 2 + 1, palette[(i + 1) % palette.length]);
    });
    this.group.add(trunks, crowns);
  }

  _buildBoulevardPropsInstanced() {
    // Cột đèn đường gang đúc xanh rêu dọc các đại lộ (tránh xa đài phun nước, ga Metro & cầu kênh đào)
    const lampCoords = [];
    const nearBlocked = (lx, lz) =>
      Math.hypot(lx + 19.8, lz - 23.0) < 4.5 ||
      Math.hypot(lx + 29.5, lz - 19.2) < 5.5 ||
      Math.hypot(lx + 36, lz - 21.5) < 3.5 ||
      Math.hypot(lx - 29.5, lz - 21.5) < 3.5 ||
      Math.hypot(lx + 36, lz - 38) < 6.5 ||
      Math.hypot(lx - 36, lz - 38) < 6.5 ||
      Math.hypot(lx + 24, lz - 54) < 9.5 ||
      Math.hypot(lx - 24, lz - 54) < 9.5;
    for (let x = -72; x <= 72; x += 18) {
      if (Math.abs(x) < 16) continue;
      for (const z of [23.8, 34.2, -26.8, -37.2]) {
        if (!nearBlocked(x, z)) lampCoords.push([x, z]);
      }
    }
    for (let z = -20; z <= 20; z += 14) {
      if (!nearBlocked(-36.2, z)) lampCoords.push([-36.2, z]);
      if (!nearBlocked(36.2, z)) lampCoords.push([36.2, z]);
    }
    const postGeo = new THREE.CylinderGeometry(0.11, 0.16, 3.6, 6);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.55 });
    const bulbGeo = new THREE.SphereGeometry(0.28, 8, 6);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.25,
    });
    this.nightBulbMat = bulbMat;

    const posts = new THREE.InstancedMesh(postGeo, postMat, lampCoords.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCoords.length);
    lampCoords.forEach(([lx, lz], i) => {
      this._dummy.position.set(lx, 1.05, lz);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(1, 1, 1);
      this._dummy.updateMatrix();
      posts.setMatrixAt(i, this._dummy.matrix);

      this._dummy.position.set(lx, 2.95, lz);
      this._dummy.updateMatrix();
      bulbs.setMatrixAt(i, this._dummy.matrix);
    });
    this.group.add(posts, bulbs);
  }

  _buildMaintenanceVignette() {
    // Tiểu cảnh xe nâng bảo trì mặt tiền + công nhân áo phản quang + cọc tiêu cam
    const g = new THREE.Group();
    g.position.set(-44, -0.75, 24);
    const truck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 1.6), new THREE.MeshStandardMaterial({ color: 0x64748b, flatShading: true }));
    truck.position.y = 0.65;
    g.add(truck);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.2, 0.25), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    arm.position.set(-0.5, 2.8, 0);
    arm.rotation.z = 0.35;
    g.add(arm);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.95), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
    basket.position.set(-1.3, 4.6, 0);
    g.add(basket);
    const worker = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 0.35), new THREE.MeshStandardMaterial({ color: 0x84cc16 }));
    worker.position.set(-1.3, 5.2, 0);
    g.add(worker);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, flatShading: true });
    for (const [cx, cz] of [[-2.4, 1.2], [0, 1.4], [2.4, 1.2]]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 6), coneMat);
      cone.position.set(cx, 0.28, cz);
      g.add(cone);
    }
    this.group.add(g);
  }

  _buildDioramaVehicles() {
    // Xe Van Truyền thông NOVA MEDIA (làn riêng z = 25.8) + đoàn xe đại lộ Bắc (không trùng làn với EnvironmentBuilder)
    const specs = [
      { z: 25.8, x: -38, dir: 1, speed: 6.4, w: 5.0, h: 1.85, d: 1.85, col: 0x1e3a8a, topCol: 0x38bdf8, isHeroVan: true },
      { z: -30.2, x: -30, dir: 1, speed: 6.2, w: 4.6, h: 1.85, d: 1.7, col: 0x7e22ce, topCol: 0xf8fafc },
      { z: -30.2, x: 25, dir: 1, speed: 6.2, w: 4.2, h: 1.75, d: 1.65, col: 0x0f766e, topCol: 0xf8fafc },
      { z: -33.8, x: 35, dir: -1, speed: 7.5, w: 1.6, h: 0.95, d: 0.75, col: 0xf97316, topCol: 0xfef3c7 },
      { z: -33.8, x: -20, dir: -1, speed: 7.5, w: 2.8, h: 1.2, d: 1.4, col: 0xfacc15, topCol: 0xfacc15 },
    ];
    const puffGeo = new THREE.IcosahedronGeometry(0.18, 0);
    const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.68 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.2 });

    for (const sp of specs) {
      const v = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(sp.w, sp.h * 0.55, sp.d), new THREE.MeshStandardMaterial({ color: sp.col, flatShading: true }));
      base.position.y = sp.h * 0.38;
      base.castShadow = true;
      v.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.72, sp.h * 0.4, sp.d * 0.92), new THREE.MeshStandardMaterial({ color: sp.topCol, flatShading: true }));
      top.position.set(-sp.w * 0.08, sp.h * 0.82, 0);
      v.add(top);
      // Bánh xe đen 4 góc
      for (const wx of [-sp.w * 0.32, sp.w * 0.32]) {
        for (const wz of [-sp.d * 0.48, sp.d * 0.48]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 8), wheelMat);
          wh.rotation.x = Math.PI / 2;
          wh.position.set(wx, 0.28, wz);
          v.add(wh);
        }
      }
      if (sp.isHeroVan) {
        const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, sp.d * 0.84), glassMat);
        windshield.position.set(sp.w * 0.32, sp.h * 0.75, 0);
        v.add(windshield);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(sp.w + 0.04, 0.16, sp.d + 0.04), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        stripe.position.y = sp.h * 0.52;
        v.add(stripe);
        // Màn hình LED bên hông xe NOVA MEDIA
        const sideScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 0.75),
          new THREE.MeshBasicMaterial({ map: createMediaBillboardTexture('NOVA MEDIA', 'OB Van Live 4K', 'Truyền hình Lưu động') })
        );
        sideScreen.position.set(-0.3, sp.h * 0.78, sp.d / 2 + 0.03);
        v.add(sideScreen);
        // Chảo vệ tinh mini xoay trên nóc xe
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.12, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        dish.position.set(-0.6, sp.h * 1.15, 0);
        v.add(dish);
        this.heroVanDish = dish;
        // Đèn chớp xanh/vàng trên nóc xe OB Van
        for (const [bx, bcol] of [[1.1, 0x38bdf8], [0.6, 0xfacc15]]) {
          const bMat = new THREE.MeshBasicMaterial({ color: bcol });
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bMat);
          beacon.position.set(bx, sp.h * 1.08, 0);
          v.add(beacon);
          this.heroVanBeacons.push(beacon);
        }
        this.heroVan = v;
      }
      const puffs = [];
      for (let p = 0; p < 3; p++) {
        const pf = new THREE.Mesh(puffGeo, puffMat);
        pf.position.set(-sp.w / 2 - 0.5 - p * 0.55, 0.35 + p * 0.14, 0);
        v.add(pf);
        puffs.push(pf);
      }
      v.position.set(sp.x, -0.72, sp.z);
      if (sp.dir < 0) v.rotation.y = Math.PI;
      this.group.add(v);
      this.vehicles.push({ mesh: v, z: sp.z, dir: sp.dir, speed: sp.speed, puffs });
    }
  }

  _buildOutdoorShootSetAndPremiere() {
    // 1. Phim trường ngoài trời ven kênh đào (x = -10, z = 40.5 — thoáng khỏi cầu & đài phun nước)
    const shootG = new THREE.Group();
    shootG.position.set(-10, -0.75, 40.5);
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 1.35, 6), darkMat);
    tripod.position.set(0, 0.68, 0);
    shootG.add(tripod);
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.72), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    camBody.position.set(0, 1.45, 0);
    shootG.add(camBody);
    // 2 đèn Softbox
    for (const sx of [-1.6, 1.6]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 1.9, 6), darkMat);
      stand.position.set(sx, 0.95, 0.3);
      shootG.add(stand);
      const sbMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, emissive: 0xfef08a, emissiveIntensity: 0.45 });
      const softbox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.22), sbMat);
      softbox.position.set(sx, 1.95, 0.3);
      softbox.lookAt(0, 1.2, 2.2);
      shootG.add(softbox);
      this.outdoorSoftboxes.push(sbMat);
    }
    // Ghế đạo diễn & bảng Clapperboard
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.78, 0.6), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
    chair.position.set(-1.1, 0.39, -0.9);
    shootG.add(chair);
    const clap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.06), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    clap.position.set(0.75, 1.15, 1.2);
    shootG.add(clap);
    // Quay phim & Diễn viên Pixel Art
    const camOp = createPixelCharacterSprite({ isAgent: false, hairStyle: 'cap', outfit: 0x0284c7, propTag: 'tablet' });
    camOp.spriteRoot.position.set(-0.65, 0, -0.2);
    shootG.add(camOp.spriteRoot);
    const actor = createPixelCharacterSprite({ isAgent: false, hairStyle: 'bob', outfit: 0xe11d48, propTag: 'clipboard' });
    actor.spriteRoot.position.set(0.2, 0, 2.2);
    shootG.add(actor.spriteRoot);
    this.group.add(shootG);

    // 2. Sân khấu Thảm Đỏ mini (NOVA PREMIERE) trước lối vào chính (x = -10.8, z = 16.5..22.5)
    const premG = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.72 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });
    for (const sx of [-12.9, -8.7]) {
      for (const sz of [16.8, 19.6, 22.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.95, 8), goldMat);
        post.position.set(sx, -0.28, sz);
        premG.add(post);
      }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.6, 6), ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(sx, 0.1, 19.6);
      premG.add(rope);
    }
    const backdrop = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.2, 0.16),
      new THREE.MeshStandardMaterial({ map: createMediaBillboardTexture('NOVA PREMIERE', 'Thảm Đỏ Sự Kiện', 'La Samaritaine Paris') })
    );
    backdrop.position.set(-7.2, 0.35, 16.2);
    backdrop.rotation.y = -0.35;
    premG.add(backdrop);
    for (const lx of [-13.4, -8.2]) {
      const beamMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 12.0, 10, 1, true), beamMat);
      beam.position.set(lx, 5.2, 22.2);
      beam.rotation.x = Math.PI;
      beam.visible = false;
      premG.add(beam);
      this.premiereSpotlights.push(beam);
    }
    this.group.add(premG);
  }

  _buildCameraDrones() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
    const rotorMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.7 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    for (let i = 0; i < 2; i++) {
      const dGroup = new THREE.Group();
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.95), bodyMat);
      dGroup.add(core);
      const camLens = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
      camLens.position.set(0, -0.22, 0.25);
      dGroup.add(camLens);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), ledMat);
      led.position.set(0, 0.2, 0);
      dGroup.add(led);
      const rotors = [];
      for (const [rx, rz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 8), rotorMat);
        r.position.set(rx, 0.2, rz);
        dGroup.add(r);
        rotors.push(r);
      }
      dGroup.position.set(i === 0 ? -24 : 24, 22.5, 22);
      this.group.add(dGroup);
      this.drones.push({ group: dGroup, rotors, phase: i * Math.PI });
    }
  }

  setDemoEffect(name, active = true) {
    if (name === 'premiere-lights') {
      this.premiereSpotlights.forEach((b) => { b.visible = active; });
    } else if (name === 'outdoor-shoot') {
      this.outdoorSoftboxes.forEach((m) => { m.emissiveIntensity = active ? 1.4 : 0.45; });
    }
  }

  _buildBiplaneAndSeagulls() {
    // Máy bay cánh quạt nhỏ màu đỏ bay vòng trên bầu trời
    const plane = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, flatShading: true });
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.7), redMat);
    plane.add(fuse);
    for (const wy of [-0.2, 0.55]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 3.6), redMat);
      wing.position.set(0.2, wy, 0);
      plane.add(wing);
    }
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.14), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    prop.position.set(1.4, 0, 0);
    plane.add(prop);
    plane.position.set(0, 34, 0);
    this.group.add(plane);
    this.biplane = { group: plane, prop };

    // Vài chú chim hải âu trắng bay lượn gần kênh đào
    const gullMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 5; i++) {
      const gull = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.22), gullMat);
      gull.position.set(-20 + i * 10, 10 + (i % 2) * 2, 46);
      this.group.add(gull);
      this.gulls.push({ mesh: gull, phase: i * 1.3 });
    }
  }

  _buildCanalBridges() {
    // 2 Cầu đá vòm kiểu Paris bắc qua kênh đào nối phố Nam với quảng trường (x = -24, 24; z = 54)
    const stoneMat = new THREE.MeshStandardMaterial({ map: getStoneFacadeTexture('#e8dfd1'), roughness: 0.78 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
    const deckMat = new THREE.MeshStandardMaterial({ map: getBrickSidewalkTexture(), roughness: 0.85 });

    for (const bx of [-24, 24]) {
      const bridge = new THREE.Group();
      bridge.position.set(bx, -0.75, 54);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 17.5), deckMat);
      deck.position.y = 1.8;
      deck.castShadow = true;
      deck.receiveShadow = true;
      bridge.add(deck);

      for (const pz of [-7.4, 7.4]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.35, 2.4), stoneMat);
        pier.position.set(0, 0.72, pz);
        pier.castShadow = true;
        bridge.add(pier);
      }

      for (const rx of [-3.2, 3.2]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 17.5), railMat);
        rail.position.set(rx, 2.5, 0);
        bridge.add(rail);
        for (const lz of [-7.2, 0, 7.2]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.0, 6), railMat);
          post.position.set(rx, 3.05, lz);
          bridge.add(post);
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), this.nightBulbMat || new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
          globe.position.set(rx, 4.15, lz);
          bridge.add(globe);
        }
      }
      bridge.userData.interactiveLandmark = {
        id: 'canal-bridges',
        title: '🌉 Cầu Đá Kênh Đào & Thuyền Paris',
        desc: 'Cây cầu đá vòm cổ điển bắc qua kênh đào xanh ngọc với đoàn thuyền chở hàng.',
        actionLabel: '⛵ Tăng Tốc & Đổi Hướng Thuyền',
        actionType: 'boat-boost',
        camPos: [bx + 10, 11, 36],
        camTarget: [bx, 1.0, 54],
      };
      this.interactiveObjects.push(bridge);
      this.group.add(bridge);
    }
  }

  _buildParisTramway() {
    // Xe điện mặt đất kiểu cổ (Paris Tramway) chạy dọc trục đại lộ phía Bắc (z = -78) + nhà chờ kính
    const shelter = new THREE.Group();
    shelter.position.set(-12, -0.75, -72.2);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45 });
    const sRoof = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.25, 2.6), frameMat);
    sRoof.position.y = 2.8;
    shelter.add(sRoof);
    const sBack = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.6, 0.15), glassMat);
    sBack.position.set(0, 1.4, -1.1);
    shelter.add(sBack);
    this.group.add(shelter);

    const tram = new THREE.Group();
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, flatShading: true });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, flatShading: true });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0xfde68a, emissiveIntensity: 0.15 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.45, 2.1), greenMat);
    body.position.y = 1.0;
    body.castShadow = true;
    tram.add(body);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(9.4, 1.15, 2.0), creamMat);
    upper.position.y = 2.25;
    tram.add(upper);
    const win = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.72, 2.06), winMat);
    win.position.y = 2.25;
    tram.add(win);
    tram.position.set(-60, -0.72, -78);
    tram.userData.interactiveLandmark = {
      id: 'tram',
      title: '🚋 Xe Điện Cổ Paris Tramway',
      desc: 'Tuyến xe điện di sản chạy dọc đại lộ phía Bắc thành phố.',
      actionLabel: '🚋 Đảo Chiều & Tăng Tốc Tram',
      actionType: 'tram-boost',
      camPos: [-12, 12, -56],
      camTarget: [-12, 1.5, -78],
    };
    this.interactiveObjects.push(tram);
    this.group.add(tram);
    this.tram = { mesh: tram, speed: 7.5, dir: 1 };
  }

  _buildCanalPedestrians() {
    // Thay thế hoàn toàn khối trụ đơn sắc bằng nhân vật Pixel Art đồng bộ dạo bộ trên vỉa hè an toàn
    const count = 16;
    const outfits = [0x2563eb, 0xdc2626, 0x059669, 0xd97706, 0x7c3aed, 0x0891b2];
    const hairs = ['sidepart', 'bob', 'bun', 'shortfade', 'wavy', 'cap'];
    const props = ['coffee', 'tablet', 'clipboard', null];
    for (let i = 0; i < count; i++) {
      const rig = createPixelCharacterSprite({
        isAgent: false,
        isSitting: false,
        skin: i % 2 === 0 ? 0xf6d5b8 : 0xeac09e,
        hairStyle: hairs[i % hairs.length],
        hairColor: i % 3 === 0 ? 0x1e293b : 0x451a03,
        outfit: outfits[i % outfits.length],
        pants: 0x1e293b,
        tie: 0xf8fafc,
        propTag: props[i % props.length],
      });
      const x = -68 + i * 8.5;
      const z = i % 2 === 0 ? 44.4 : 22.8;
      rig.spriteRoot.position.set(x, -0.75, z);
      this.group.add(rig.spriteRoot);
      this.pedestrianData.push({
        rig,
        x,
        z,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 1.45 + (i % 4) * 0.25,
        phase: i * 0.45,
      });
    }
    this.pedestrianMesh = null;
  }

  _buildOutdoorMediaStageAndBillboards() {
    // 1. Sân khấu Sự kiện Truyền thông Ngoài trời NOVA MEDIA (x = 22, z = 17 — thoáng hoàn toàn khỏi cây, đèn & billboard)
    const stage = new THREE.Group();
    stage.position.set(22, -0.75, 17);
    const plat = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 4.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    plat.position.y = 0.28;
    plat.castShadow = true;
    stage.add(plat);
    const ledMat = new THREE.MeshStandardMaterial({
      map: createMediaBillboardTexture('NOVA TECH MEDIA', 'Sân Khấu Sự Kiện Truyền Thông', 'Livestream · Pitching · Showreel 4K'),
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.35,
    });
    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.2, 0.28), ledMat);
    backdrop.position.set(0, 2.15, -1.8);
    stage.add(backdrop);
    this.billboardMeshes.push(ledMat);
    stage.userData.interactiveLandmark = {
      id: 'media-stage',
      title: '🎤 Sân Khấu Sự Kiện NOVA MEDIA',
      desc: 'Không gian tổ chức sự kiện ra mắt sản phẩm, livestream & pitching ngoài trời.',
      actionLabel: '✨ Bật Hiệu Ứng Đèn Sân Khấu',
      actionType: 'stage-party',
      camPos: [32, 10, 31],
      camTarget: [22, 2, 17],
    };
    this.interactiveObjects.push(stage);
    // Ekip quay phim ngoài trời trước Sân Khấu Sự Kiện (Cameraman + Máy quay chân đế + Đèn)
    const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 1.35, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    tripod.position.set(-1.5, 0.68, 2.8);
    stage.add(tripod);
    const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    camBox.position.set(-1.5, 1.45, 2.8);
    stage.add(camBox);
    const crewRig = createPixelCharacterSprite({
      isAgent: false,
      isSitting: false,
      skin: 0xf6d5b8,
      hairStyle: 'cap',
      hairColor: 0x1e293b,
      outfit: 0x2563eb,
      pants: 0x0f172a,
      tie: 0xf8fafc,
      propTag: 'tablet',
    });
    crewRig.spriteRoot.position.set(-2.3, 0, 2.9);
    stage.add(crewRig.spriteRoot);
    const spotPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    spotPole.position.set(2.4, 1.3, 2.4);
    stage.add(spotPole);
    const spotHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.7 }));
    spotHead.position.set(2.4, 2.65, 2.4);
    stage.add(spotHead);
    this.group.add(stage);

    // 2. Hai Bảng Quảng cáo Phố Paris đồng bộ trực tiếp với Xưởng Video AI (tách hẳn khỏi ki-ốt, cây & sân khấu)
    for (const [bx, bz, ry] of [[-36, 35.0, 0.16], [34.5, 22.0, -0.25]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      post.position.set(bx, 0.85, bz);
      this.group.add(post);
      const bMat = new THREE.MeshStandardMaterial({
        map: createMediaBillboardTexture(),
        emissive: 0x0f172a,
        emissiveIntensity: 0.25,
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.2), bMat);
      board.position.set(bx, 3.2, bz);
      board.rotation.y = ry;
      board.castShadow = true;
      board.userData.interactiveLandmark = {
        id: 'billboard',
        title: '📺 Billboard Truyền Thông Ngoài Trời',
        desc: 'Hiển thị trực tiếp chiến dịch & thông điệp vừa xuất bản từ Xưởng Video AI.',
        actionLabel: '🎬 Mở Xưởng Video AI',
        actionType: 'open-video-studio',
        camPos: [bx + 6, 9, bz + 12],
        camTarget: [bx, 2.8, bz],
      };
      this.interactiveObjects.push(board);
      this.group.add(board);
      this.billboardMeshes.push(bMat);
    }

    // 3. Đèn hắt mặt tiền (Facade Uplights) chiếu trụ sở chính NOVA TECH khi về đêm
    for (const ux of [-16, -8, 0, 8, 16]) {
      const upMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.15,
      });
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.45), upMat);
      fixture.position.set(ux, -0.64, 15.8);
      this.group.add(fixture);
      this.hqUplights.push(upMat);
    }
  }

  updateMediaBillboard(brand, title, tagline) {
    const tex = createMediaBillboardTexture(brand, title, tagline);
    for (const mat of this.billboardMeshes) {
      mat.map = tex;
      mat.needsUpdate = true;
    }
  }

  setAtmosphereMode(mode = 'day') {
    const isNight = mode === 'night';
    const isSunset = mode === 'sunset';
    if (this.nightBulbMat) {
      this.nightBulbMat.emissiveIntensity = isNight ? 1.8 : isSunset ? 1.1 : 0.25;
    }
    for (const up of this.hqUplights) {
      up.emissiveIntensity = isNight ? 1.6 : isSunset ? 0.9 : 0.15;
    }
    for (const mat of this.billboardMeshes) {
      mat.emissiveIntensity = isNight ? 0.75 : isSunset ? 0.45 : 0.25;
    }
  }

  getInteractiveAtPointer(ndcX, ndcY, camera) {
    if (!camera || !this.interactiveObjects.length) return null;
    this._raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const hits = this._raycaster.intersectObjects(this.interactiveObjects, true);
    if (!hits.length) return null;
    let obj = hits[0].object;
    while (obj) {
      if (obj.userData?.interactiveLandmark) return obj.userData.interactiveLandmark;
      obj = obj.parent;
    }
    return null;
  }

  triggerLandmarkAction(actionType) {
    const now = performance.now();
    if (actionType === 'fountain-boost') {
      this.fountainBoostUntil = now + 5000;
    } else if (actionType === 'boat-boost') {
      this.boatBoostUntil = now + 5000;
      for (const b of this.boats) {
        b.dir *= -1;
        b.mesh.rotation.y = b.dir < 0 ? Math.PI : 0;
      }
    } else if (actionType === 'tram-boost' && this.tram) {
      this.tram.dir *= -1;
      this.tram.speed = this.tram.speed > 10 ? 7.5 : 14;
    } else if (actionType === 'stage-party') {
      this.stagePartyUntil = now + 5500;
    }
  }

  _update(t, dt) {
    const nowMs = performance.now();
    if (this.fountainJets.length) {
      const boosted = nowMs < this.fountainBoostUntil;
      for (const fj of this.fountainJets) {
        const wave = Math.abs(Math.sin(t * (boosted ? 9 : 4) + fj.phase));
        fj.mesh.position.y = (boosted ? 1.8 : 1.05) + wave * (boosted ? 2.2 : 0.75);
        fj.mesh.scale.y = boosted ? 2.2 : 1.0;
      }
    }
    if (nowMs < this.stagePartyUntil && this.billboardMeshes[0]) {
      this.billboardMeshes[0].emissiveIntensity = 0.5 + Math.abs(Math.sin(t * 10)) * 0.85;
    }
    if (this.canalWaterMat && this.canalWaterMat.map) {
      this.canalWaterMat.map.offset.x = (t * 0.035) % 1;
      this.canalWaterMat.map.offset.y = (t * 0.015) % 1;
    }
    if (this.tram) {
      this.tram.mesh.position.x += this.tram.dir * this.tram.speed * dt;
      if (this.tram.dir > 0 && this.tram.mesh.position.x > 110) this.tram.mesh.position.x = -110;
      if (this.tram.dir < 0 && this.tram.mesh.position.x < -110) this.tram.mesh.position.x = 110;
    }
    for (let i = 0; i < this.pedestrianData.length; i++) {
      const pd = this.pedestrianData[i];
      pd.x += pd.dir * pd.speed * dt;
      if (pd.dir > 0 && pd.x > 72) pd.x = -72;
      if (pd.dir < 0 && pd.x < -72) pd.x = 72;
      pd.rig.spriteRoot.position.set(pd.x, -0.75, pd.z);
      pd.rig.updateFrame('walk', t + pd.phase, pd.dir > 0);
    }
    const boatMult = nowMs < this.boatBoostUntil ? 2.4 : 1.0;
    for (const b of this.boats) {
      b.mesh.position.x += b.dir * b.speed * boatMult * dt;
      if (b.dir > 0 && b.mesh.position.x > 85) b.mesh.position.x = -85;
      if (b.dir < 0 && b.mesh.position.x < -85) b.mesh.position.x = 85;
      b.wakes.forEach((w, i) => {
        w.scale.setScalar(0.8 + Math.sin(t * 6 + i) * 0.25);
      });
    }
    for (const v of this.vehicles) {
      const blockedAhead = this.vehicles.some((other) => {
        if (other === v || Math.abs(other.z - v.z) > 0.6 || other.dir !== v.dir) return false;
        const delta = (other.mesh.position.x - v.mesh.position.x) * v.dir;
        return delta > 0 && delta < 10.0;
      });
      if (!blockedAhead) {
        v.mesh.position.x += v.dir * v.speed * dt;
        if (v.dir > 0 && v.mesh.position.x > 88) v.mesh.position.x = -88;
        if (v.dir < 0 && v.mesh.position.x < -88) v.mesh.position.x = 88;
      }
      v.puffs.forEach((p, i) => {
        p.scale.setScalar(0.7 + ((t * 3 + i * 0.4) % 1) * 0.7);
      });
    }
    if (this.heroVanDish) {
      this.heroVanDish.rotation.y = t * 1.8;
    }
    if (this.heroVanBeacons.length) {
      const flash = Math.sin(t * 9) > 0;
      this.heroVanBeacons.forEach((b, idx) => { b.visible = idx === 0 ? flash : !flash; });
    }
    for (const d of this.drones) {
      const ang = t * 0.32 + d.phase;
      d.group.position.set(Math.cos(ang) * 36, 26.5 + Math.sin(t * 1.8 + d.phase) * 0.6, Math.sin(ang) * 28);
      d.group.rotation.y = -ang;
      d.rotors.forEach((r) => { r.rotation.y = t * 35; });
    }
    if (this.biplane) {
      const r = 56;
      const ang = t * 0.22;
      this.biplane.group.position.set(Math.cos(ang) * r, 34 + Math.sin(t * 1.2) * 1.2, Math.sin(ang) * r);
      this.biplane.group.rotation.y = -ang + Math.PI / 2;
      this.biplane.prop.rotation.x = t * 26;
    }
    for (const g of this.gulls) {
      g.mesh.position.x = Math.cos(t * 0.35 + g.phase) * 28;
      g.mesh.position.z = 54 + Math.sin(t * 0.35 + g.phase) * 6;
      g.mesh.position.y = 26 + Math.sin(t * 2.5 + g.phase) * 0.8;
    }
  }
}
