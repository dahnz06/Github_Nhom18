import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { NOVA_THEME } from '../config/novaTheme.js';
import {
  ELEVATOR_CONFIG,
  FLOOR_HEIGHT,
  TOWER_DEPTH,
  TOWER_FLOORS,
  TOWER_WIDTH,
  getFloorByNumber,
} from '../config/floors.js';
import {
  makePixelFloorSignTexture,
  makePixelHelipadTexture,
  makePixelNovaLogoTexture,
  makePixelTileTexture,
} from './PixelTextureGenerator.js';
import {
  getStoneFacadeTexture,
  getVerdigrisCopperTexture,
  getRoofBumpTexture,
  getZincRoofTexture,
  getArtDecoLimestoneTexture,
  getArtNouveauCeramicTexture,
  getVerriereGridTexture,
  makeLaSamaritaineSignTexture,
} from './DioramaTextureFactory.js';

/**
 * Quản lý không gian 3D Tòa nhà Công nghệ 4 Tầng NOVA TECH TOWER theo phong cách Pixel Art:
 * - Kết cấu 4 tầng chồng lớp rõ ràng, cột trụ, lan can kính pixel và biển số tầng TẦNG 1..4.
 * - Trục Thang Máy Kính Pixel Art có cabin di chuyển thực tế + Cầu Thang Bộ xuyên suốt 4 tầng.
 * - Hỗ trợ chế độ Cutaway / Tách tầng (0 = Cả tòa nhà, 1..4 = xem rõ từng tầng không bị trần che).
 */
export class OfficeScene {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdbeafe);
    this.scene.fog = new THREE.Fog(0xf5ebd6, 160, 480);
    this.atmosphereMode = 'day';
    this.activeFloor = 0; // 0 = Cả tòa nhà, 1..4 = Tầng cụ thể

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(
      NOVA_THEME.camera.fov,
      width / height,
      0.5,
      720
    );
    this.camera.position.set(...NOVA_THEME.camera.isometricPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...NOVA_THEME.camera.isometricTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 280;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.minPolarAngle = 0.12;

    this._cameraAnim = null;
    this._tickCallbacks = [];
    this._lastTime = performance.now() * 0.001;
    this._floorChangeListeners = [];

    this.layers = {
      environment: new THREE.Group(),
      baseStructure: new THREE.Group(),
      zones: new THREE.Group(),
      furniture: new THREE.Group(),
      staff: new THREE.Group(),
      agents: new THREE.Group(),
    };
    Object.values(this.layers).forEach((group) => this.scene.add(group));

    // Nhóm phân tách theo từng tầng (1..4) để ẩn/hiện tức thì khi chuyển chế độ xem tầng
    this.floorGroups = {};
    this.floorSubLayers = {};
    for (const fl of TOWER_FLOORS) {
      const fGroup = new THREE.Group();
      this.layers.baseStructure.add(fGroup);
      this.floorGroups[fl.floor] = fGroup;

      const sub = {
        structure: new THREE.Group(),
        zones: new THREE.Group(),
        furniture: new THREE.Group(),
        staff: new THREE.Group(),
      };
      Object.values(sub).forEach((g) => fGroup.add(g));
      this.floorSubLayers[fl.floor] = sub;
    }

    this.roofGroup = new THREE.Group();
    this.layers.baseStructure.add(this.roofGroup);
    this.curtainWallGroup = new THREE.Group();
    this.layers.baseStructure.add(this.curtainWallGroup);
    this.elevatorCoreGroup = new THREE.Group();
    this.layers.baseStructure.add(this.elevatorCoreGroup);
    this.elevatorCar = null;

    this._setupLighting();
    this._buildFourStoryTower();
    this._buildElevatorAndStairsCore();

    window.addEventListener('resize', () => this._onResize());
    this._animate();
  }

  getFloorLayer(floorNum, subName = 'furniture') {
    const f = this.floorSubLayers[floorNum] || this.floorSubLayers[1];
    return f[subName] || f.furniture;
  }

  onFloorChange(cb) {
    this._floorChangeListeners.push(cb);
  }

  setActiveFloor(floorNum = 0, focusCam = true) {
    const clamped = Math.max(0, Math.min(4, Number(floorNum) || 0));
    this.activeFloor = clamped;

    for (const fl of TOWER_FLOORS) {
      const visible = clamped === 0 || fl.floor <= clamped;
      this.floorGroups[fl.floor].visible = visible;
    }
    this.roofGroup.visible = clamped === 0;
    this.curtainWallGroup.visible = clamped === 0;

    if (focusCam) {
      if (clamped === 0) {
        this.setCameraPreset('isometric');
      } else {
        const fl = getFloorByNumber(clamped);
        this.focusCamera(fl.cameraPos, fl.cameraTarget, 650);
      }
    }

    this._floorChangeListeners.forEach((cb) => cb(clamped));
  }

  setElevatorY(y) {
    if (this.elevatorCar) {
      this.elevatorCar.position.y = y;
    }
  }

  _setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x475569, 0.96);
    this.hemiLight.position.set(0, 42, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.28);
    this.sunLight.position.set(30, 52, 28);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 230;
    const d = 82;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.42);
    this.rimLight.position.set(-32, 28, -26);
    this.scene.add(this.rimLight);

    // Ánh sáng điểm ấm áp bên trong trụ sở NOVA giúp tòa nhà luôn là tâm điểm rực rỡ nhất
    this.interiorLightLow = new THREE.PointLight(0xffeed4, 1.35, 48, 1.3);
    this.interiorLightLow.position.set(0, 3.6, 2);
    this.scene.add(this.interiorLightLow);

    this.interiorLightHigh = new THREE.PointLight(0xfff4d6, 1.15, 48, 1.3);
    this.interiorLightHigh.position.set(0, 13.2, 0);
    this.scene.add(this.interiorLightHigh);
  }

  setAtmosphereMode(mode = 'day') {
    this.atmosphereMode = mode === 'night' ? 'night' : mode === 'sunset' ? 'sunset' : 'day';
    const presets = {
      night: {
        bg: 0x060b18, fog: 0x0f172a, hemiSky: 0x38bdf8, hemiGround: 0x0f172a, hemiInt: 0.55,
        sun: 0x93c5fd, sunInt: 0.65, sunPos: [-28, 42, 22], rim: 0x22d3ee, rimInt: 0.72,
        intLow: 2.15, intHigh: 1.85, exp: 0.94,
      },
      sunset: {
        bg: 0x4c1d95, fog: 0xfdba74, hemiSky: 0xfde68a, hemiGround: 0x312e81, hemiInt: 0.86,
        sun: 0xffb36b, sunInt: 1.45, sunPos: [-36, 26, 24], rim: 0xfb7185, rimInt: 0.52,
        intLow: 1.45, intHigh: 1.25, exp: 1.02,
      },
      day: {
        bg: 0xdbeafe, fog: 0xf5ebd6, hemiSky: 0xcce4ff, hemiGround: 0x5c4938, hemiInt: 0.65,
        sun: 0xfff1d6, sunInt: 2.4, sunPos: [52, 48, 44], rim: 0x38bdf8, rimInt: 0.42,
        intLow: 1.35, intHigh: 1.15, exp: 1.08,
      },
    };
    const p = presets[this.atmosphereMode];
    this._targetAtmo = {
      bg: new THREE.Color(p.bg),
      fog: new THREE.Color(p.fog),
      hemiSky: new THREE.Color(p.hemiSky),
      hemiGround: new THREE.Color(p.hemiGround),
      hemiInt: p.hemiInt,
      sun: new THREE.Color(p.sun),
      sunInt: p.sunInt,
      sunPos: new THREE.Vector3(...p.sunPos),
      rim: new THREE.Color(p.rim),
      rimInt: p.rimInt,
      intLow: p.intLow,
      intHigh: p.intHigh,
      exp: p.exp,
    };
  }

  setWrapPartyMode(active = false) {
    this._wrapPartyActive = Boolean(active);
    if (this._rooftopFairyLights) {
      this._rooftopFairyLights.forEach((bulb) => {
        bulb.material.emissiveIntensity = active ? 1.8 : 0.25;
      });
    }
    if (this._rooftopBalloons) {
      this._rooftopBalloons.forEach((b) => {
        b.mesh.visible = active;
      });
    }
  }

  setInternalSceneEffect(effectName = null) {
    this._internalEffect = effectName || null;
    if (this._onAirMat) {
      this._onAirMat.emissiveIntensity = effectName === 'on-air' ? 2.2 : 0.25;
    }
    if (this._vfxBarMat) {
      this._vfxBarMat.color.setHex(effectName === 'vfx-overload' ? 0xef4444 : 0x06b6d4);
      this._vfxBarMat.emissive.setHex(effectName === 'vfx-overload' ? 0xef4444 : 0x06b6d4);
    }
    if (this._serverAlertMeshes) {
      this._serverAlertMeshes.forEach((m) => {
        m.visible = effectName === 'server-alert';
      });
    }
  }

  _buildFourStoryTower() {
    const { colors } = NOVA_THEME;
    const width = TOWER_WIDTH;
    const depth = TOWER_DEPTH;
    const wallH = 3.25;
    const railH = 0.85;
    const wallThick = 0.28;

    const plinthMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(colors.plinthBase, 'corridor', 14, 8),
      roughness: 0.72,
    });
    const slabMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(colors.floorBase, 'floor', 21, 12),
      roughness: 0.74,
      metalness: 0.04,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: getStoneFacadeTexture('#efe6d5'),
      roughness: 0.78,
    });
    const beamMat = new THREE.MeshStandardMaterial({
      map: getStoneFacadeTexture('#e2d5be'),
      roughness: 0.65,
    });
    const colMat = new THREE.MeshStandardMaterial({
      map: getStoneFacadeTexture('#e2d5be'),
      roughness: 0.65,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xc8a45c,
      roughness: 0.35,
      metalness: 0.45,
    });
    const ironRailMat = new THREE.MeshStandardMaterial({
      color: 0x1b4332,
      roughness: 0.45,
      metalness: 0.45,
    });
    const glassMat = new THREE.MeshBasicMaterial({
      map: makePixelTileTexture(0x7dd3fc, 'glass', 4, 1),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const ledMat = new THREE.MeshStandardMaterial({
      color: colors.cyan,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    });
    const blueLedMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x2563eb,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    });
    const warmCeilingLedMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const curtainGlassMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mullionSlimMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.45,
    });
    const mullionDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.35,
    });

    // Đế khối kiến trúc giật cấp 2 bậc (Stepped Corporate Podium) cắm vững vào nền khuôn viên
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 2.2, 0.85, depth + 2.2), plinthMat);
    plinth.position.y = -0.47;
    plinth.receiveShadow = true;
    this.floorSubLayers[1].structure.add(plinth);
    const podiumGlow = new THREE.Mesh(new THREE.BoxGeometry(width + 2.32, 0.1, depth + 2.32), blueLedMat);
    podiumGlow.position.y = -0.14;
    this.floorSubLayers[1].structure.add(podiumGlow);

    // MÁI HIÊN KÍNH KHUNG SẮT TẦNG TRỆT (La Samaritaine Marquise) + Đèn treo cổ điển + Bồn cây quảng trường
    const canopyG = new THREE.Group();
    const canopyIronMat = new THREE.MeshStandardMaterial({ color: 0x4b626b, roughness: 0.42, metalness: 0.52 });
    const brassTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.7 });
    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const canopyGlass = new THREE.Mesh(
      new THREE.BoxGeometry(width - 1.0, 0.08, 3.2),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.44, roughness: 0.14, side: THREE.DoubleSide })
    );
    canopyGlass.position.set(0, 3.55, depth / 2 + 1.65);
    canopyGlass.rotation.x = 0.08;
    canopyG.add(canopyGlass);
    const canopyFrontRim = new THREE.Mesh(new THREE.BoxGeometry(width - 0.8, 0.18, 0.18), canopyIronMat);
    canopyFrontRim.position.set(0, 3.42, depth / 2 + 3.25);
    canopyG.add(canopyFrontRim);
    const canopyValance = new THREE.Mesh(new THREE.BoxGeometry(width - 0.8, 0.06, 0.08), brassTrimMat);
    canopyValance.position.set(0, 3.31, depth / 2 + 3.28);
    canopyG.add(canopyValance);
    for (let bx = -20; bx <= 20; bx += 5) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 3.25), canopyIronMat);
      bracket.position.set(bx, 3.48, depth / 2 + 1.65);
      bracket.rotation.x = 0.08;
      canopyG.add(bracket);
      // Thanh giằng chéo & đèn treo cổ điển dưới mái hiên
      const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 6), canopyIronMat);
      tieRod.rotation.x = Math.PI / 2 - 0.25;
      tieRod.position.set(bx, 4.0, depth / 2 + 1.6);
      canopyG.add(tieRod);
      if (bx % 10 === 0) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), canopyIronMat);
        cord.position.set(bx, 3.22, depth / 2 + 2.1);
        canopyG.add(cord);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), lanternGlowMat);
        globe.position.set(bx, 2.98, depth / 2 + 2.1);
        canopyG.add(globe);
      }
    }

    // Thảm đón khách đỏ đô viền vàng đồng dẫn lối vào sảnh lễ tân (X = -10.8)
    const welcomeCarpet = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.04, 4.6),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 })
    );
    welcomeCarpet.position.set(-10.8, 0.02, depth / 2 + 2.2);
    canopyG.add(welcomeCarpet);
    const carpetBorder = new THREE.Mesh(
      new THREE.BoxGeometry(4.04, 0.03, 4.84),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.45, metalness: 0.5 })
    );
    carpetBorder.position.set(-10.8, 0.015, depth / 2 + 2.2);
    canopyG.add(carpetBorder);

    const planterStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.78 });
    const planterWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });
    const planterLeafMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8, flatShading: true });
    for (const px of [-18.5, -1.5, 13.5]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.62, 1.8), planterStoneMat);
      box.position.set(px, 0.31, depth / 2 + 4.4);
      box.castShadow = true;
      canopyG.add(box);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.12, 0.45), planterWoodMat);
      bench.position.set(px, 0.56, depth / 2 + 5.38);
      canopyG.add(bench);
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), planterLeafMat);
      bush.position.set(px - 0.9, 1.15, depth / 2 + 4.4);
      bush.castShadow = true;
      canopyG.add(bush);
      const bush2 = bush.clone();
      bush2.position.set(px + 0.9, 1.1, depth / 2 + 4.4);
      bush2.scale.setScalar(0.85);
      canopyG.add(bush2);
    }
    this.floorSubLayers[1].structure.add(canopyG);

    for (const fl of TOWER_FLOORS) {
      const g = this.floorSubLayers[fl.floor].structure;
      const fy = fl.y;

      // Sàn tầng Pixel Art dày 0.22m (mặt trên đúng tại y = fy)
      const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, depth), slabMat);
      slab.position.set(0, fy - 0.11, 0);
      slab.receiveShadow = true;
      slab.castShadow = true;
      g.add(slab);

      // Hệ đèn trần LED dạng thanh Pixel ấm áp dưới sàn tầng trên (tạo chiều sâu ánh sáng nội thất)
      if (fl.floor > 1) {
        for (const lx of [-13, -3, 7]) {
          const lightBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.06, 0.28), warmCeilingLedMat);
          lightBar.position.set(lx, fy - 0.25, -4.5);
          g.add(lightBar);
          const lightBar2 = lightBar.clone();
          lightBar2.position.set(lx, fy - 0.25, 4.5);
          g.add(lightBar2);
        }
      }

      // Mặt dựng kính trong suốt + 2 cánh La Samaritaine (Art Deco trái & Art Nouveau phải)
      const decoStoneMat = new THREE.MeshStandardMaterial({ map: getArtDecoLimestoneTexture(), color: 0xe5d9c3, roughness: 0.85 });
      const decoTintedGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        transparent: true,
        opacity: 0.28,
        roughness: 0.15,
        side: THREE.DoubleSide,
      });
      const bronzeMullionMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.45, metalness: 0.55 });
      const artIronMat = new THREE.MeshStandardMaterial({ color: 0x3e5259, roughness: 0.45, metalness: 0.45 });
      const ceramicMat = new THREE.MeshStandardMaterial({ map: getArtNouveauCeramicTexture(), roughness: 0.45 });

      // Cánh Trái (X: -23..-2.5): Tường đá vôi ashlar khép kín góc & đố kính lùi sâu 0.30 tạo bóng đổ
      const leftSouthGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(19.8, FLOOR_HEIGHT - 0.65),
        decoTintedGlassMat
      );
      leftSouthGlass.position.set(-12.7, fy + 0.35 + (FLOOR_HEIGHT - 0.65) / 2, depth / 2 - 0.3);
      this.curtainWallGroup.add(leftSouthGlass);

      const leftCornerWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, FLOOR_HEIGHT, 1.2), decoStoneMat);
      leftCornerWall.position.set(-22.5, fy + FLOOR_HEIGHT / 2, depth / 2 - 0.35);
      leftCornerWall.castShadow = true;
      this.curtainWallGroup.add(leftCornerWall);

      for (const px of [-19.4, -16.8, -8.8, -6.2, -2.7]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, FLOOR_HEIGHT, 0.65), decoStoneMat);
        pier.position.set(px, fy + FLOOR_HEIGHT / 2, depth / 2 + 0.14);
        pier.castShadow = true;
        this.curtainWallGroup.add(pier);
      }
      const decoSpandrel = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.34, 0.42), decoStoneMat);
      decoSpandrel.position.set(-12.7, fy + 0.17, depth / 2 + 0.12);
      this.curtainWallGroup.add(decoSpandrel);

      // Đố kính mảnh màu đồng sẫm trong các ô cửa Cánh Trái
      for (const mx of [-21.0, -18.1, -14.8, -12.8, -10.8, -7.5, -4.4]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, FLOOR_HEIGHT - 0.36, 0.12), bronzeMullionMat);
        mullion.position.set(mx, fy + FLOOR_HEIGHT / 2 + 0.12, depth / 2 + 0.02);
        this.curtainWallGroup.add(mullion);
      }

      // Cánh Phải (X: -2.5..+23): Cột gang đúc có đầu cột + Bow-window + Dải men gốm Art Nouveau
      const rightSouthGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(25.2, FLOOR_HEIGHT - 0.75),
        curtainGlassMat
      );
      rightSouthGlass.position.set(10.2, fy + 0.55 + (FLOOR_HEIGHT - 0.75) / 2, depth / 2 - 0.02);
      this.curtainWallGroup.add(rightSouthGlass);

      const eastCurtain = new THREE.Mesh(
        new THREE.PlaneGeometry(depth - 0.6, FLOOR_HEIGHT - 0.95),
        curtainGlassMat
      );
      eastCurtain.rotation.y = Math.PI / 2;
      eastCurtain.position.set(width / 2 - 0.04, fy + 0.85 + (FLOOR_HEIGHT - 0.95) / 2, 0);
      this.curtainWallGroup.add(eastCurtain);

      for (const px of [-2.2, 3.8, 10.0, 16.5, 22.6]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, FLOOR_HEIGHT, 0.38), artIronMat);
        col.position.set(px, fy + FLOOR_HEIGHT / 2, depth / 2 + 0.12);
        this.curtainWallGroup.add(col);
        // Đầu cột gang đúc (Capital)
        const capital = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.52), artIronMat);
        capital.position.set(px, fy + FLOOR_HEIGHT - 0.16, depth / 2 + 0.16);
        this.curtainWallGroup.add(capital);
        const vertCeramic = new THREE.Mesh(new THREE.BoxGeometry(0.24, FLOOR_HEIGHT - 0.45, 0.42), ceramicMat);
        vertCeramic.position.set(px, fy + FLOOR_HEIGHT / 2, depth / 2 + 0.15);
        this.curtainWallGroup.add(vertCeramic);
      }
      // Ô cửa kính lồi (Bow-window) chia khung thanh mảnh giữa các cột gang
      for (const bx of [0.8, 6.9, 13.25, 19.55]) {
        const bowTop = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.1, 0.28), artIronMat);
        bowTop.position.set(bx, fy + FLOOR_HEIGHT - 0.35, depth / 2 + 0.12);
        this.curtainWallGroup.add(bowTop);
        const bowBot = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.1, 0.28), artIronMat);
        bowBot.position.set(bx, fy + 0.48, depth / 2 + 0.12);
        this.curtainWallGroup.add(bowBot);
        for (const subX of [-1.75, 0, 1.75]) {
          const slimMuntin = new THREE.Mesh(new THREE.BoxGeometry(0.06, FLOOR_HEIGHT - 0.85, 0.1), artIronMat);
          slimMuntin.position.set(bx + subX, fy + FLOOR_HEIGHT / 2 + 0.06, depth / 2 + 0.18);
          this.curtainWallGroup.add(slimMuntin);
        }
      }
      const horizCeramic = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.42, 0.34), ceramicMat);
      horizCeramic.position.set(10.2, fy + 0.22, depth / 2 + 0.16);
      this.curtainWallGroup.add(horizCeramic);

      for (let mz = -7; mz <= 7; mz += 7.0) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, FLOOR_HEIGHT - 0.18, 0.32), artIronMat);
        fin.position.set(width / 2 + 0.08, fy + FLOOR_HEIGHT / 2, mz);
        this.curtainWallGroup.add(fin);
      }

      // Gờ giật cấp kiến trúc (Cantilevered stepped ledge) nhô nhẹ ở Tầng 2 & Tầng 4 tạo dáng tháp công nghệ
      const stepOverhang = fl.floor === 1 || fl.floor === 2 ? 0.55 : 0.28;
      const ledgeMat = fl.floor % 2 === 0 ? ledMat : blueLedMat;
      const frontLedge = new THREE.Mesh(new THREE.BoxGeometry(width + stepOverhang * 2, 0.16, stepOverhang), beamMat);
      frontLedge.position.set(0, fy - 0.1, depth / 2 + stepOverhang / 2);
      g.add(frontLedge);
      const frontLed = new THREE.Mesh(new THREE.BoxGeometry(width + stepOverhang * 2 + 0.1, 0.1, 0.09), ledgeMat);
      frontLed.position.set(0, fy - 0.09, depth / 2 + stepOverhang + 0.04);
      g.add(frontLed);

      const eastLedge = new THREE.Mesh(new THREE.BoxGeometry(stepOverhang, 0.16, depth + stepOverhang * 2), beamMat);
      eastLedge.position.set(width / 2 + stepOverhang / 2, fy - 0.1, 0);
      g.add(eastLedge);
      const eastLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, depth + stepOverhang * 2 + 0.1), ledgeMat);
      eastLed.position.set(width / 2 + stepOverhang + 0.04, fy - 0.09, 0);
      g.add(eastLed);

      // Tường Bắc (sau) & Tây (trái) có cửa sổ kính pixel
      const northWall = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, wallThick), wallMat);
      northWall.position.set(0, fy + wallH / 2, -depth / 2);
      northWall.castShadow = true;
      northWall.receiveShadow = true;
      g.add(northWall);

      const westWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, depth), wallMat);
      westWall.position.set(-width / 2, fy + wallH / 2, 0);
      westWall.castShadow = true;
      westWall.receiveShadow = true;
      g.add(westWall);

      // Cửa sổ kính pixel trên tường Bắc & Tây
      for (const wx of [-14, -5, 4, 13]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.5), glassMat);
        win.position.set(wx, fy + 1.85, -depth / 2 + 0.18);
        g.add(win);
      }
      for (const wz of [-6, 4]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.5), glassMat);
        win.rotation.y = Math.PI / 2;
        win.position.set(-width / 2 + 0.18, fy + 1.85, wz);
        g.add(win);
      }

      // Lan can kính mặt Nam & Đông (Cutaway để nhìn xuyên thấy toàn bộ 4 tầng)
      const southRail = new THREE.Mesh(new THREE.BoxGeometry(width - 0.8, railH, 0.08), glassMat);
      southRail.position.set(0, fy + railH / 2, depth / 2 - 0.08);
      g.add(southRail);
      const southTop = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.14), beamMat);
      southTop.position.set(0, fy + railH, depth / 2 - 0.08);
      g.add(southTop);

      const eastRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, railH, depth - 0.8), glassMat);
      eastRail.position.set(width / 2 - 0.08, fy + railH / 2, 0);
      g.add(eastRail);
      const eastTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, depth), beamMat);
      eastTop.position.set(width / 2 - 0.08, fy + railH, 0);
      g.add(eastTop);

      // 6 cột trụ chịu lực kết nối giữa các tầng
      const colCoords = [
        [-width / 2 + 0.3, -depth / 2 + 0.3],
        [0, -depth / 2 + 0.3],
        [width / 2 - 0.3, -depth / 2 + 0.3],
        [-width / 2 + 0.3, depth / 2 - 0.3],
        [0, depth / 2 - 0.3],
        [width / 2 - 0.3, depth / 2 - 0.3],
      ];
      for (const [cx, cz] of colCoords) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.56, FLOOR_HEIGHT, 0.56), colMat);
        col.position.set(cx, fy + FLOOR_HEIGHT / 2, cz);
        col.castShadow = true;
        g.add(col);
      }

      // Biển số tầng Pixel Art ("TẦNG 1" .. "TẦNG 4") gắn nổi bật ở mặt tiền Nam-Đông
      const signTex = makePixelFloorSignTexture(fl.label, fl.title, fl.accentHex);
      const signPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 1.18),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signPlate.position.set(width / 2 - 3.6, fy + 0.65, depth / 2 + 0.12);
      g.add(signPlate);
    }

    // HỆ MÁI & VƯỜN TREO SÂN THƯỢNG LA SAMARITAINE (ẩn tự động khi chọn Tầng 1-4)
    const roofY = FLOOR_HEIGHT * 4;
    const decoStoneMat = new THREE.MeshStandardMaterial({ map: getArtDecoLimestoneTexture(), color: 0xe5d9c3, roughness: 0.85 });
    const artIronMat = new THREE.MeshStandardMaterial({ color: 0x3e5259, roughness: 0.45, metalness: 0.45 });
    const bronzeMullionMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.45, metalness: 0.45 });
    const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x46535e, roughness: 0.65 });
    const zincMat = new THREE.MeshStandardMaterial({
      map: getZincRoofTexture(),
      color: 0x55636b,
      bumpMap: getRoofBumpTexture(),
      bumpScale: 0.08,
      roughness: 0.55,
    });

    // 1. Cánh Trái (Art Deco): Lấp kín sàn mái nối liền mặt tiền + Khối cổng vòm giật cấp 3 bậc + Tầng tum cửa sổ & mái Mansard
    const decoRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.24, depth), decoStoneMat);
    decoRoofSlab.position.set(-12.7, roofY + 0.12, 0);
    decoRoofSlab.receiveShadow = true;
    this.roofGroup.add(decoRoofSlab);

    const portalTier1 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.85, 0.9), decoStoneMat);
    portalTier1.position.set(-12.8, roofY - 0.2, depth / 2 + 0.18);
    this.curtainWallGroup.add(portalTier1);
    const portalTier2 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.75, 0.95), decoStoneMat);
    portalTier2.position.set(-12.8, roofY + 0.55, depth / 2 + 0.2);
    this.roofGroup.add(portalTier2);
    const portalTier3 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 1.0), decoStoneMat);
    portalTier3.position.set(-12.8, roofY + 1.2, depth / 2 + 0.22);
    this.roofGroup.add(portalTier3);

    for (const fx of [-14.2, -13.5, -12.8, -12.1, -11.4]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.14), bronzeMullionMat);
      fin.position.set(fx, roofY - 1.1, depth / 2 + 0.26);
      this.curtainWallGroup.add(fin);
    }
    const decoSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 0.98),
      new THREE.MeshStandardMaterial({ map: makeLaSamaritaineSignTexture('NOVA TECH', 'artdeco'), roughness: 0.65 })
    );
    decoSign.position.set(-12.8, roofY - 0.2, depth / 2 + 0.66);
    this.curtainWallGroup.add(decoSign);

    const decoCrown = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.7, 1.0), decoStoneMat);
    decoCrown.position.set(-12.7, roofY + 0.35, depth / 2 - 0.15);
    decoCrown.castShadow = true;
    this.roofGroup.add(decoCrown);

    // Tầng tum sau có cửa sổ khung đen chia ô trên 4 mặt + mái Mansard đá phiến + lan can đá con tiện bao quanh
    const tumBody = new THREE.Mesh(new THREE.BoxGeometry(14.8, 2.7, 11.4), decoStoneMat);
    tumBody.position.set(-12.8, roofY + 1.5, -2.5);
    tumBody.castShadow = true;
    this.roofGroup.add(tumBody);
    const darkWinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.35 });
    for (const tx of [-17.2, -12.8, -8.4]) {
      for (const tzSide of [3.22, -8.22]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 0.12), darkWinMat);
        w.position.set(tx, roofY + 1.55, tzSide);
        this.roofGroup.add(w);
      }
    }
    for (const tz of [-5.2, 0.2]) {
      for (const txSide of [-20.22, -5.38]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 2.2), darkWinMat);
        w.position.set(txSide, roofY + 1.55, tz);
        this.roofGroup.add(w);
      }
    }
    const tumRoof = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 8.2, 1.85, 4), slateRoofMat);
    tumRoof.scale.set(1.22, 1.0, 0.94);
    tumRoof.rotation.y = Math.PI / 4;
    tumRoof.position.set(-12.8, roofY + 3.75, -2.5);
    tumRoof.castShadow = true;
    this.roofGroup.add(tumRoof);
    for (const dx of [-16.2, -12.8, -9.4]) {
      const tumDormer = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.8), slateRoofMat);
      tumDormer.position.set(dx, roofY + 3.5, 2.1);
      this.roofGroup.add(tumDormer);
    }
    // Lan can đá con tiện bao quanh chân tum
    const tumRailF = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.14, 0.22), decoStoneMat);
    tumRailF.position.set(-12.8, roofY + 0.86, 4.4);
    this.roofGroup.add(tumRailF);
    for (let bx = -21.0; bx <= -4.6; bx += 1.05) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.68, 6), decoStoneMat);
      baluster.position.set(bx, roofY + 0.48, 4.4);
      this.roofGroup.add(baluster);
    }

    // 2. Cánh Phải (Art Nouveau): Bảng hiệu NOVA TECH tương phản cao + Mái Mansard kẽm liền mạch & 4 cửa sổ áp mái hoàn chỉnh
    const artSign = new THREE.Mesh(
      new THREE.PlaneGeometry(17.6, 1.15),
      new THREE.MeshStandardMaterial({ map: makeLaSamaritaineSignTexture('NOVA TECH', 'artnouveau'), roughness: 0.65 })
    );
    artSign.position.set(10.2, roofY + 0.52, depth / 2 + 0.24);
    this.curtainWallGroup.add(artSign);

    const artCornice = new THREE.Mesh(new THREE.BoxGeometry(25.8, 0.34, 0.68), artIronMat);
    artCornice.position.set(10.2, roofY + 1.18, depth / 2 + 0.08);
    this.roofGroup.add(artCornice);

    const zincFront = new THREE.Mesh(new THREE.BoxGeometry(25.6, 2.6, 3.8), zincMat);
    zincFront.position.set(10.2, roofY + 2.25, depth / 2 - 1.55);
    zincFront.rotation.x = -0.32;
    zincFront.castShadow = true;
    this.roofGroup.add(zincFront);

    for (const dx of [1.2, 7.2, 13.2, 19.2]) {
      const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.45, 1.1), artIronMat);
      dFrame.position.set(dx, roofY + 2.25, depth / 2 + 0.05);
      this.roofGroup.add(dFrame);
      const dGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.05), darkWinMat);
      dGlass.position.set(dx, roofY + 2.2, depth / 2 + 0.62);
      this.roofGroup.add(dGlass);
      const dCap = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.15, 8, 1, false, 0, Math.PI), zincMat);
      dCap.rotation.z = Math.PI / 2;
      dCap.rotation.y = Math.PI / 2;
      dCap.position.set(dx, roofY + 2.98, depth / 2 + 0.05);
      this.roofGroup.add(dCap);
    }

    // 3. Mái Vòm Kính Chóp Cụt 4 Mặt Vát (Verrière) khép kín với lưới thép chéo + sàn đá sáng & đèn hắt vàng
    const terraceStoneMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.78 });
    const terraceOakMat = new THREE.MeshStandardMaterial({ color: 0x9c744f, roughness: 0.72 });
    const terraceBase = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.24, depth), terraceStoneMat);
    terraceBase.position.set(10.2, roofY + 0.12, 0);
    terraceBase.receiveShadow = true;
    this.roofGroup.add(terraceBase);
    for (const oz of [-6.5, 4.5]) {
      const oakStrip = new THREE.Mesh(new THREE.BoxGeometry(21.5, 0.04, 3.2), terraceOakMat);
      oakStrip.position.set(10.2, roofY + 0.25, oz);
      oakStrip.receiveShadow = true;
      this.roofGroup.add(oakStrip);
    }

    const verriereCurb = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.42, 8.8), artIronMat);
    verriereCurb.position.set(10.2, roofY + 0.42, -2.5);
    this.roofGroup.add(verriereCurb);

    const atriumFloor = new THREE.Mesh(
      new THREE.BoxGeometry(14.8, 0.08, 8.0),
      new THREE.MeshStandardMaterial({ color: 0xf5ebd6, emissive: 0xfde68a, emissiveIntensity: 0.35 })
    );
    atriumFloor.position.set(10.2, roofY + 0.65, -2.5);
    this.roofGroup.add(atriumFloor);

    const verriereMat = new THREE.MeshPhysicalMaterial({
      map: getVerriereGridTexture(),
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    const verriereHip = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.2, 3.1, 4), verriereMat);
    verriereHip.scale.set(1.75, 1.0, 1.0);
    verriereHip.rotation.y = Math.PI / 4;
    verriereHip.position.set(10.2, roofY + 2.15, -2.5);
    this.roofGroup.add(verriereHip);

    // 4. Vườn Treo Paris (Hàng rào cây cắt tỉa dày dặn cả hai cánh, 7 ô kem, chậu cây, bàn ghế & đèn nấm vàng ấm)
    const hedgeColors = [0x3c7d36, 0x4f9442, 0x63ab4a];
    const hedgeMats = hedgeColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
    const hedgeSegments = [
      [-12.8, 8.2, 19.0, 1.0],
      [10.2, 8.2, 23.2, 1.0],
      [10.2, -10.5, 23.2, 1.0],
      [21.6, -1.2, 1.0, 18.0],
      [-21.8, -1.2, 1.0, 18.0],
    ];
    hedgeSegments.forEach(([hx, hz, hw, hd], idx) => {
      const hMesh = new THREE.Mesh(new THREE.BoxGeometry(hw, 0.92, hd), hedgeMats[idx % 3]);
      hMesh.position.set(hx, roofY + 0.68, hz);
      hMesh.castShadow = true;
      this.roofGroup.add(hMesh);
    });
    for (let cx = -18; cx <= 20; cx += 4.2) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), hedgeMats[Math.abs(Math.round(cx)) % 3]);
      bush.position.set(cx, roofY + 1.05, 8.2);
      this.roofGroup.add(bush);
    }

    const creamUmbMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.65, flatShading: true });
    const umbPositions = [[-18.0, 6.2], [-7.5, 6.2], [1.5, 5.2], [6.5, 5.2], [11.5, 5.2], [16.5, 5.2], [19.5, -2.5]];
    for (const [ux, uz] of umbPositions) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 8), artIronMat);
      base.position.set(ux, roofY + 0.3, uz);
      this.roofGroup.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), artIronMat);
      pole.position.set(ux, roofY + 1.3, uz);
      this.roofGroup.add(pole);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.32, 0.56, 8), creamUmbMat);
      canopy.position.set(ux, roofY + 2.35, uz);
      canopy.castShadow = true;
      this.roofGroup.add(canopy);
    }

    const mushroomGlow = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.2 });
    for (const [lx, lz] of [[-13.0, 6.2], [-2.0, 6.2], [4.0, 6.6], [14.0, 6.6], [19.5, 2.5]]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6), artIronMat);
      stem.position.set(lx, roofY + 0.52, lz);
      this.roofGroup.add(stem);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 8), mushroomGlow);
      cap.position.set(lx, roofY + 0.85, lz);
      this.roofGroup.add(cap);
    }

    // 4. Tiệc Đóng Máy Sân Thượng (Rooftop Wrap Party): dây đèn vàng ấm, bóng bay lơ lửng, bàn tiệc & loa mini
    this._rooftopFairyLights = [];
    for (let fx = -0.5; fx <= 18.5; fx += 1.9) {
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.25 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bulbMat);
      bulb.position.set(fx, roofY + 2.1 + Math.sin(fx) * 0.14, depth / 2 - 4.3);
      this.roofGroup.add(bulb);
      this._rooftopFairyLights.push(bulb);
    }
    this._rooftopBalloons = [];
    const balloonColors = [0xf43f5e, 0x38bdf8, 0xfacc15, 0xa855f7, 0x10b981];
    for (let b = 0; b < 8; b++) {
      const bMat = new THREE.MeshStandardMaterial({ color: balloonColors[b % balloonColors.length], roughness: 0.35 });
      const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), bMat);
      const bx = 2.0 + b * 2.1;
      const bz = depth / 2 - 5.2 + (b % 2) * 1.4;
      bMesh.position.set(bx, roofY + 2.6, bz);
      bMesh.visible = false;
      this.roofGroup.add(bMesh);
      this._rooftopBalloons.push({ mesh: bMesh, baseY: roofY + 2.6, phase: b * 0.8 });
    }
    const partyTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 1.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    partyTable.position.set(9.5, roofY + 0.45, depth / 2 - 5.8);
    this.roofGroup.add(partyTable);
    for (const sx of [7.6, 11.4]) {
      const speaker = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.48), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      speaker.position.set(sx, roofY + 0.58, depth / 2 - 5.8);
      this.roofGroup.add(speaker);
    }

    // 5. Hiệu ứng Studio ON AIR (KV 11, Tầng 2), Render VFX (KV 12, Tầng 3) & Cảnh báo Server (KV 8, Tầng 3)
    this._onAirMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.25 });
    const onAirSign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.16), this._onAirMat);
    onAirSign.position.set(12.5, FLOOR_HEIGHT + 3.4, 3.8);
    this.floorGroups[2].add(onAirSign);

    this._vfxBarMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.9 });
    const vfxBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.16), this._vfxBarMat);
    vfxBar.position.set(12.5, FLOOR_HEIGHT * 2 + 2.8, 3.8);
    this.floorGroups[3].add(vfxBar);

    this._serverAlertMeshes = [];
    const alertMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const ax of [10.8, 14.2]) {
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), alertMat);
      beacon.position.set(ax, FLOOR_HEIGHT * 2 + 3.2, -5.2);
      beacon.visible = false;
      this.floorGroups[3].add(beacon);
      this._serverAlertMeshes.push(beacon);
    }
  }

  /**
   * Trục Thang Máy Kính Pixel Art (X: 16.0, Z: -8.2) & Cầu Thang Bộ xuyên suốt 4 tầng.
   */
  _buildElevatorAndStairsCore() {
    const totalH = FLOOR_HEIGHT * 4 + 0.2;
    const { cabinX, cabinZ, stairX, stairZ } = ELEVATOR_CONFIG;

    const frameMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x1e293b, 'corridor', 1, 6),
      roughness: 0.5,
    });
    const shaftGlassMat = new THREE.MeshBasicMaterial({
      map: makePixelTileTexture(0x38bdf8, 'glass', 2, 6),
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });

    // 4 cột khung giếng thang máy + dải LED phát sáng dọc trục Panoramic
    for (const [dx, dz] of [[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, totalH, 0.24), frameMat);
      post.position.set(cabinX + dx, totalH / 2, cabinZ + dz);
      this.elevatorCoreGroup.add(post);
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, totalH, 0.08), ledMat);
      ledStrip.position.set(cabinX + dx * 1.08, totalH / 2, cabinZ + dz * 1.08);
      this.elevatorCoreGroup.add(ledStrip);
    }

    // Vách kính 3 mặt giếng thang (để trống mặt Tây làm cửa bước vào)
    const backPane = new THREE.Mesh(new THREE.BoxGeometry(3.0, totalH, 0.06), shaftGlassMat);
    backPane.position.set(cabinX, totalH / 2, cabinZ - 1.55);
    this.elevatorCoreGroup.add(backPane);

    const eastPane = new THREE.Mesh(new THREE.BoxGeometry(0.06, totalH, 3.0), shaftGlassMat);
    eastPane.position.set(cabinX + 1.55, totalH / 2, cabinZ);
    this.elevatorCoreGroup.add(eastPane);

    const southPane = new THREE.Mesh(new THREE.BoxGeometry(3.0, totalH, 0.06), shaftGlassMat);
    southPane.position.set(cabinX, totalH / 2, cabinZ + 1.55);
    this.elevatorCoreGroup.add(southPane);

    // Cabin Thang Máy Kính Panoramic phát sáng rõ nét (sàn sáng + khung LED Cyan + trần sáng)
    const car = new THREE.Group();
    car.position.set(cabinX, 0, cabinZ);
    const carFloor = new THREE.Mesh(
      new THREE.BoxGeometry(2.78, 0.16, 2.78),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    carFloor.position.y = 0.08;
    car.add(carFloor);
    const carEdge = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.1, 2.84), ledMat);
    carEdge.position.y = 0.12;
    car.add(carEdge);
    const carCeiling = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.14, 2.78), ledMat);
    carCeiling.position.y = 2.68;
    car.add(carCeiling);
    for (const [cx, cz] of [[-1.34, -1.34], [1.34, -1.34], [-1.34, 1.34], [1.34, 1.34]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.55, 0.09), ledMat);
      bar.position.set(cx, 1.38, cz);
      car.add(bar);
    }
    this.elevatorCar = car;
    this.elevatorCoreGroup.add(car);

    // Cầu thang bộ Pixel Art nối liền 4 tầng ngay cạnh giếng thang máy
    const stepMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xcbd5e1, 'cabinet', 2, 1),
      roughness: 0.7,
    });
    for (let fl = 0; fl < 3; fl++) {
      const baseY = fl * FLOOR_HEIGHT;
      const numSteps = 10;
      for (let s = 0; s < numSteps; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.42), stepMat);
        const dir = fl % 2 === 0 ? 1 : -1;
        step.position.set(
          stairX,
          baseY + ((s + 0.5) / numSteps) * FLOOR_HEIGHT,
          stairZ - dir * 1.8 + dir * (s / numSteps) * 3.6
        );
        this.elevatorCoreGroup.add(step);
      }
    }
  }

  focusCamera(position, target, durationMs = 600) {
    this._cameraAnim = {
      startPos: this.camera.position.clone(),
      startTarget: this.controls.target.clone(),
      endPos: new THREE.Vector3(...position),
      endTarget: new THREE.Vector3(...target),
      startTime: performance.now(),
      duration: durationMs,
    };
  }

  setCameraPreset(presetKey) {
    const preset = NOVA_THEME.camera.presets[presetKey];
    if (!preset) return;
    this.focusCamera(preset.position, preset.target);
  }

  onTick(callback) {
    this._tickCallbacks.push(callback);
  }

  _onResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    if (this._cameraAnim) {
      const elapsed = performance.now() - this._cameraAnim.startTime;
      const t = Math.min(1, elapsed / this._cameraAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(
        this._cameraAnim.startPos,
        this._cameraAnim.endPos,
        ease
      );
      this.controls.target.lerpVectors(
        this._cameraAnim.startTarget,
        this._cameraAnim.endTarget,
        ease
      );
      if (t >= 1) this._cameraAnim = null;
    }

    const now = performance.now() * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - this._lastTime));
    this._lastTime = now;

    if (this._targetAtmo) {
      const alpha = 1 - Math.exp(-2.4 * dt);
      this.scene.background.lerp(this._targetAtmo.bg, alpha);
      this.scene.fog.color.lerp(this._targetAtmo.fog, alpha);
      this.hemiLight.color.lerp(this._targetAtmo.hemiSky, alpha);
      this.hemiLight.groundColor.lerp(this._targetAtmo.hemiGround, alpha);
      this.hemiLight.intensity += (this._targetAtmo.hemiInt - this.hemiLight.intensity) * alpha;
      this.sunLight.color.lerp(this._targetAtmo.sun, alpha);
      this.sunLight.intensity += (this._targetAtmo.sunInt - this.sunLight.intensity) * alpha;
      this.sunLight.position.lerp(this._targetAtmo.sunPos, alpha);
      this.rimLight.color.lerp(this._targetAtmo.rim, alpha);
      this.rimLight.intensity += (this._targetAtmo.rimInt - this.rimLight.intensity) * alpha;
      if (this.interiorLightLow) this.interiorLightLow.intensity += (this._targetAtmo.intLow - this.interiorLightLow.intensity) * alpha;
      if (this.interiorLightHigh) this.interiorLightHigh.intensity += (this._targetAtmo.intHigh - this.interiorLightHigh.intensity) * alpha;
      this.renderer.toneMappingExposure += (this._targetAtmo.exp - this.renderer.toneMappingExposure) * alpha;
    }

    if (this._wrapPartyActive && this._rooftopBalloons) {
      for (const b of this._rooftopBalloons) {
        b.mesh.position.y = b.baseY + Math.sin(now * 2.2 + b.phase) * 0.28;
      }
    }
    if (this._internalEffect === 'server-alert' && this._serverAlertMeshes) {
      const pulse = Math.sin(now * 10) > 0;
      this._serverAlertMeshes.forEach((m) => { m.visible = pulse; });
    }

    for (const cb of this._tickCallbacks) {
      cb(now, dt);
    }

    this.controls.update();
    this.controls.target.x = Math.max(-150, Math.min(150, this.controls.target.x));
    this.controls.target.y = Math.max(0.2, Math.min(48, this.controls.target.y));
    this.controls.target.z = Math.max(-145, Math.min(145, this.controls.target.z));
    this.renderer.render(this.scene, this.camera);
  }
}
