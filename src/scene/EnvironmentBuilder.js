import * as THREE from 'three';
import { EuropeanDioramaBuilder } from './EuropeanDioramaBuilder.js';
import { getUrbanStoneGroundTexture } from './DioramaTextureFactory.js';
import {
  makePixelBoardTexture,
  makePixelClockTexture,
  makePixelFacadeTexture,
  makePixelGrassTexture,
  makePixelRoadTexture,
  makePixelSkyTexture,
  makePixelTileTexture,
  makePixelTowerSignTexture,
} from './PixelTextureGenerator.js';
import { createPixelCharacterSprite } from './PixelArtCharacterFactory.js';

/**
 * Dựng toàn bộ Background & Cảnh quan khuôn viên bên ngoài NOVA ENTERPRISE 3D
 * theo phong cách Pixel Art / Voxel Pixel (THREE.NearestFilter) tối ưu hiệu năng bằng InstancedMesh:
 * - Skybox Pixel Art (hỗ trợ chuyển Ban ngày / Hoàng hôn) + cụm mây pixel trôi nhẹ.
 * - Vỉa hè lát gạch pixel, đường nội bộ có vạch kẻ, bãi đỗ xe với ô tô & xe máy Voxel.
 * - Biển hiệu cổng chào "NOVA ENTERPRISE · TECH TOWER", ghế băng, đèn đường & cây xanh InstancedMesh.
 * - Vòng cao ốc công nghệ nền (Background Skyline) ở phía Bắc/Tây không che góc nhìn Camera.
 */
export class EnvironmentBuilder {
  constructor(envGroup, officeScene = null) {
    this.group = envGroup;
    this.officeScene = officeScene;
    this.clouds = [];
    this.movingVehicles = [];
    this.pedestrians = [];
    this.fountainDrops = [];
    this.trafficLights = [];
    this.skytrain = null;
    this.techSculpture = null;
    this.waterSurface = null;
    this.boats = [];
    this.chopper = null;
    this.drones = [];
    this.windTurbines = [];
    this.koiFish = [];
    this.ferrisWheel = null;
    this.ferrisCabins = [];
    this.balloons = [];
    this.birds = [];
    this.rainbowGroup = null;
    this.fireworkMesh = null;
    this.fireworkParticles = [];
    this.mallHologram = null;
    this.headlightBeams = [];
    this.lightPools = [];
    this.waterReflections = [];
    this.coffeeSteamPuffs = [];
    this.dogWalker = null;
    this.billboardScreen = null;
    this.billboardSlides = [];
    this.billboardSlideIdx = 0;
    this._skytrainStopTimer = 0;
    this._skytrainStoppedThisPass = false;
    this.winterPropsGroup = null;
    this.leafDarkMat = null;
    this.leafLightMat = null;
    this.cherryMat = null;
    this.cherryTopMat = null;
    this.snowMesh = null;
    this.snowParticles = [];
    this.weatherMode = 'clear'; // 'clear' | 'spring' | 'autumn' | 'winter' | 'rain'
    this.cherryMesh = null;
    this.cherryParticles = [];
    this.rainMesh = null;
    this.rainParticles = [];
    this._weatherDummy = new THREE.Object3D();
    this._camRight = new THREE.Vector3();
    this._elapsed = 0;
    this.skyMat = null;
    this.facadeMat = null;
    this.lampGlowMat = null;
    this.roofLedMat = null;
    this.mode = 'day';

    this._buildSkybox();
    this._buildPixelClouds();
    this._buildGroundAndCampus();
    this._buildEntranceMonument();
    this._buildParkingVehicles();
    this._buildLivingPlazaAndCafe();
    // Đã gộp toàn bộ kênh đào & cầu vào EuropeanDioramaBuilder để tránh trùng dòng sông z=42.5
    this._buildFerrisWheelAndPark();
    this._buildSkyLifeAndFireworks();
    this._buildLivingVignettes();
    this._buildChopperAndDrones();
    this._buildWeatherSystem();
    this._buildMovingTrafficAndSignals();
    this._buildWalkingPedestrians();
    this._buildInstancedStreetLamps();
    this.europeanDiorama = new EuropeanDioramaBuilder(this.group, this.officeScene);
  }

  _buildSkybox() {
    this.skyMat = new THREE.MeshBasicMaterial({
      map: makePixelSkyTexture('day'),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skySphere = new THREE.Mesh(new THREE.SphereGeometry(460, 24, 16), this.skyMat);
    this.group.add(skySphere);
  }

  _buildPixelClouds() {
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
      fog: false,
    });
    const cloudUnderMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.88,
      fog: false,
    });
    this.cloudMat = cloudMat;
    this.cloudUnderMat = cloudUnderMat;

    const cloudSpecs = [
      { x: -120, y: 46, z: -90, s: 2.2, sp: 1.2 },
      { x: -42, y: 52, z: -110, s: 2.6, sp: 0.95 },
      { x: 48, y: 48, z: -98, s: 2.1, sp: 1.35 },
      { x: 125, y: 54, z: -72, s: 2.5, sp: 1.05 },
      { x: -135, y: 42, z: -18, s: 2.0, sp: 1.1 },
      { x: -95, y: 49, z: 58, s: 2.3, sp: 1.15 },
      { x: 118, y: 47, z: 42, s: 2.4, sp: 1.0 },
      { x: 16, y: 56, z: 115, s: 2.7, sp: 0.9 },
      { x: -58, y: 53, z: 122, s: 2.2, sp: 1.25 },
      { x: 75, y: 58, z: -145, s: 3.0, sp: 0.85 },
      { x: -18, y: 44, z: -56, s: 1.8, sp: 1.3 },
      { x: 66, y: 45, z: -24, s: 1.9, sp: 1.18 },
    ];

    for (const c of cloudSpecs) {
      const cg = new THREE.Group();
      const under = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.0, 4.0), cloudUnderMat);
      under.position.y = -0.35;
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.6, 3.6), cloudMat);
      b1.position.y = 0.45;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.7, 3.0), cloudMat);
      b2.position.set(-0.9, 1.7, 0);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 2.6), cloudMat);
      b3.position.set(2.2, 1.35, 0.25);
      cg.add(under, b1, b2, b3);
      cg.position.set(c.x, c.y, c.z);
      cg.scale.setScalar(c.s);
      this.group.add(cg);
      this.clouds.push({ group: cg, speed: c.sp });
    }

    // 2 vệt Sao Băng Pixel (chỉ hiện & lướt qua bầu trời khi bật chế độ Ban đêm)
    this.shootingStars = [];
    const starTailMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9, fog: false });
    for (let i = 0; i < 2; i++) {
      const sg = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.28, 0.28), starTailMat);
      sg.visible = false;
      sg.rotation.z = -0.38;
      this.group.add(sg);
      this.shootingStars.push({ mesh: sg, phase: i * 4.5, z: i === 0 ? -160 : -110 });
    }
  }

  _buildGroundAndCampus() {
    // Nền đá lát đô thị ấm áp bao quanh toàn thành phố (thay thế nền cỏ caro trống)
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(680, 680),
      new THREE.MeshStandardMaterial({
        map: getUrbanStoneGroundTexture(),
        roughness: 0.9,
        metalness: 0.0,
      })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.9;
    grass.receiveShadow = true;
    this.group.add(grass);

    // Sân vỉa hè lát gạch pixel bao quanh tòa nhà NOVA (X: -29..29, Z: -22..24)
    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(58, 0.14, 46),
      new THREE.MeshStandardMaterial({
        map: makePixelTileTexture(0xdbe3ed, 'floor', 28, 22),
        roughness: 0.8,
        metalness: 0.04,
      })
    );
    plaza.position.set(0, -0.83, 1);
    plaza.receiveShadow = true;
    this.group.add(plaza);

    // Thảm lát lối dẫn vào cổng Sảnh Lễ Tân (KV 1)
    const entryWalk = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.06, 8.2),
      new THREE.MeshStandardMaterial({
        map: makePixelTileTexture(0x94a3b8, 'floor', 4, 6),
        roughness: 0.75,
      })
    );
    entryWalk.position.set(-10.8, -0.74, 21.0);
    entryWalk.receiveShadow = true;
    this.group.add(entryWalk);

    // Đại lộ chính 4 làn xe phía trước (Z = 28.4) & đường hông phía Đông (X = 34.0)
    const frontRoad = new THREE.Mesh(
      new THREE.BoxGeometry(165, 0.06, 10.2),
      new THREE.MeshStandardMaterial({
        map: makePixelRoadTexture(22, 2),
        roughness: 0.85,
      })
    );
    frontRoad.position.set(0, -0.85, 28.4);
    frontRoad.receiveShadow = true;
    this.group.add(frontRoad);

    // Dải phân cách vàng giữa đại lộ 4 làn
    const medianMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const medianLine = new THREE.Mesh(new THREE.BoxGeometry(165, 0.025, 0.22), medianMat);
    medianLine.position.set(0, -0.81, 28.4);
    this.group.add(medianLine);

    const sideRoad = new THREE.Mesh(
      new THREE.BoxGeometry(92, 0.055, 7.2),
      new THREE.MeshStandardMaterial({
        map: makePixelRoadTexture(12, 1),
        roughness: 0.85,
      })
    );
    sideRoad.rotation.y = Math.PI / 2;
    sideRoad.position.set(34.0, -0.855, -14.0);
    sideRoad.receiveShadow = true;
    this.group.add(sideRoad);

    // Vạch qua đường kẻ sọc trắng Pixel trước cổng chính (băng qua 4 làn)
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let sx = -13.2; sx <= -8.4; sx += 1.2) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 8.4), stripeMat);
      stripe.position.set(sx, -0.81, 28.4);
      this.group.add(stripe);
    }

    // Khu bãi đỗ xe pixel bên phải cổng trước (Z: 20.2 .. 23.6, X: 2 .. 22)
    const lotPad = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.06, 4.4),
      new THREE.MeshStandardMaterial({
        map: makePixelTileTexture(0x475569, 'corridor', 10, 2),
        roughness: 0.85,
      })
    );
    lotPad.position.set(12, -0.74, 21.8);
    lotPad.receiveShadow = true;
    this.group.add(lotPad);

    for (let px = 4; px <= 20; px += 3.2) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 3.8), stripeMat);
      line.position.set(px, -0.7, 21.8);
      this.group.add(line);
    }

    // Ghế băng ngoài trời pixel bên cạnh lối vào sảnh
    const benchWood = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xb47b47, 'wood', 2, 1),
      roughness: 0.75,
    });
    const benchLeg = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    for (const [bx, bz] of [[-5.6, 19.8], [-16.2, 19.8], [0.2, 19.8]]) {
      const bg = new THREE.Group();
      bg.position.set(bx, -0.76, bz);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.62), benchWood);
      seat.position.y = 0.44;
      seat.castShadow = true;
      bg.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.12), benchWood);
      back.position.set(0, 0.68, -0.25);
      bg.add(back);
      for (const lx of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.54), benchLeg);
        leg.position.set(lx, 0.22, 0);
        bg.add(leg);
      }
      this.group.add(bg);
    }
  }

  /**
   * Biển hiệu cổng chào trụ sở "NOVA ENTERPRISE · TECH TOWER" đặt gọn trước Sảnh Lễ Tân (KV 1).
   */
  _buildEntranceMonument() {
    const g = new THREE.Group();
    g.position.set(-10.8, -0.76, 22.8);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.42, 0.9),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0x1e293b, 'corridor', 4, 1), roughness: 0.7 })
    );
    base.position.y = 0.21;
    base.castShadow = true;
    g.add(base);

    const pillarMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xf1f5f9, 'wall', 1, 2),
      roughness: 0.65,
    });
    for (const px of [-2.5, 2.5]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 0.55), pillarMat);
      pillar.position.set(px, 1.25, 0);
      pillar.castShadow = true;
      g.add(pillar);
    }

    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 1.25, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    boardFrame.position.set(0, 1.55, 0);
    boardFrame.castShadow = true;
    g.add(boardFrame);

    const signTex = makePixelTowerSignTexture();
    const frontFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.85, 1.12),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    frontFace.position.set(0, 1.55, 0.13);
    g.add(frontFace);

    const backFace = frontFace.clone();
    backFace.rotation.y = Math.PI;
    backFace.position.set(0, 1.55, -0.13);
    g.add(backFace);

    this.group.add(g);
  }

  /**
   * Ô tô & xe máy công sở Voxel Pixel đỗ gọn tại bãi xe cổng trước.
   */
  _buildParkingVehicles() {
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const addVoxelCar = (x, z, rotY, colorHex) => {
      const car = new THREE.Group();
      car.position.set(x, -0.71, z);
      car.rotation.y = rotY;

      const bodyMat = new THREE.MeshStandardMaterial({
        map: makePixelTileTexture(colorHex, 'upholstery', 2, 1),
        roughness: 0.55,
      });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 3.25), bodyMat);
      chassis.position.y = 0.44;
      chassis.castShadow = true;
      car.add(chassis);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 1.7), bodyMat);
      cabin.position.set(0, 0.94, -0.1);
      cabin.castShadow = true;
      car.add(cabin);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.34, 1.76), glassMat);
      windshield.position.set(0, 0.94, -0.1);
      car.add(windshield);

      for (const wx of [-0.82, 0.82]) {
        for (const wz of [-1.05, 1.05]) {
          const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.48), wheelMat);
          wheel.position.set(wx, 0.21, wz);
          car.add(wheel);
        }
      }
      for (const lx of [-0.55, 0.55]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headMat);
        lamp.position.set(lx, 0.48, 1.64);
        car.add(lamp);
      }

      this.group.add(car);
    };

    const addVoxelScooter = (x, z, rotY, colorHex) => {
      const sc = new THREE.Group();
      sc.position.set(x, -0.71, z);
      sc.rotation.y = rotY;
      const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 1.25), bodyMat);
      body.position.y = 0.44;
      body.castShadow = true;
      sc.add(body);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.1), wheelMat);
      handle.position.set(0, 0.84, 0.42);
      sc.add(handle);
      for (const wz of [-0.42, 0.42]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.32), wheelMat);
        w.position.set(0, 0.16, wz);
        sc.add(w);
      }
      this.group.add(sc);
    };

    addVoxelCar(5.6, 21.8, 0, 0x2563eb);
    addVoxelCar(8.8, 21.8, 0, 0xf8fafc);
    addVoxelCar(12.0, 21.8, 0, 0x0d9488);
    addVoxelCar(15.2, 21.8, 0, 0x475569);

    addVoxelScooter(17.8, 21.6, 0.1, 0xf43f5e);
    addVoxelScooter(19.0, 21.6, -0.1, 0x38bdf8);
    addVoxelScooter(20.2, 21.6, 0.05, 0xf59e0b);
  }

  /**
   * Đài phun nước Pixel động, Trạm sạc xe điện, Quán "NOVA Coffee", Biển quảng cáo số & Bồn hoa.
   */
  _buildLivingPlazaAndCafe() {
    // 1. Đài phun nước đa tầng Pixel Art trước quảng trường (X: -1.8, Z: 19.6)
    const fG = new THREE.Group();
    fG.position.set(-1.8, -0.76, 19.6);
    const stoneMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xcbd5e1, 'wall', 2, 1),
      roughness: 0.7,
    });
    const waterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const basin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 3.8), stoneMat);
    basin.position.y = 0.225;
    fG.add(basin);
    const water = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 3.3), waterMat);
    water.position.y = 0.44;
    fG.add(water);
    // Tầng đài phun nước thứ 2
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 1.75), stoneMat);
    tier2.position.y = 0.88;
    fG.add(tier2);
    const water2 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 1.45), waterMat);
    water2.position.y = 1.05;
    fG.add(water2);
    const spout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.35, 0.46), stoneMat);
    spout.position.y = 0.82;
    fG.add(spout);

    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 });
    for (let i = 0; i < 16; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), dropMat);
      fG.add(drop);
      this.fountainDrops.push({ mesh: drop, angle: (i / 16) * Math.PI * 2, phase: i * 0.25 });
    }
    this.group.add(fG);

    // 1b. Tượng / Biểu tượng Công nghệ phát sáng giữa quảng trường (X: 3.4, Z: 19.6)
    const scG = new THREE.Group();
    scG.position.set(3.4, -0.76, 19.6);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 1.5), stoneMat);
    ped.position.y = 0.375;
    scG.add(ped);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true })
    );
    crystal.position.y = 1.55;
    scG.add(crystal);
    const coreGem = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.36, 0.36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    coreGem.position.y = 1.55;
    scG.add(coreGem);
    this.techSculpture = crystal;
    this.group.add(scG);

    // 1c. Trạm xe buýt thông minh (Smart Bus Stop) cạnh đại lộ chính (X: -19.8, Z: 23.0)
    const busStop = new THREE.Group();
    busStop.position.set(-19.8, -0.76, 23.0);
    const bsDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const bsRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 1.8), bsDark);
    bsRoof.position.y = 2.5;
    busStop.add(bsRoof);
    const bsLed = new THREE.Mesh(new THREE.BoxGeometry(4.46, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
    bsLed.position.set(0, 2.44, 0.9);
    busStop.add(bsLed);
    for (const px of [-2.0, 2.0]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), bsDark);
      p.position.set(px, 1.25, -0.75);
      busStop.add(p);
    }
    const bsBack = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.65),
      new THREE.MeshBasicMaterial({
        map: makePixelBoardTexture('SMART BUS · NOVA', 'Tuyen 01 · Tech Campus', '#06B6D4', 'tickets'),
      })
    );
    bsBack.position.set(0, 1.45, -0.72);
    busStop.add(bsBack);
    const bsBench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.48), stoneMat);
    bsBench.position.set(0, 0.46, -0.35);
    busStop.add(bsBench);
    this.group.add(busStop);

    // 2. Trạm sạc xe điện (EV Charging Station) cạnh bãi đỗ xe
    const evBodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const evLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    for (const ex of [6.8, 10.8, 14.8]) {
      const ch = new THREE.Group();
      ch.position.set(ex, -0.74, 19.3);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.35), evBodyMat);
      box.position.y = 0.675;
      box.castShadow = true;
      ch.add(box);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.04), evLedMat);
      led.position.set(0, 1.05, 0.19);
      ch.add(led);
      this.group.add(ch);
    }

    // 3. Quán cà phê góc phố "NOVA Coffee" (X: -29.5, Z: 19.2)
    const cafe = new THREE.Group();
    cafe.position.set(-29.5, -0.78, 19.2);
    const cafeWall = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 3.4, 5.4),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xfef3c7, 'wall', 3, 2), roughness: 0.75 })
    );
    cafeWall.position.y = 1.7;
    cafeWall.castShadow = true;
    cafe.add(cafeWall);
    const cafeRoof = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.45, 5.8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
    );
    cafeRoof.position.y = 3.6;
    cafe.add(cafeRoof);
    // Mái hiên sọc đỏ-trắng pixel
    for (let i = 0; i < 6; i++) {
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.14, 1.4),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xef4444 : 0xffffff })
      );
      awning.position.set(-2.5 + i * 1.0, 2.35, 3.25);
      awning.rotation.x = 0.25;
      cafe.add(awning);
    }
    const cafeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.95),
      new THREE.MeshBasicMaterial({
        map: makePixelBoardTexture('NOVA COFFEE', 'Espresso · Bakery', '#F59E0B', 'bars'),
      })
    );
    cafeSign.position.set(0, 3.05, 2.75);
    cafe.add(cafeSign);
    // Bàn ghế & dù ngoài trời trước quán NOVA Coffee (chân đế gang mỏng màu tối)
    for (const ux of [-1.8, 1.8]) {
      const uBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 8), evBodyMat);
      uBase.position.set(ux, 0.04, 4.15);
      cafe.add(uBase);
      const uTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8), stoneMat);
      uTbl.position.set(ux, 0.65, 4.15);
      cafe.add(uTbl);
      const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.05, 6), evBodyMat);
      uPole.position.set(ux, 1.05, 4.15);
      cafe.add(uPole);
      const uTop = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 0.45, 8),
        new THREE.MeshStandardMaterial({ color: ux < 0 ? 0xf59e0b : 0x06b6d4, flatShading: true })
      );
      uTop.position.set(ux, 2.15, 4.15);
      cafe.add(uTop);
      // Tách cà phê & laptop mini trên bàn bistro
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      cup.position.set(ux - 0.15, 0.73, 4.15);
      cafe.add(cup);
      if (ux > 0) {
        const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.22), evBodyMat);
        laptop.position.set(ux + 0.14, 0.7, 4.15);
        cafe.add(laptop);
      }
    }
    // Bảng menu gỗ Paris Bistro đặt gọn bên cạnh quán
    const menuStand = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.05, 0.12), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 }));
    menuStand.position.set(-4.0, 0.52, 2.8);
    menuStand.rotation.y = 0.3;
    cafe.add(menuStand);
    this.group.add(cafe);

    // 4. Biển quảng cáo kỹ thuật số Pixel ven đường (X: 25.5, Z: 22.8)
    const bb = new THREE.Group();
    bb.position.set(25.5, -0.78, 22.8);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.45), evBodyMat);
    pole.position.y = 2.1;
    bb.add(pole);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.1),
      new THREE.MeshBasicMaterial({
        map: makePixelBoardTexture('NOVA AI CLOUD 2026', 'Smart Enterprise 3D', '#06B6D4', 'noc'),
      })
    );
    board.position.set(0, 4.5, 0.26);
    bb.add(board);
    this.billboardScreen = board;
    this.billboardSlides = [
      makePixelBoardTexture('NOVA AI CLOUD 2026', 'Smart Enterprise 3D', '#06B6D4', 'noc'),
      makePixelBoardTexture('40 NHAN SU · 7 AI AGENT', 'Tu dong hoa da phong ban', '#3B82F6', 'bars'),
      makePixelBoardTexture('GREEN TECH TOWER', 'SLA 99.9% · Nang luong xanh', '#10B981', 'tickets'),
    ];
    const boardBack = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.3, 0.24), evBodyMat);
    boardBack.position.set(0, 4.5, 0.1);
    bb.add(boardBack);
    this.group.add(bb);

    // 5. Bồn hoa đá có cây xanh & hoa nhỏ tự nhiên dọc quảng trường (thay thế khối màu bệt)
    const flowerColors = [0xf43f5e, 0xfacc15, 0xfb7185, 0xfef08a];
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.8, flatShading: true });
    for (const [fx, fz] of [[-5.8, 22.4], [2.4, 22.4], [18.5, 19.2]]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 0.95), stoneMat);
      box.position.set(fx, -0.59, fz);
      box.castShadow = true;
      this.group.add(box);
      for (let i = 0; i < 3; i++) {
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), shrubMat);
        bush.position.set(fx - 0.65 + i * 0.65, -0.25, fz);
        this.group.add(bush);
        const bloom = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.14, 0),
          new THREE.MeshStandardMaterial({ color: flowerColors[(i + Math.abs(Math.round(fx))) % flowerColors.length], flatShading: true })
        );
        bloom.position.set(fx - 0.65 + i * 0.65, -0.02, fz + 0.08);
        this.group.add(bloom);
      }
    }
  }

  /**
   * Phương tiện giao thông Pixel Art di chuyển mượt mà (ô tô, xe buýt công nghệ, xe giao hàng) + Đèn giao thông.
   */
  _buildMovingTrafficAndSignals() {
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });

    const createVehicle = (type, colorHex) => {
      const vg = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        map: makePixelTileTexture(colorHex, 'upholstery', 2, 1),
        roughness: 0.55,
      });
      if (type === 'bus') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.85, 2.0), bodyMat);
        body.position.y = 1.15;
        body.castShadow = true;
        vg.add(body);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.66, 0.25, 2.04), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
        stripe.position.y = 0.95;
        vg.add(stripe);
        const win = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.62, 2.06), glassMat);
        win.position.y = 1.5;
        vg.add(win);
        for (const wx of [-1.8, 1.8]) {
          for (const wz of [-0.95, 0.95]) {
            const w = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.25), wheelMat);
            w.position.set(wx, 0.25, wz);
            vg.add(w);
          }
        }
      } else if (type === 'van') {
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 1.8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        cargo.position.set(-0.55, 1.0, 0);
        cargo.castShadow = true;
        vg.add(cargo);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.15, 1.75), bodyMat);
        cab.position.set(1.25, 0.85, 0);
        cab.castShadow = true;
        vg.add(cab);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 1.8), glassMat);
        win.position.set(1.3, 1.05, 0);
        vg.add(win);
        for (const wx of [-1.1, 1.15]) {
          for (const wz of [-0.85, 0.85]) {
            const w = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.22), wheelMat);
            w.position.set(wx, 0.21, wz);
            vg.add(w);
          }
        }
      } else {
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.56, 1.65), bodyMat);
        chassis.position.y = 0.44;
        chassis.castShadow = true;
        vg.add(chassis);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 1.45), bodyMat);
        cabin.position.set(-0.1, 0.94, 0);
        vg.add(cabin);
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.34, 1.35), glassMat);
        win.position.set(-0.1, 0.94, 0);
        vg.add(win);
        for (const wx of [-0.95, 0.95]) {
          for (const wz of [-0.8, 0.8]) {
            const w = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.22), wheelMat);
            w.position.set(wx, 0.2, wz);
            vg.add(w);
          }
        }
      }
      return vg;
    };

    const specs = [
      { type: 'bus', color: 0xf8fafc, axis: 'x', pos: -45, lane: 31.8, dir: 1, speed: 6.4, min: -76, max: 76 },
      { type: 'car', color: 0xef4444, axis: 'x', pos: 10, lane: 31.8, dir: 1, speed: 6.4, min: -76, max: 76 },
      { type: 'car', color: 0xfacc15, axis: 'x', pos: -22, lane: 29.8, dir: 1, speed: 7.4, min: -76, max: 76 },
      { type: 'car', color: 0x3b82f6, axis: 'x', pos: 28, lane: 29.8, dir: 1, speed: 7.4, min: -76, max: 76 },
      { type: 'car', color: 0x22d3ee, axis: 'x', pos: 58, lane: 27.8, dir: -1, speed: 7.6, min: -76, max: 76 },
      { type: 'car', color: 0x10b981, axis: 'z', pos: -32, lane: 35.6, dir: 1, speed: 6.8, min: -52, max: 24 },
      { type: 'car', color: 0xfacc15, axis: 'z', pos: -6, lane: 35.6, dir: 1, speed: 6.8, min: -52, max: 24 },
      { type: 'van', color: 0x0ea5e9, axis: 'z', pos: -18, lane: 32.4, dir: -1, speed: 6.6, min: -52, max: 24 },
      { type: 'car', color: 0xa855f7, axis: 'z', pos: 12, lane: 32.4, dir: -1, speed: 6.6, min: -52, max: 24 },
    ];

    for (const s of specs) {
      const mesh = createVehicle(s.type, s.color);
      if (s.axis === 'x') {
        mesh.position.set(s.pos, -0.82, s.lane);
        mesh.rotation.y = s.dir > 0 ? 0 : Math.PI;
      } else {
        mesh.position.set(s.lane, -0.82, s.pos);
        mesh.rotation.y = s.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      this.group.add(mesh);
      // Vệt đèn pha ô tô chiếu sáng mặt đường (tự sáng rực khi bật chế độ Ban đêm)
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.04, 1.25),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 })
      );
      beam.position.set(2.5, 0.16, 0);
      mesh.add(beam);
      this.headlightBeams.push(beam);
      this.movingVehicles.push({ ...s, mesh });
    }

    // 2 trụ đèn giao thông Pixel tại ngã tư đường trước & đường hông
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    for (const [tx, tz] of [[28.8, 23.6], [-15.2, 23.6]]) {
      const tg = new THREE.Group();
      tg.position.set(tx, -0.78, tz);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.18), poleMat);
      pole.position.y = 1.8;
      tg.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.34), poleMat);
      head.position.set(0, 3.4, 0);
      tg.add(head);
      const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const yelMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const grnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const rDot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.05), redMat);
      rDot.position.set(0, 3.72, 0.18);
      const yDot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.05), yelMat);
      yDot.position.set(0, 3.4, 0.18);
      const gDot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.05), grnMat);
      gDot.position.set(0, 3.08, 0.18);
      tg.add(rDot, yDot, gDot);
      this.group.add(tg);
      this.trafficLights.push({ redMat, yelMat, grnMat });
    }
  }

  /**
   * HƯỚNG A: Công viên Ven Sông & Bến Du Thuyền Công Nghệ (Pixel Waterfront Park)
   * Dòng sông chảy dọc phía Nam đại lộ (Z = 42.5), cầu đi bộ vòm LED, bến gỗ và 2 thuyền pixel di chuyển.
   */
  _buildWaterfrontPark() {
    const rz = 42.5;
    const riverLen = 170;
    const riverW = 10.6;

    const stoneMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x94a3b8, 'corridor', 18, 1),
      roughness: 0.78,
    });
    const waterTex = makePixelTileTexture(0x0ea5e9, 'glass', 24, 3);
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    const waterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x38bdf8,
      roughness: 0.25,
      metalness: 0.15,
      transparent: true,
      opacity: 0.9,
    });

    // Bờ kè đá hai bên sông
    for (const edgeZ of [rz - riverW / 2 - 0.5, rz + riverW / 2 + 0.5]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(riverLen, 0.52, 1.1), stoneMat);
      bank.position.set(0, -0.78, edgeZ);
      bank.receiveShadow = true;
      this.group.add(bank);
    }

    // Mặt nước sông Pixel Art có thể trượt UV tạo hiệu ứng gợn sóng
    const water = new THREE.Mesh(new THREE.BoxGeometry(riverLen, 0.16, riverW), waterMat);
    water.position.set(0, -0.96, rz);
    water.receiveShadow = true;
    this.waterSurface = water;
    this.group.add(water);

    // Cầu đi bộ vòm ánh sáng LED bắc qua sông tại trục cổng chính (X = -10.8)
    const bridge = new THREE.Group();
    bridge.position.set(-10.8, -0.68, rz);
    const deckMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xc8965c, 'wood', 2, 6),
      roughness: 0.75,
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const railMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72 });

    const mainSpan = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.26, riverW + 2.4), deckMat);
    mainSpan.position.y = 0.85;
    mainSpan.castShadow = true;
    bridge.add(mainSpan);

    for (const rx of [-2.05, 2.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, riverW + 2.2), railMat);
      rail.position.set(rx, 1.35, 0);
      bridge.add(rail);
      const railLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, riverW + 2.3), ledMat);
      railLed.position.set(rx, 1.76, 0);
      bridge.add(railLed);
      // Cổng vòm công nghệ giữa cầu
      const archPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.24), stoneMat);
      archPost.position.set(rx, 2.2, 0);
      bridge.add(archPost);
    }
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.22, 0.28), ledMat);
    archBeam.position.set(0, 3.5, 0);
    bridge.add(archBeam);
    // Bậc thang lên xuống hai đầu cầu
    for (const endDir of [-1, 1]) {
      for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 0.75), stoneMat);
        step.position.set(0, 0.62 - s * 0.24, endDir * (riverW / 2 + 1.45 + s * 0.68));
        bridge.add(step);
      }
    }
    this.group.add(bridge);

    // Bến gỗ nhỏ (Wooden Pier) bên bờ Bắc sông (X = 12.5)
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 3.2), deckMat);
    pier.position.set(12.5, -0.78, rz - riverW / 2 + 1.1);
    pier.castShadow = true;
    this.group.add(pier);

    // 2 thuyền Pixel Art di chuyển trên sông: Ca-nô công nghệ & Thuyền buồm
    const makeSpeedboat = () => {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.48, 1.35), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      hull.position.y = 0.24;
      hull.castShadow = true;
      g.add(hull);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.14, 1.4), ledMat);
      stripe.position.y = 0.34;
      g.add(stripe);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.44, 1.05), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
      cabin.position.set(-0.2, 0.68, 0);
      g.add(cabin);
      const wake = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.9), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.7 }));
      wake.position.set(-2.3, 0.06, 0);
      g.add(wake);
      return g;
    };

    const makeSailboat = () => {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.44, 1.25), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
      hull.position.y = 0.22;
      hull.castShadow = true;
      g.add(hull);
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 0.12), new THREE.MeshStandardMaterial({ color: 0x78350f }));
      mast.position.set(0.1, 1.45, 0);
      g.add(mast);
      const sail = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.75, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      sail.position.set(-0.45, 1.55, 0);
      g.add(sail);
      return g;
    };

    const boat1 = makeSpeedboat();
    boat1.position.set(-38, -0.88, rz - 2.1);
    this.group.add(boat1);
    this.boats.push({ mesh: boat1, dir: 1, speed: 4.2, min: -78, max: 78, baseY: -0.88, phase: 0 });

    const boat2 = makeSailboat();
    boat2.position.set(32, -0.88, rz + 2.2);
    boat2.rotation.y = Math.PI;
    this.group.add(boat2);
    this.boats.push({ mesh: boat2, dir: -1, speed: 2.6, min: -78, max: 78, baseY: -0.88, phase: 2.1 });

    // Thuyền thứ 3: Du thuyền 2 tầng công nghệ có đèn LED chạy dọc sông
    const ferry = new THREE.Group();
    const fHull = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.56, 1.9), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    fHull.position.y = 0.28;
    ferry.add(fHull);
    const fDeck1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 1.65), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    fDeck1.position.y = 0.88;
    ferry.add(fDeck1);
    const fWin = new THREE.Mesh(new THREE.BoxGeometry(4.46, 0.34, 1.7), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    fWin.position.y = 0.92;
    ferry.add(fWin);
    const fDeck2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.35), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
    fDeck2.position.set(0.3, 1.45, 0);
    ferry.add(fDeck2);
    const fLed = new THREE.Mesh(new THREE.BoxGeometry(5.48, 0.1, 1.96), ledMat);
    fLed.position.y = 0.56;
    ferry.add(fLed);
    ferry.position.set(4, -0.88, rz - 0.2);
    this.group.add(ferry);
    this.boats.push({ mesh: ferry, dir: 1, speed: 3.1, min: -78, max: 78, baseY: -0.88, phase: 4.2 });

    // Đường dạo bộ lát gạch ven sông hai bờ (Waterfront Boardwalk Promenade) + đèn lồng ấm + ki-ốt
    const promMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xe2e8f0, 'floor', 26, 2),
      roughness: 0.78,
    });
    const northProm = new THREE.Mesh(new THREE.BoxGeometry(165, 0.12, 3.6), promMat);
    northProm.position.set(0, -0.84, 35.1);
    northProm.receiveShadow = true;
    this.group.add(northProm);
    const southProm = new THREE.Mesh(new THREE.BoxGeometry(165, 0.12, 4.4), promMat);
    southProm.position.set(0, -0.84, 50.4);
    southProm.receiveShadow = true;
    this.group.add(southProm);

    // 12 cột đèn lồng ấm dọc bờ sông & 2 ki-ốt kem/trà sữa ven sông
    const postDark = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const lanternGlow = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    for (const lx of [-34, -22, -4, 8, 20, 32]) {
      for (const lz of [36.4, 48.6]) {
        const lp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), postDark);
        lp.position.set(lx, 0.36, lz);
        this.group.add(lp);
        const lh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), lanternGlow);
        lh.position.set(lx, 1.65, lz);
        this.group.add(lh);
      }
    }
    for (const [kx, kCol, kTitle] of [[2.5, 0xf43f5e, 'GELATO BAR'], [24.5, 0x06b6d4, 'RIVER TEA']]) {
      const kg = new THREE.Group();
      kg.position.set(kx, -0.78, 35.0);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.1, 2.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      kb.position.y = 1.05;
      kb.castShadow = true;
      kg.add(kb);
      const kr = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.38, 2.6), new THREE.MeshStandardMaterial({ color: kCol }));
      kr.position.y = 2.28;
      kg.add(kr);
      const ks = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 0.62),
        new THREE.MeshBasicMaterial({ map: makePixelBoardTexture(kTitle, 'Waterfront Kiosk', '#F59E0B', 'bars') })
      );
      ks.position.set(0, 1.65, 1.12);
      kg.add(ks);
      this.group.add(kg);
    }
  }

  /**
   * HƯỚNG B: Trực thăng Pixel Art (NOVA Exec Chopper) cất/hạ cánh tại bãi H tầng thượng
   * cùng 4 Drone giao hàng & tuần tra Pixel bay quanh thành phố.
   */
  _buildChopperAndDrones() {
    // 1. Trực thăng Pixel Art "NOVA Exec Chopper" tại sân đỗ H (x: -12.6, y: 19.55, z: 4.4)
    const chopper = new THREE.Group();
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const cyanGlass = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const accentLed = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.35), navyMat);
    body.position.y = 0.85;
    body.castShadow = true;
    chopper.add(body);
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 1.28), cyanGlass);
    cockpit.position.set(0.95, 0.92, 0);
    chopper.add(cockpit);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.18, 1.4), accentLed);
    stripe.position.y = 0.62;
    chopper.add(stripe);
    const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 0.34), whiteMat);
    tailBoom.position.set(-2.2, 0.95, 0);
    chopper.add(tailBoom);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 0.16), navyMat);
    tailFin.position.set(-3.25, 1.25, 0);
    chopper.add(tailFin);

    // Càng đáp
    for (const sz of [-0.62, 0.62]) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.12), whiteMat);
      skid.position.set(0.1, 0.08, sz);
      chopper.add(skid);
      for (const sx of [-0.55, 0.65]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), whiteMat);
        strut.position.set(sx, 0.25, sz);
        chopper.add(strut);
      }
    }

    // Cánh quạt chính 4 cánh + cánh quạt đuôi
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0.1, 1.56, 0);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), whiteMat);
    mainRotor.add(hub);
    const bladeA = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.06, 0.24), navyMat);
    const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 5.2), navyMat);
    mainRotor.add(bladeA, bladeB);
    chopper.add(mainRotor);

    const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.14), accentLed);
    tailRotor.position.set(-3.3, 1.35, 0.2);
    chopper.add(tailRotor);

    chopper.position.set(-12.6, 19.68, 4.4);
    this.group.add(chopper);
    this.chopper = { group: chopper, mainRotor, tailRotor };

    // 2. 4 Drone giao hàng & tuần tra Pixel bay quanh khu công nghệ
    const droneSpecs = [
      { cx: 0, cz: 4, rx: 28, rz: 20, y: 12.5, speed: 0.36, phase: 0, led: 0x22d3ee, hasPkg: true },
      { cx: 18, cz: 14, rx: 22, rz: 18, y: 15.8, speed: -0.42, phase: 1.7, led: 0x10b981, hasPkg: true },
      { cx: -14, cz: 22, rx: 20, rz: 14, y: 9.8, speed: 0.48, phase: 3.1, led: 0xf59e0b, hasPkg: false },
      { cx: 6, cz: -10, rx: 26, rz: 16, y: 22.0, speed: -0.32, phase: 4.5, led: 0xa855f7, hasPkg: false },
    ];
    const pkgMat = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.7 });

    for (const ds of droneSpecs) {
      const dg = new THREE.Group();
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), navyMat);
      dg.add(core);
      const arm1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.12), whiteMat);
      arm1.rotation.y = Math.PI / 4;
      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.12), whiteMat);
      arm2.rotation.y = -Math.PI / 4;
      dg.add(arm1, arm2);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), new THREE.MeshBasicMaterial({ color: ds.led }));
      led.position.y = 0.18;
      dg.add(led);
      if (ds.hasPkg) {
        const pkg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.46), pkgMat);
        pkg.position.y = -0.32;
        dg.add(pkg);
      }
      this.group.add(dg);
      this.drones.push({ ...ds, group: dg, led });
    }
  }

  /**
   * HƯỚNG C: Hệ thống Thời tiết Động (Cánh hoa anh đào bay & Mưa Pixel) dùng InstancedMesh siêu mượt.
   */
  _buildWeatherSystem() {
    // 140 cánh hoa anh đào hồng/trắng Pixel bay theo gió
    const cherryCount = 140;
    const cherryGeo = new THREE.BoxGeometry(0.24, 0.07, 0.24);
    const cherryMat = new THREE.MeshBasicMaterial({ color: 0xf9a8d4 });
    this.cherryMesh = new THREE.InstancedMesh(cherryGeo, cherryMat, cherryCount);
    this.cherryMesh.visible = false;
    this.cherryMesh.frustumCulled = false;
    for (let i = 0; i < cherryCount; i++) {
      this.cherryParticles.push({
        x: (Math.random() - 0.5) * 90,
        y: Math.random() * 28,
        z: (Math.random() - 0.5) * 80 + 8,
        vx: 1.6 + Math.random() * 1.4,
        vy: -(1.2 + Math.random() * 1.1),
        vz: 0.4 + Math.random() * 0.9,
        rot: Math.random() * Math.PI * 2,
      });
    }
    this.group.add(this.cherryMesh);

    // 260 hạt mưa Pixel rơi chéo sắc nét
    const rainCount = 260;
    const rainGeo = new THREE.BoxGeometry(0.06, 0.95, 0.06);
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    this.rainMesh.visible = false;
    this.rainMesh.frustumCulled = false;
    for (let i = 0; i < rainCount; i++) {
      this.rainParticles.push({
        x: (Math.random() - 0.5) * 96,
        y: Math.random() * 34,
        z: (Math.random() - 0.5) * 86 + 6,
        vy: -(24 + Math.random() * 10),
        vx: -2.8,
      });
    }
    this.group.add(this.rainMesh);

    // HƯỚNG J: 220 bông tuyết Pixel rơi nhẹ & đạo cụ Mùa Đông (2 Người tuyết + 2 Cây thông Noel mini trước sảnh)
    const snowCount = 220;
    const snowGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.snowMesh = new THREE.InstancedMesh(snowGeo, snowMat, snowCount);
    this.snowMesh.visible = false;
    this.snowMesh.frustumCulled = false;
    for (let i = 0; i < snowCount; i++) {
      this.snowParticles.push({
        x: (Math.random() - 0.5) * 96,
        y: Math.random() * 32,
        z: (Math.random() - 0.5) * 86 + 6,
        vy: -(1.8 + Math.random() * 1.4),
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.group.add(this.snowMesh);

    const winterG = new THREE.Group();
    winterG.visible = false;
    const smWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const smRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const smOrange = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const smDark = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const [sx, sz] of [[-15.8, 18.6], [-5.6, 18.6]]) {
      const sm = new THREE.Group();
      sm.position.set(sx, -0.76, sz);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), smWhite);
      b1.position.y = 0.42;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.66), smWhite);
      b2.position.y = 1.12;
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), smRed);
      scarf.position.y = 0.84;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.34), smOrange);
      nose.position.set(0, 1.12, 0.42);
      const hat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.55), smDark);
      hat.position.y = 1.56;
      sm.add(b1, b2, scarf, nose, hat);
      winterG.add(sm);
    }
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (const [tx, tz] of [[-18.2, 22.8], [-3.2, 22.8]]) {
      const xt = new THREE.Group();
      xt.position.set(tx, -0.76, tz);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 2.0), pineMat);
      t1.position.y = 0.8;
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), pineMat);
      t2.position.y = 1.9;
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.95, 0.8), pineMat);
      t3.position.y = 2.9;
      const star = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), starMat);
      star.position.y = 3.6;
      xt.add(t1, t2, t3, star);
      winterG.add(xt);
    }
    this.winterPropsGroup = winterG;
    this.group.add(winterG);
  }

  /**
   * HƯỚNG F: Vòng Quay Mặt Trời Pixel Art khổng lồ (Ferris Wheel) & Sân khấu Công viên phía Nam bờ sông.
   */
  _buildFerrisWheelAndPark() {
    const fwG = new THREE.Group();
    fwG.position.set(-48.0, -0.82, 74.0);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const ledRimMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    // Chân chữ A chịu lực
    for (const sideZ of [-1.4, 1.4]) {
      for (const tilt of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 13.4, 0.55), steelMat);
        leg.position.set(tilt * 11, 6.2, sideZ);
        leg.rotation.z = tilt;
        fwG.add(leg);
      }
    }

    // Bánh xe quay có 12 nan & 12 cabin sắc màu luôn giữ thẳng đứng
    const wheel = new THREE.Group();
    wheel.position.set(0, 12.2, 0);
    const radius = 9.2;
    const cabinColors = [0xf43f5e, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0x06b6d4];
    const hub = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 3.2), ledRimMat);
    wheel.add(hub);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 2, 0.18, 0.18), steelMat);
      spoke.rotation.z = ang;
      wheel.add(spoke);

      const rimSeg = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.28, 0.34), ledRimMat);
      rimSeg.position.set(Math.cos(ang + Math.PI / 12) * radius, Math.sin(ang + Math.PI / 12) * radius, 0);
      rimSeg.rotation.z = ang + Math.PI / 12 + Math.PI / 2;
      wheel.add(rimSeg);

      const cab = new THREE.Group();
      cab.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 1.45, 1.45),
        new THREE.MeshStandardMaterial({ color: cabinColors[i % cabinColors.length], roughness: 0.5 })
      );
      box.position.y = -0.8;
      cab.add(box);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 1.5), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      win.position.y = -0.65;
      cab.add(win);
      wheel.add(cab);
      this.ferrisCabins.push(cab);
    }
    fwG.add(wheel);
    this.ferrisWheel = wheel;
    this.group.add(fwG);

    // Sân khấu nhạc ngoài trời mini bên bờ Nam (X: 31, Z: 55)
    const stage = new THREE.Group();
    stage.position.set(31.0, -0.82, 55.0);
    const plat = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.75, 5.6), steelMat);
    plat.position.y = 0.375;
    stage.add(plat);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.32, 0.32), new THREE.MeshBasicMaterial({ color: 0xec4899 }));
    arch.position.set(0, 4.3, -2.2);
    stage.add(arch);
    for (const sx of [-4.2, 4.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.2, 0.32), steelMat);
      p.position.set(sx, 2.2, -2.2);
      stage.add(p);
    }
    this.group.add(stage);
  }

  /**
   * HƯỚNG G: 2 Khinh khí cầu Pixel, Đàn chim bay lượn, Cầu vồng Pixel & Pháo hoa Đêm.
   */
  _buildSkyLifeAndFireworks() {
    // 1. 2 Khinh khí cầu Pixel rực rỡ trôi chậm trên bầu trời
    const bSpecs = [
      { x: -34, y: 29, z: -26, col1: 0xef4444, col2: 0xfacc15, phase: 0 },
      { x: 38, y: 31, z: -18, col1: 0x06b6d4, col2: 0xa855f7, phase: 2.5 },
    ];
    for (const bs of bSpecs) {
      const bg = new THREE.Group();
      bg.position.set(bs.x, bs.y, bs.z);
      const env1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.6, 3.8), new THREE.MeshStandardMaterial({ color: bs.col1 }));
      env1.position.y = 2.4;
      const env2 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.1, 4.0), new THREE.MeshStandardMaterial({ color: bs.col2 }));
      env2.position.y = 2.4;
      const basket = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), new THREE.MeshStandardMaterial({ color: 0x92400e }));
      basket.position.y = -0.6;
      bg.add(env1, env2, basket);
      this.group.add(bg);
      this.balloons.push({ group: bg, baseX: bs.x, baseY: bs.y, baseZ: bs.z, phase: bs.phase });
    }

    // 2. Đàn 8 chim Pixel bay lượn vòng quanh đỉnh tháp
    const birdMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 8; i++) {
      const bG = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.2), birdMat);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.55), birdMat);
      wingL.position.z = -0.32;
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.55), birdMat);
      wingR.position.z = 0.32;
      bG.add(body, wingL, wingR);
      this.group.add(bG);
      this.birds.push({ group: bG, wingL, wingR, angleOffset: i * 0.26, radius: 28 + (i % 3) * 4, y: 23.5 + (i % 2) * 1.8 });
    }

    // 3. Cầu vồng Pixel vắt ngang nền trời phía Bắc-Tây
    const rbG = new THREE.Group();
    rbG.position.set(-16, 10, -58);
    const rbColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7];
    rbColors.forEach((col, cIdx) => {
      const r = 34 - cIdx * 1.1;
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.42 });
      for (let s = 0; s < 14; s++) {
        const a = (s / 13) * Math.PI;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 0.3), mat);
        seg.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.65, 0);
        seg.rotation.z = a - Math.PI / 2;
        rbG.add(seg);
      }
    });
    this.rainbowGroup = rbG;
    this.group.add(rbG);

    // 4. Pháo hoa Pixel mini trên bầu trời đêm (36 tia sáng InstancedMesh)
    const fwCount = 36;
    const fwGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const fwMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    this.fireworkMesh = new THREE.InstancedMesh(fwGeo, fwMat, fwCount);
    this.fireworkMesh.visible = false;
    this.fireworkMesh.frustumCulled = false;
    for (let i = 0; i < fwCount; i++) {
      const burstIdx = i < 18 ? 0 : 1;
      const localIdx = i % 18;
      const theta = (localIdx / 18) * Math.PI * 2;
      const elev = ((localIdx % 3) - 1) * 0.55;
      this.fireworkParticles.push({
        burstIdx,
        cx: burstIdx === 0 ? -18 : 22,
        cy: burstIdx === 0 ? 30 : 28,
        cz: burstIdx === 0 ? -36 : 42,
        dx: Math.cos(theta) * Math.cos(elev),
        dy: Math.sin(elev),
        dz: Math.sin(theta) * Math.cos(elev),
      });
    }
    this.group.add(this.fireworkMesh);
  }

  /**
   * HƯỚNG I & H: Cầu Kính Trên Không (Skybridge), Biển Hologram 3D xoay trên Mall & Trạm xe đạp công cộng.
   */
  _buildCyberDistrictProps() {
    // 1. Cầu kính trên không (Skybridge) bắc qua đường Đông (X: 28..40, Y: 10.6, Z: 10)
    const sb = new THREE.Group();
    sb.position.set(34.0, 10.6, 10.0);
    const floorM = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const glassM = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
    const ledM = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.34, 3.2), floorM);
    sb.add(deck);
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.4, 3.0), glassM);
    tunnel.position.y = 1.35;
    sb.add(tunnel);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.24, 3.3), floorM);
    roof.position.y = 2.65;
    sb.add(roof);
    for (const lz of [-1.62, 1.62]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.12, 0.1), ledM);
      strip.position.set(0, 0.05, lz);
      sb.add(strip);
    }
    for (const px of [-6.0, 6.0]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 11.4, 0.65), floorM);
      pier.position.set(px, -5.7, 0);
      sb.add(pier);
    }
    this.group.add(sb);

    // 2. Biển Hologram 3D xoay lơ lửng trên đỉnh CITY PLAZA MALL (X: 46.5, Y: 12.2, Z: 12.0)
    const holoG = new THREE.Group();
    holoG.position.set(46.5, 12.2, 12.0);
    const outerD = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.1, 0),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true })
    );
    const innerD = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 1.25, 1.25),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.8 })
    );
    holoG.add(outerD, innerD);
    this.mallHologram = holoG;
    this.group.add(holoG);

    // 3. Trạm xe đạp công cộng thông minh (NOVA Bike Sharing) cạnh quảng trường Đông (X: 21.8, Z: 23.0)
    const bikeDock = new THREE.Group();
    bikeDock.position.set(21.8, -0.76, 23.0);
    const dockBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 0.6), floorM);
    dockBar.position.y = 0.08;
    bikeDock.add(dockBar);
    const bCols = [0x10b981, 0x38bdf8, 0xf59e0b, 0xf43f5e, 0x22c55e];
    for (let i = 0; i < 5; i++) {
      const bx = -1.6 + i * 0.8;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 1.05), new THREE.MeshStandardMaterial({ color: bCols[i] }));
      frame.position.set(bx, 0.48, 0);
      bikeDock.add(frame);
    }
    this.group.add(bikeDock);
  }

  /**
   * HƯỚNG K: Chiều sâu kiến trúc chi tiết (ban công kính, bồn hoa, cục nóng điều hòa,
   * bồn nước mái, biển LED dọc hông nhà & mái hiên sọc cho các công trình xung quanh).
   */
  _buildArchitecturalDepthDetails() {
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
    const lightMetal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 });
    const glassBalc = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.55 });
    const warmWindow = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const flowerPink = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    const flowerGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });

    // 1. Cụm điều hòa HVAC, bồn nước & biển LED dọc hông cho CITY PLAZA MALL & 2 cửa hàng Đông
    const rooftopSpecs = [
      { x: 49.5, y: 9.8, z: 14.5 },
      { x: 44.5, y: 9.8, z: 9.0 },
      { x: 47.0, y: 4.9, z: -2.2 },
      { x: 47.0, y: 4.5, z: -14.2 },
    ];
    for (const r of rooftopSpecs) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.3), lightMetal);
      ac.position.set(r.x, r.y, r.z);
      ac.castShadow = true;
      this.group.add(ac);
      const fan = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.9), darkMetal);
      fan.position.set(r.x, r.y + 0.46, r.z);
      this.group.add(fan);
    }

    // Mái hiên sọc nổi trước NOVA TECH STORE & PIXEL BAKERY
    for (const [sz, colA, colB] of [[-4.0, 0x0284c7, 0xf8fafc], [-15.5, 0xd97706, 0xfef3c7]]) {
      for (let i = 0; i < 6; i++) {
        const aw = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.14, 1.05),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? colA : colB })
        );
        aw.position.set(40.15, 2.35, sz - 2.6 + i * 1.05);
        aw.rotation.z = -0.24;
        this.group.add(aw);
      }
    }

    // 2. Ban công kính có bồn hoa & cửa sổ ấm cho 3 nhà phố ven sông phía Nam (Z = 56.5)
    for (const bx of [-24, -2, 18]) {
      for (const by of [2.6, 5.2]) {
        const balcFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 1.25), lightMetal);
        balcFloor.position.set(bx, by, 51.8);
        this.group.add(balcFloor);
        const balcGlass = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.72, 0.08), glassBalc);
        balcGlass.position.set(bx, by + 0.44, 51.22);
        this.group.add(balcGlass);
        const win = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.45, 0.1), warmWindow);
        win.position.set(bx, by + 0.9, 52.22);
        this.group.add(win);
        const bush = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.34), flowerGreen);
        bush.position.set(bx - 1.8, by + 0.28, 51.45);
        this.group.add(bush);
        const bloom = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), flowerPink);
        bloom.position.set(bx - 1.8, by + 0.5, 51.45);
        this.group.add(bloom);
      }
    }

    // 3. Ban công tầng 2 & dây đèn trang trí ấm cho NOVA COFFEE góc Tây-Nam
    const cafeDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 5.8), darkMetal);
    cafeDeck.position.set(-29.5, 3.05, 19.2);
    this.group.add(cafeDeck);
    const cafeRail = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.65, 0.08), glassBalc);
    cafeRail.position.set(-29.5, 3.45, 22.05);
    this.group.add(cafeRail);
  }

  /**
   * HƯỚNG L: Chi tiết đường phố & vỉa hè chuẩn đô thị (mũi tên làn đường, hàng rào cây cắt tỉa,
   * máy bán nước phát sáng, thùng rác thông minh, trụ cứu hỏa, bảng menu & cột đèn LED cổng chính).
   */
  _buildUrbanMicroDetails() {
    const whitePaint = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const hedgeMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x16a34a, 'leaf', 3, 1),
      roughness: 0.78,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const ledCyan = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    // 1. Mũi tên sơn chỉ làn đường trên đại lộ 4 làn
    for (const ax of [-28, 4, 20]) {
      const shaft1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 0.24), whitePaint);
      shaft1.position.set(ax, -0.81, 30.8);
      const head1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.72), whitePaint);
      head1.position.set(ax + 1.1, -0.81, 30.8);
      this.group.add(shaft1, head1);

      const shaft2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 0.24), whitePaint);
      shaft2.position.set(ax, -0.81, 26.0);
      const head2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.72), whitePaint);
      head2.position.set(ax - 1.1, -0.81, 26.0);
      this.group.add(shaft2, head2);
    }

    // 2. Hàng rào cây xanh cắt tỉa (Pixel Hedges) dọc vỉa hè quảng trường & bờ sông
    const hedges = [
      { x: -20.5, z: 18.0, w: 6.4, d: 0.65 },
      { x: 1.5, z: 18.0, w: 7.2, d: 0.65 },
      { x: 17.5, z: 18.0, w: 6.8, d: 0.65 },
      { x: -25.0, z: 36.6, w: 12.0, d: 0.65 },
      { x: 10.0, z: 36.6, w: 12.0, d: 0.65 },
    ];
    for (const h of hedges) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(h.w, 0.72, h.d), hedgeMat);
      m.position.set(h.x, -0.44, h.z);
      m.castShadow = true;
      this.group.add(m);
    }

    // 3. 2 Máy bán nước tự động phát sáng (Pixel Vending Machines)
    for (const [vx, vz, col] of [[-24.2, 20.6, 0xef4444], [38.2, 16.5, 0x0284c7]]) {
      const vm = new THREE.Group();
      vm.position.set(vx, -0.76, vz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.72), new THREE.MeshStandardMaterial({ color: col }));
      body.position.y = 0.925;
      body.castShadow = true;
      vm.add(body);
      const display = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.05), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      display.position.set(0, 1.18, 0.37);
      vm.add(display);
      this.group.add(vm);
    }

    // 4. 3 Trụ cứu hỏa đỏ & 4 Thùng rác phân loại thông minh
    const hydrantRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    for (const [hx, hz] of [[-14.6, 23.2], [26.8, 23.2], [38.4, 24.5]]) {
      const hy = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), hydrantRed);
      hy.position.set(hx, -0.4, hz);
      this.group.add(hy);
    }
    const binCols = [0x10b981, 0x3b82f6, 0xf59e0b];
    for (const [bx, bz] of [[-6.8, 22.8], [4.8, 22.8], [16.5, 35.0], [-18.5, 35.0]]) {
      for (let k = 0; k < 3; k++) {
        const bin = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.34), new THREE.MeshStandardMaterial({ color: binCols[k] }));
        bin.position.set(bx + (k - 1) * 0.38, -0.45, bz);
        this.group.add(bin);
      }
    }

    // 5. 8 Cột chắn LED dẫn lối (Entrance Bollards) dọc thảm vào Sảnh Lễ Tân
    for (const bx of [-13.6, -8.0]) {
      for (const bz of [18.5, 20.0, 21.5, 22.8]) {
        const bol = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.78, 0.2), darkMat);
        bol.position.set(bx, -0.38, bz);
        this.group.add(bol);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), ledCyan);
        cap.position.set(bx, 0.05, bz);
        this.group.add(cap);
      }
    }
  }

  /**
   * HƯỚNG M: Vầng sáng hắt mặt đường dưới đèn (Ground Light Pools) & Phản chiếu neon trên mặt sông.
   */
  _buildCinematicGlowAndReflections() {
    const poolGeo = new THREE.CircleGeometry(2.3, 12);
    const poolCoords = [
      [-20, 23.4], [-14.2, 23.4], [-7.4, 23.4], [1.6, 23.4], [11.5, 23.4], [22.2, 23.4],
      [-22, 36.4], [-4, 36.4], [8, 36.4], [20, 36.4],
    ];
    for (const [px, pz] of poolCoords) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const disc = new THREE.Mesh(poolGeo, mat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(px, -0.73, pz);
      this.group.add(disc);
      this.lightPools.push(mat);
    }

    // Dải ánh sáng neon phản chiếu trên mặt sông ngay dưới cầu LED & Vòng quay Mặt trời
    const refSpecs = [
      { x: -10.8, z: 42.5, w: 5.2, d: 9.8, col: 0x22d3ee },
      { x: -36.0, z: 45.2, w: 12.0, d: 3.8, col: 0xf472b6 },
      { x: 31.0, z: 45.2, w: 8.5, d: 3.2, col: 0xa855f7 },
    ];
    for (const rf of refSpecs) {
      const rMat = new THREE.MeshBasicMaterial({
        color: rf.col,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(rf.w, rf.d), rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(rf.x, -0.86, rf.z);
      this.group.add(rMesh);
      this.waterReflections.push({ mesh: rMesh, mat: rMat, baseOpacity: 0.14 });
    }
  }

  /**
   * HƯỚNG N: Hệ sinh thái cây Pixel đa dáng (6 Cây liễu rủ ven sông, 10 Cây thông bậc thang
   * & đường mòn đá cuội công viên).
   */
  _buildDiversePixelFlora() {
    const trunkMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x78350f, 'wood', 1, 2),
      roughness: 0.85,
    });
    const willowLeaf = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x4ade80, 'leaf', 2, 2),
      roughness: 0.75,
    });
    const pineLeaf = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x166534, 'leaf', 2, 2),
      roughness: 0.8,
    });

    // 1. 6 Cây Liễu Rủ Pixel (Weeping Willows) ven bờ sông
    const willowCoords = [[-28, 36.2], [-2, 36.2], [16, 36.2], [-22, 48.8], [6, 48.8], [26, 48.8]];
    for (const [wx, wz] of willowCoords) {
      const wg = new THREE.Group();
      wg.position.set(wx, -0.78, wz);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.2, 0.42), trunkMat);
      tr.position.y = 1.1;
      wg.add(tr);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 2.6), willowLeaf);
      top.position.y = 2.6;
      wg.add(top);
      // Các dải lá liễu rủ xuống mềm mại 4 phía
      for (const [dx, dz] of [[-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) {
        const drape = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.65, 1.5), willowLeaf);
        drape.position.set(dx, 1.45, dz);
        if (dx === 0) drape.rotation.y = Math.PI / 2;
        wg.add(drape);
      }
      this.group.add(wg);
    }

    // 2. 10 Cây Thông 3 Tầng (Terraced Pine Trees) quanh công viên Tây & Bắc-Đông
    const pineCoords = [
      [-34, -14], [-38, -4], [-36, 16], [-48, 22], [-48, -18],
      [38, -22], [56, -8], [56, 22], [-44, 48], [46, 48],
    ];
    for (const [px, pz] of pineCoords) {
      const pg = new THREE.Group();
      pg.position.set(px, -0.78, pz);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.4), trunkMat);
      tr.position.y = 0.6;
      pg.add(tr);
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 2.4), pineLeaf);
      l1.position.y = 1.65;
      const l2 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 1.75), pineLeaf);
      l2.position.y = 2.8;
      const l3 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 1.05), pineLeaf);
      l3.position.y = 3.85;
      pg.add(l1, l2, l3);
      this.group.add(pg);
    }

    // 3. Đường mòn lát đá bước dạo nối quảng trường tới Hồ Cá Koi phía Tây
    const stoneStepMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
    for (let i = 0; i < 8; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.75), stoneStepMat);
      step.position.set(-24.5 - i * 1.1, -0.76, 17.5 - i * 1.35);
      this.group.add(step);
    }
  }

  /**
   * HƯỚNG O: Hoạt cảnh đời sống đô thị (Nhân viên uống cà phê bốc khói tại NOVA Coffee,
   * Người dắt cún cưng Pixel đi dạo ven sông).
   */
  _buildLivingVignettes() {
    // 1. 2 vị khách ngồi trò chuyện uống cà phê ngoài trời tại NOVA Coffee + khói cà phê bay nhẹ
    const cafeSeats = [
      { x: -31.8, z: 23.3, outfit: 0x0ea5e9 },
      { x: -27.2, z: 23.3, outfit: 0xf43f5e },
    ];
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
    for (const cs of cafeSeats) {
      const rig = createPixelCharacterSprite({
        isAgent: false,
        isSitting: true,
        skin: 0xf6d5b8,
        hairStyle: 'bob',
        hairColor: 0x1e293b,
        outfit: cs.outfit,
        pants: 0x334155,
        propTag: 'coffee',
      });
      rig.spriteRoot.position.set(cs.x, -0.76, cs.z);
      this.group.add(rig.spriteRoot);

      const puff = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), steamMat);
      puff.position.set(cs.x + 0.4, 0.15, cs.z);
      this.group.add(puff);
      this.coffeeSteamPuffs.push({ mesh: puff, baseX: cs.x + 0.4, baseZ: cs.z, phase: cs.x });
    }

    // 2. Cư dân dắt cún cưng Pixel (Corgi vàng-trắng) đi dạo dọc bờ sông phía Nam (Z = 35.4)
    const walker = createPixelCharacterSprite({
      isAgent: false,
      isSitting: false,
      skin: 0xf6d5b8,
      hairStyle: 'wavy',
      hairColor: 0x451a03,
      outfit: 0x10b981,
      pants: 0x1e293b,
    });
    walker.spriteRoot.position.set(-16, -0.75, 35.4);
    this.group.add(walker.spriteRoot);

    const dog = new THREE.Group();
    const dogFur = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.75 });
    const dogWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.32), dogFur);
    dBody.position.y = 0.28;
    const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.3), dogFur);
    dHead.position.set(0.36, 0.46, 0);
    const dChest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.28), dogWhite);
    dChest.position.set(0.24, 0.26, 0);
    dog.add(dBody, dHead, dChest);
    dog.position.set(-14.6, -0.75, 35.4);
    this.group.add(dog);

    this.dogWalker = { rig: walker, dog, x: -16, dir: 1, minX: -28, maxX: 18, z: 35.4 };
  }

  setWeatherMode(mode = 'clear') {
    const valid = ['clear', 'spring', 'autumn', 'winter', 'rain'];
    this.weatherMode = valid.includes(mode) ? mode : 'clear';

    const showPetals = this.weatherMode === 'spring' || this.weatherMode === 'autumn';
    if (this.cherryMesh) {
      this.cherryMesh.visible = showPetals;
      this.cherryMesh.material.color.setHex(this.weatherMode === 'autumn' ? 0xf97316 : 0xf9a8d4);
    }
    if (this.rainMesh) this.rainMesh.visible = this.weatherMode === 'rain';
    if (this.snowMesh) this.snowMesh.visible = this.weatherMode === 'winter';
    if (this.winterPropsGroup) this.winterPropsGroup.visible = this.weatherMode === 'winter';
    if (this.rainbowGroup) {
      this.rainbowGroup.visible = this.mode !== 'night' && (this.weatherMode === 'clear' || this.weatherMode === 'spring');
    }

    // Đổi màu tán cây toàn thành phố theo 4 Mùa (Xuân / Hạ / Thu lá vàng / Đông tuyết phủ)
    if (this.leafDarkMat && this.leafLightMat && this.cherryMat && this.cherryTopMat) {
      if (this.weatherMode === 'autumn') {
        this.leafDarkMat.color.setHex(0xea580c);
        this.leafLightMat.color.setHex(0xfacc15);
        this.cherryMat.color.setHex(0xdc2626);
        this.cherryTopMat.color.setHex(0xfb923c);
      } else if (this.weatherMode === 'winter') {
        this.leafDarkMat.color.setHex(0x64748b);
        this.leafLightMat.color.setHex(0xe2e8f0);
        this.cherryMat.color.setHex(0xcbd5e1);
        this.cherryTopMat.color.setHex(0xffffff);
      } else {
        this.leafDarkMat.color.setHex(0xffffff);
        this.leafLightMat.color.setHex(0xffffff);
        this.cherryMat.color.setHex(0xffffff);
        this.cherryTopMat.color.setHex(0xffffff);
      }
    }
  }

  /**
   * Tuyến Tàu điện trên cao (Pixel Monorail / Skytrain) chạy dọc cầu cạn phía Bắc thành phố (Z = -34, Y = 6.2).
   */
  _buildSkytrainViaduct() {
    const vz = -34;
    const vy = 6.2;
    const concreteMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x94a3b8, 'corridor', 14, 1),
      roughness: 0.78,
    });
    const railLedMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    // Dầm cầu cạn dài 165m + viền LED Cyan hiện đại
    const deck = new THREE.Mesh(new THREE.BoxGeometry(165, 0.75, 3.2), concreteMat);
    deck.position.set(0, vy, vz);
    deck.castShadow = true;
    this.group.add(deck);

    const railLed = new THREE.Mesh(new THREE.BoxGeometry(165, 0.12, 0.1), railLedMat);
    railLed.position.set(0, vy + 0.35, vz + 1.62);
    this.group.add(railLed);

    // Hàng trụ đỡ cầu cạn dọc tuyến
    for (let px = -72; px <= 72; px += 18) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, vy + 0.9, 1.4), concreteMat);
      pier.position.set(px, (vy - 0.9) / 2, vz);
      pier.castShadow = true;
      this.group.add(pier);
    }

    // Đoàn tàu điện Pixel Skytrain 3 toa mượt mà
    const train = new THREE.Group();
    train.position.set(-70, vy + 0.42, vz);
    const trainBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const trainGlassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const trainAccentMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });

    for (let c = 0; c < 3; c++) {
      const cx = (c - 1) * 7.8;
      const car = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.05, 2.3), trainBodyMat);
      car.position.set(cx, 1.05, 0);
      car.castShadow = true;
      train.add(car);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.28, 0.28, 2.36), trainAccentMat);
      stripe.position.set(cx, 0.55, 0);
      train.add(stripe);
      const win = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.72, 2.38), trainGlassMat);
      win.position.set(cx, 1.38, 0);
      train.add(win);
    }
    const headLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.42, 1.5),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    headLight.position.set(11.45, 0.85, 0);
    train.add(headLight);

    this.skytrain = train;
    this.group.add(train);

    // Nhà ga Tàu Điện Trên Cao "NOVA CENTRAL STATION" tại X = 0, Z = -34
    const station = new THREE.Group();
    station.position.set(0, vy, vz);
    const plat = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 6.2), concreteMat);
    plat.position.set(0, 0.3, 0);
    station.add(plat);
    const stGlass = new THREE.Mesh(
      new THREE.BoxGeometry(20, 3.2, 5.8),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    stGlass.position.set(0, 2.0, 0);
    station.add(stGlass);
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.36, 6.8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    stRoof.position.set(0, 3.72, 0);
    station.add(stRoof);
    const stLed = new THREE.Mesh(new THREE.BoxGeometry(22.7, 0.14, 0.12), railLedMat);
    stLed.position.set(0, 3.58, 3.42);
    station.add(stLed);
    const stSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 1.35),
      new THREE.MeshBasicMaterial({ map: makePixelBoardTexture('NOVA SKYTRAIN STATION', 'Tuyen Metro 01 · 2 Phut/Chuyen', '#06B6D4', 'noc') })
    );
    stSign.position.set(0, 4.55, 3.35);
    station.add(stSign);
    this.group.add(station);
  }

  /**
   * Công trình vệ tinh đa dạng của Thành phố Thu nhỏ (4 phía xung quanh trụ sở NOVA):
   * - Khu Thương mại phía Đông: Multi-tier City Plaza Mall, Nova Tech Store, Pixel Bakery, Tháp Kính Đông & Tháp Đồng Hồ.
   * - Khu Công viên Xanh & Năng lượng phía Tây: 3 Tuabin Gió quay đều, Hồ cá Koi + Chòi gỗ, Vườn pin mặt trời.
   * - Khu Nhà phố Ven Sông phía Nam bên kia cầu đi bộ.
   */
  _buildMetropolisBuildings() {
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xdbe3ed, 'floor', 14, 24),
      roughness: 0.82,
    });
    const darkTrim = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const cyanLed = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const warmWin = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // Nền vỉa hè khu thương mại phía Đông (X: 38..62, Z: -26..36) & phía Tây (X: -54..-28, Z: -20..26)
    const eastBlock = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 62), sidewalkMat);
    eastBlock.position.set(50, -0.84, 5);
    eastBlock.receiveShadow = true;
    this.group.add(eastBlock);

    const westBlock = new THREE.Mesh(new THREE.BoxGeometry(26, 0.12, 46), sidewalkMat);
    westBlock.position.set(-41, -0.84, 3);
    westBlock.receiveShadow = true;
    this.group.add(westBlock);

    // 1. Trung tâm thương mại đa tầng "CITY PLAZA MALL" phía Đông (X: 46, Z: 12)
    const mall = new THREE.Group();
    mall.position.set(46.5, -0.78, 12.0);
    const mallWall = new THREE.Mesh(
      new THREE.BoxGeometry(12.5, 6.4, 15.0),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xdbeafe, 'wall', 5, 3), roughness: 0.78 })
    );
    mallWall.position.y = 3.2;
    mallWall.castShadow = true;
    mall.add(mallWall);
    // Tầng giật cấp thứ 2 trên mái Mall
    const mallUpper = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 3.4, 10.6),
      new THREE.MeshStandardMaterial({ map: makePixelTileTexture(0xbfdbfe, 'wall', 4, 2), roughness: 0.75 })
    );
    mallUpper.position.set(0.6, 8.1, 0);
    mallUpper.castShadow = true;
    mall.add(mallUpper);
    const mallLed = new THREE.Mesh(new THREE.BoxGeometry(12.7, 0.14, 15.2), cyanLed);
    mallLed.position.y = 6.42;
    mall.add(mallLed);
    const mallGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 4.6, 11.4),
      new THREE.MeshBasicMaterial({ map: makePixelTileTexture(0x93c5fd, 'glass', 4, 2), transparent: true, opacity: 0.78 })
    );
    mallGlass.position.set(-6.3, 2.6, 0);
    mall.add(mallGlass);
    const mallSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 1.65),
      new THREE.MeshBasicMaterial({
        map: makePixelBoardTexture('CITY PLAZA MALL', 'Retail · Dining · Cinema', '#3B82F6', 'bars'),
      })
    );
    mallSign.rotation.y = -Math.PI / 2;
    mallSign.position.set(-4.06, 8.6, 0);
    mall.add(mallSign);
    this.group.add(mall);

    // 1b. Phố Cửa Hàng Boutique phía Đông: NOVA TECH STORE (Z = -4) & PIXEL BAKERY (Z = -16)
    const shops = [
      { x: 45.5, z: -4.0, w: 9.5, h: 4.8, d: 8.8, col: 0xe0f2fe, roofCol: 0x0284c7, title: 'NOVA TECH STORE', sub: 'AI Devices · Robotics' },
      { x: 45.5, z: -15.5, w: 9.5, h: 4.4, d: 8.6, col: 0xfef3c7, roofCol: 0xd97706, title: 'PIXEL BAKERY', sub: 'Artisan Bread · Tea' },
    ];
    for (const sh of shops) {
      const sg = new THREE.Group();
      sg.position.set(sh.x, -0.78, sh.z);
      const sb = new THREE.Mesh(
        new THREE.BoxGeometry(sh.w, sh.h, sh.d),
        new THREE.MeshStandardMaterial({ map: makePixelTileTexture(sh.col, 'wall', 4, 2), roughness: 0.75 })
      );
      sb.position.y = sh.h / 2;
      sb.castShadow = true;
      sg.add(sb);
      const sr = new THREE.Mesh(new THREE.BoxGeometry(sh.w + 0.5, 0.5, sh.d + 0.5), new THREE.MeshStandardMaterial({ color: sh.roofCol }));
      sr.position.y = sh.h + 0.25;
      sg.add(sr);
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, sh.d - 2.2), warmWin);
      sw.position.set(-sh.w / 2 - 0.04, 1.5, 0);
      sg.add(sw);
      const ss = new THREE.Mesh(
        new THREE.PlaneGeometry(5.4, 1.15),
        new THREE.MeshBasicMaterial({ map: makePixelBoardTexture(sh.title, sh.sub, '#0EA5E9', 'tickets') })
      );
      ss.rotation.y = -Math.PI / 2;
      ss.position.set(-sh.w / 2 - 0.08, sh.h - 0.75, 0);
      sg.add(ss);
      this.group.add(sg);
    }

    // 2. Tháp Đồng Hồ Đô Thị Pixel (Clock Tower) tại góc ngã tư Đông-Nam (X: 43.0, Z: 35.5)
    const ct = new THREE.Group();
    ct.position.set(43.0, -0.78, 35.5);
    const ctBrick = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xcbd5e1, 'wall', 2, 5),
      roughness: 0.75,
    });
    const ctDark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.6, 11.2, 3.6), ctBrick);
    shaft.position.y = 5.6;
    shaft.castShadow = true;
    ct.add(shaft);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.75, 4.2), ctDark);
    cap.position.y = 11.5;
    ct.add(cap);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.5, 4), ctDark);
    spire.position.y = 13.55;
    spire.rotation.y = Math.PI / 4;
    ct.add(spire);
    const clockTex = makePixelClockTexture();
    const clockMat = new THREE.MeshBasicMaterial({ map: clockTex });
    for (const [cx, cz, ry] of [[0, 1.84, 0], [0, -1.84, Math.PI], [-1.84, 0, -Math.PI / 2], [1.84, 0, Math.PI / 2]]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), clockMat);
      face.position.set(cx, 9.2, cz);
      face.rotation.y = ry;
      ct.add(face);
    }
    this.group.add(ct);

    // 3. Khu Công Viên Năng Lượng Xanh phía Tây: 3 Tuabin Gió Pixel quay đều (X: -41..-47)
    const turbineWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    for (const [wx, wz, phase] of [[-42, -10, 0], [-45, 2, 2.1], [-42, 14, 4.2]]) {
      const tg = new THREE.Group();
      tg.position.set(wx, -0.78, wz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), darkTrim);
      base.position.y = 0.3;
      tg.add(base);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.52, 12.5, 0.52), turbineWhite);
      tower.position.y = 6.5;
      tower.castShadow = true;
      tg.add(tower);
      const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.7), turbineWhite);
      nacelle.position.set(0.3, 12.8, 0);
      tg.add(nacelle);
      const rotor = new THREE.Group();
      rotor.position.set(0.95, 12.8, 0);
      for (let b = 0; b < 3; b++) {
        const bladeWrap = new THREE.Group();
        bladeWrap.rotation.x = (b / 3) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.4, 0.34), turbineWhite);
        blade.position.y = 2.2;
        bladeWrap.add(blade);
        rotor.add(bladeWrap);
      }
      tg.add(rotor);
      this.group.add(tg);
      this.windTurbines.push({ rotor, speed: 1.85, phase });
    }

    // 4. Hồ Cá Koi & Chòi Gỗ Công Viên phía Tây (X: -33.5, Z: 6.5)
    const koiPark = new THREE.Group();
    koiPark.position.set(-33.5, -0.76, 6.5);
    const pondRim = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.34, 9.2), ctBrick);
    pondRim.position.y = 0.17;
    koiPark.add(pondRim);
    const pondWater = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.08, 8.2),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.85 })
    );
    pondWater.position.y = 0.32;
    koiPark.add(pondWater);
    // Cầu gỗ cong nhỏ bắc qua hồ Koi
    const koiBridge = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.16, 1.5),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 })
    );
    koiBridge.position.set(0, 0.56, 0);
    koiPark.add(koiBridge);
    // 3 chú cá Koi cam-trắng Pixel bơi vòng trong hồ
    for (let k = 0; k < 3; k++) {
      const fish = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.12, 0.18),
        new THREE.MeshBasicMaterial({ color: k === 1 ? 0xf8fafc : 0xf97316 })
      );
      koiPark.add(fish);
      this.koiFish.push({ mesh: fish, phase: k * 2.1, r: 1.6 + k * 0.45 });
    }
    this.group.add(koiPark);

    // 5. Dãy Nhà Phố Công Nghệ Ven Sông phía Nam (bên kia cầu đi bộ, Z = 55.5)
    const southBuildings = [
      { x: -24, w: 11, h: 7.5, d: 8.5, col: 0xfce7f3, trim: 0xec4899 },
      { x: -2, w: 12, h: 9.2, d: 9.0, col: 0xe0f2fe, trim: 0x06b6d4 },
      { x: 18, w: 11, h: 8.0, d: 8.5, col: 0xdcfce7, trim: 0x10b981 },
    ];
    for (const sb of southBuildings) {
      const bg = new THREE.Group();
      bg.position.set(sb.x, -0.82, 56.5);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(sb.w, sb.h, sb.d),
        new THREE.MeshStandardMaterial({ map: makePixelTileTexture(sb.col, 'wall', 4, 3), roughness: 0.78 })
      );
      body.position.y = sb.h / 2;
      body.castShadow = true;
      bg.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(sb.w + 0.3, 0.28, sb.d + 0.3), new THREE.MeshBasicMaterial({ color: sb.trim }));
      band.position.y = sb.h - 0.4;
      bg.add(band);
      const topBox = new THREE.Mesh(new THREE.BoxGeometry(sb.w * 0.6, 2.2, sb.d * 0.6), darkTrim);
      topBox.position.y = sb.h + 1.1;
      bg.add(topBox);
      this.group.add(bg);
    }
  }

  /**
   * 22 cư dân & nhân viên Pixel Art (cầm cà phê, shipper, người dạo phố, chờ xe buýt) đi lại quanh quảng trường & vỉa hè.
   */
  _buildWalkingPedestrians() {
    const outfits = [0x3b82f6, 0x10b981, 0xf43f5e, 0x8b5cf6, 0xf59e0b, 0x0ea5e9, 0x334155];
    const hairs = ['sidepart', 'bob', 'bun', 'shortfade', 'wavy', 'cap'];
    const props = ['coffee', 'box', 'tablet', 'clipboard', null];

    const routes = [
      [[-24, -0.75, 22.2], [22, -0.75, 22.2]],
      [[20, -0.75, 23.2], [-22, -0.75, 23.2]],
      [[-28, -0.75, 23.6], [-8, -0.75, 23.6]],
      [[-10.8, -0.75, 18.2], [-10.8, -0.75, 34.5]],
      [[-12.0, -0.75, 34.5], [-12.0, -0.75, 18.2]],
      [[-28, -0.75, 34.5], [28, -0.75, 34.5]],
      [[26, -0.75, 35.0], [-26, -0.75, 35.0]],
      [[28.2, -0.75, 18.0], [28.2, -0.75, -18.0]],
      [[29.0, -0.75, -16.0], [29.0, -0.75, 18.0]],
      [[-24.5, -0.75, 14.0], [-24.5, -0.75, 22.0]],
      [[-4.5, -0.75, 22.8], [3.0, -0.75, 22.8]],
      [[6.5, -0.75, 18.8], [16.0, -0.75, 18.8]],
      [[-20.0, -0.75, 20.5], [-13.5, -0.75, 20.5]],
      [[-27.0, -0.75, 22.8], [-22.0, -0.75, 22.8]],
      // 8 cư dân bổ sung quanh quảng trường, trạm xe buýt, NOVA Coffee & công viên phía Nam (tránh hồ đài phun nước)
      [[-21.5, -0.75, 23.4], [-17.5, -0.75, 23.4]],
      [[-24.0, -0.75, 22.5], [-12.0, -0.75, 22.5]],
      [[8.0, -0.75, 23.4], [24.0, -0.75, 23.4]],
      [[-18.0, -0.75, 34.8], [14.0, -0.75, 34.8]],
      [[38.5, -0.75, 4.0], [38.5, -0.75, 21.0]],
      [[38.8, -0.75, 20.0], [38.8, -0.75, 5.0]],
      [[-30.0, -0.75, 24.0], [-24.0, -0.75, 24.0]],
      [[8.5, -0.75, 17.5], [16.5, -0.75, 17.5]],
    ];

    routes.forEach((r, i) => {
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
      const startT = (i * 0.27) % 1;
      const sx = r[0][0] + (r[1][0] - r[0][0]) * startT;
      const sz = r[0][2] + (r[1][2] - r[0][2]) * startT;
      rig.spriteRoot.position.set(sx, -0.75, sz);
      this.group.add(rig.spriteRoot);
      this.pedestrians.push({
        rig,
        a: r[0],
        b: r[1],
        toB: i % 2 === 0,
        speed: 1.45 + (i % 4) * 0.25,
        phase: i * 0.37,
        facingRight: true,
      });
    });
  }

  /**
   * Hàng cây xanh Voxel ngoài trời dùng InstancedMesh (3 draw calls cho toàn bộ cây).
   */
  _buildInstancedTrees() {
    const positions = [
      // Viền Bắc
      [-26, -21], [-18, -21], [-10, -21], [0, -21], [10, -21], [18, -21], [26, -21],
      // Viền Tây
      [-27, -14], [-27, -6], [-27, 2], [-27, 10], [-27, 18],
      // Viền Đông
      [27, -14], [27, -6], [27, 2], [27, 10], [27, 18],
      // Viền cổng trước & bên kia đường (tránh hoàn toàn vùng Trạm xe buýt X=-19.8, Z=23.0)
      [-14.2, 19.5], [-3.8, 22.8], [24.5, 22.8],
      [-24, 33], [-12, 33], [0, 33], [12, 33], [24, 33],
    ];

    const trunkGeo = new THREE.BoxGeometry(0.46, 1.5, 0.46);
    const crown1Geo = new THREE.BoxGeometry(2.1, 1.75, 2.1);
    const crown2Geo = new THREE.BoxGeometry(1.4, 1.2, 1.4);

    const trunkMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x854d0e, 'wood', 1, 2),
      roughness: 0.85,
    });
    const leafDarkMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x15803d, 'leaf', 2, 2),
      roughness: 0.78,
    });
    const leafLightMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0x22c55e, 'leaf', 2, 2),
      roughness: 0.75,
    });
    this.leafDarkMat = leafDarkMat;
    this.leafLightMat = leafLightMat;

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, positions.length);
    const crowns1 = new THREE.InstancedMesh(crown1Geo, leafDarkMat, positions.length);
    const crowns2 = new THREE.InstancedMesh(crown2Geo, leafLightMat, positions.length);
    trunks.castShadow = true;
    crowns1.castShadow = true;

    const dummy = new THREE.Object3D();
    positions.forEach(([x, z], i) => {
      const s = 0.88 + (i % 3) * 0.14;
      dummy.position.set(x, -0.82 + 0.75 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, -0.82 + 2.15 * s, z);
      dummy.updateMatrix();
      crowns1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + 0.22, -0.82 + 3.25 * s, z - 0.15);
      dummy.updateMatrix();
      crowns2.setMatrixAt(i, dummy.matrix);
    });

    // Hàng cây anh đào hồng (Cherry Blossom) điểm xuyết dọc quảng trường & công viên trung tâm
    const cherryCoords = [
      [-15.0, 20.2], [-5.2, 20.2], [6.2, 20.2], [-22.0, 35.5], [-6.0, 35.5], [10.0, 35.5], [24.0, 35.5],
    ];
    const cherryMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xf9a8d4, 'leaf', 2, 2),
      roughness: 0.78,
    });
    const cherryTopMat = new THREE.MeshStandardMaterial({
      map: makePixelTileTexture(0xfce7f3, 'leaf', 2, 2),
      roughness: 0.75,
    });
    this.cherryMat = cherryMat;
    this.cherryTopMat = cherryTopMat;
    const cTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, cherryCoords.length);
    const cCrowns1 = new THREE.InstancedMesh(crown1Geo, cherryMat, cherryCoords.length);
    const cCrowns2 = new THREE.InstancedMesh(crown2Geo, cherryTopMat, cherryCoords.length);
    cherryCoords.forEach(([x, z], i) => {
      const s = 0.92 + (i % 2) * 0.14;
      dummy.position.set(x, -0.82 + 0.75 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      cTrunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, -0.82 + 2.15 * s, z);
      dummy.updateMatrix();
      cCrowns1.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x - 0.18, -0.82 + 3.2 * s, z + 0.12);
      dummy.updateMatrix();
      cCrowns2.setMatrixAt(i, dummy.matrix);
    });

    this.group.add(trunks, crowns1, crowns2, cTrunks, cCrowns1, cCrowns2);
  }

  /**
   * Đèn đường Pixel Art dọc lối đi và mặt tiền dùng InstancedMesh.
   */
  _buildInstancedStreetLamps() {
    const lampCoords = [
      [-20, 23.4], [-14.2, 23.4], [-7.4, 23.4], [1.6, 23.4], [11.5, 23.4], [22.2, 23.4],
      [-26.5, -17], [-26.5, 6], [26.5, -17], [26.5, 6],
    ];

    const poleGeo = new THREE.BoxGeometry(0.18, 3.6, 0.18);
    const headGeo = new THREE.BoxGeometry(0.46, 0.42, 0.46);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    this.lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCoords.length);
    const heads = new THREE.InstancedMesh(headGeo, this.lampGlowMat, lampCoords.length);

    const dummy = new THREE.Object3D();
    lampCoords.forEach(([x, z], i) => {
      dummy.position.set(x, -0.76 + 1.8, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, -0.76 + 3.7, z);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
    });

    this.group.add(poles, heads);
  }

  /**
   * Các tòa cao ốc công nghệ lân cận (Background Skyline) dùng InstancedMesh
   * đặt ở vòng ngoài phía Bắc và phía Tây để không bao giờ che tầm nhìn Camera.
   */
  _buildInstancedSkyline() {
    const towers = [
      // Phía Bắc (sau lưng văn phòng chính)
      { x: -46, z: -48, w: 12, h: 24, d: 12 },
      { x: -30, z: -52, w: 14, h: 30, d: 12 },
      { x: -12, z: -54, w: 15, h: 22, d: 13 },
      { x: 6, z: -52, w: 13, h: 28, d: 12 },
      { x: 24, z: -50, w: 14, h: 25, d: 12 },
      { x: 42, z: -46, w: 12, h: 20, d: 12 },
      // Phía Tây
      { x: -50, z: -30, w: 12, h: 22, d: 13 },
      { x: -52, z: -12, w: 13, h: 18, d: 14 },
      { x: -50, z: 8, w: 12, h: 16, d: 12 },
      { x: -48, z: 26, w: 12, h: 14, d: 12 },
      // Phía Đông-Bắc xa (tránh che góc nhìn Isometric [30, 26, 30])
      { x: 54, z: -32, w: 12, h: 22, d: 13 },
      { x: 58, z: -14, w: 12, h: 16, d: 12 },
    ];

    this.facadeMat = new THREE.MeshStandardMaterial({
      map: makePixelFacadeTexture('day'),
      roughness: 0.72,
      metalness: 0.12,
    });
    this.roofLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
    const trimGeo = new THREE.BoxGeometry(1.03, 0.35, 1.03);
    const spireGeo = new THREE.BoxGeometry(0.18, 4.8, 0.18);

    const bodies = new THREE.InstancedMesh(bodyGeo, this.facadeMat, towers.length);
    const upperTiers = new THREE.InstancedMesh(bodyGeo, this.facadeMat, towers.length);
    const trims = new THREE.InstancedMesh(trimGeo, this.roofLedMat, towers.length);
    const spires = new THREE.InstancedMesh(spireGeo, this.roofLedMat, towers.length);

    // Vòng cao ốc đô thị mở rộng ở xa (InstancedMesh tối ưu FPS cho góc quay toàn cảnh)
    const outerRing = [
      [-98, -75, 14, 42, 14], [-68, -95, 12, 36, 12], [-25, -105, 16, 48, 14],
      [25, -102, 14, 44, 14], [72, -92, 15, 50, 15], [105, -62, 13, 38, 13],
      [112, -12, 16, 52, 14], [108, 45, 14, 40, 14], [86, 88, 15, 45, 14],
      [-105, -20, 14, 44, 14], [-102, 38, 13, 38, 13], [-82, 85, 15, 46, 14],
      [-35, 118, 14, 34, 12], [45, 116, 14, 36, 12],
    ];
    const outerInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.25 }),
      outerRing.length
    );
    const dummyOuter = new THREE.Object3D();
    outerRing.forEach(([ox, oz, ow, oh, od], idx) => {
      dummyOuter.position.set(ox, oh / 2 - 0.85, oz);
      dummyOuter.scale.set(ow, oh, od);
      dummyOuter.updateMatrix();
      outerInst.setMatrixAt(idx, dummyOuter.matrix);
    });
    this.group.add(outerInst);

    const dummy = new THREE.Object3D();
    towers.forEach((tw, i) => {
      dummy.position.set(tw.x, -0.9 + tw.h / 2, tw.z);
      dummy.scale.set(tw.w, tw.h, tw.d);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      // Tầng giật cấp trên đỉnh mỗi tòa cao ốc tạo đường chân trời đa tầng sắc nét
      const topH = 4 + (i % 3) * 2.5;
      dummy.position.set(tw.x, -0.9 + tw.h + topH / 2, tw.z);
      dummy.scale.set(tw.w * 0.64, topH, tw.d * 0.64);
      dummy.updateMatrix();
      upperTiers.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tw.x, -0.9 + tw.h + 0.18, tw.z);
      dummy.scale.set(tw.w, 1, tw.d);
      dummy.updateMatrix();
      trims.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tw.x, -0.9 + tw.h + topH + 2.4, tw.z);
      dummy.scale.set(1, i % 2 === 0 ? 1 : 0.45, 1);
      dummy.updateMatrix();
      spires.setMatrixAt(i, dummy.matrix);
    });

    this.group.add(bodies, upperTiers, trims, spires);
  }

  setAtmosphereMode(mode = 'day') {
    this.mode = mode === 'night' ? 'night' : mode === 'sunset' ? 'sunset' : 'day';
    this.europeanDiorama?.setAtmosphereMode(this.mode);
    if (this.skyMat) {
      this.skyMat.map = makePixelSkyTexture(this.mode);
      this.skyMat.needsUpdate = true;
    }
    if (this.facadeMat) {
      this.facadeMat.map = makePixelFacadeTexture(this.mode);
      this.facadeMat.needsUpdate = true;
    }
    if (this.cloudMat) {
      this.cloudMat.color.setHex(this.mode === 'night' ? 0x334155 : this.mode === 'sunset' ? 0xfde68a : 0xffffff);
      this.cloudMat.opacity = this.mode === 'night' ? 0.36 : 0.94;
    }
    if (this.cloudUnderMat) {
      this.cloudUnderMat.color.setHex(this.mode === 'night' ? 0x0f172a : this.mode === 'sunset' ? 0xfb7185 : 0xdbeafe);
      this.cloudUnderMat.opacity = this.mode === 'night' ? 0.3 : 0.88;
    }
    if (this.shootingStars) {
      for (const s of this.shootingStars) s.mesh.visible = this.mode === 'night';
    }
    if (this.lampGlowMat) {
      this.lampGlowMat.color.setHex(
        this.mode === 'night' ? 0xfef08a : this.mode === 'sunset' ? 0xfde047 : 0xe0f2fe
      );
    }
    if (this.roofLedMat) {
      this.roofLedMat.color.setHex(
        this.mode === 'night' ? 0x22d3ee : this.mode === 'sunset' ? 0xfb923c : 0x38bdf8
      );
    }
    if (this.rainbowGroup) {
      this.rainbowGroup.visible = this.mode !== 'night' && (this.weatherMode === 'clear' || this.weatherMode === 'spring');
    }
    if (this.fireworkMesh) {
      this.fireworkMesh.visible = this.mode === 'night';
    }
    for (const bm of this.headlightBeams) {
      bm.material.opacity = this.mode === 'night' ? 0.55 : this.mode === 'sunset' ? 0.22 : 0.0;
    }
    for (const lp of this.lightPools) {
      lp.opacity = this.mode === 'night' ? 0.36 : this.mode === 'sunset' ? 0.16 : 0.0;
    }
    for (const rf of this.waterReflections) {
      rf.baseOpacity = this.mode === 'night' ? 0.46 : this.mode === 'sunset' ? 0.28 : 0.14;
      rf.mat.opacity = rf.baseOpacity;
    }
  }

  update(dt = 0.016) {
    this._elapsed += dt;
    const t = this._elapsed;

    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 165) {
        c.group.position.x = -165;
      }
    }
    if (this.shootingStars && this.mode === 'night') {
      for (const s of this.shootingStars) {
        const cyc = (t + s.phase) % 9.0;
        if (cyc < 1.35) {
          s.mesh.visible = true;
          const u = cyc / 1.35;
          s.mesh.position.set(-90 + u * 180, 92 - u * 44, s.z);
        } else {
          s.mesh.visible = false;
        }
      }
    }

    // HƯỚNG H: Chu kỳ đèn giao thông & phương tiện tự động dừng trước vạch kẻ đường khi Đèn Đỏ!
    const sigPhase = Math.floor(t / 4) % 3; // 0 = Đỏ, 1 = Vàng, 2 = Xanh
    const isRedLight = sigPhase === 0;
    for (const v of this.movingVehicles) {
      const blockedAhead = this.movingVehicles.some((other) => {
        if (other === v || other.axis !== v.axis || Math.abs(other.lane - v.lane) > 0.6 || other.dir !== v.dir) return false;
        const delta = v.axis === 'x'
          ? (other.mesh.position.x - v.mesh.position.x) * v.dir
          : (other.mesh.position.z - v.mesh.position.z) * v.dir;
        return delta > 0 && delta < 9.5;
      });
      if (blockedAhead) continue;
      if (v.axis === 'x') {
        const px = v.mesh.position.x;
        const stopEast = isRedLight && v.dir > 0 && px > -19.5 && px < -14.8;
        const stopWest = isRedLight && v.dir < 0 && px < -2.2 && px > -6.8;
        if (!stopEast && !stopWest) {
          v.mesh.position.x += v.dir * v.speed * dt;
          if (v.dir > 0 && v.mesh.position.x > v.max) v.mesh.position.x = v.min;
          if (v.dir < 0 && v.mesh.position.x < v.min) v.mesh.position.x = v.max;
        }
      } else {
        v.mesh.position.z += v.dir * v.speed * dt;
        if (v.dir > 0 && v.mesh.position.z > v.max) v.mesh.position.z = v.min;
        if (v.dir < 0 && v.mesh.position.z < v.min) v.mesh.position.z = v.max;
      }
    }

    // Chuyển động 14 người đi bộ Pixel trên vỉa hè & quảng trường
    if (this.officeScene?.camera) {
      this._camRight.set(1, 0, 0).applyQuaternion(this.officeScene.camera.quaternion);
      this._camRight.y = 0;
      this._camRight.normalize();
    } else {
      this._camRight.set(1, 0, 0);
    }

    for (const p of this.pedestrians) {
      const target = p.toB ? p.b : p.a;
      const dx = target[0] - p.rig.spriteRoot.position.x;
      const dz = target[2] - p.rig.spriteRoot.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.15) {
        const step = Math.min(p.speed * dt, dist);
        p.rig.spriteRoot.position.x += (dx / dist) * step;
        p.rig.spriteRoot.position.z += (dz / dist) * step;
        const dot = dx * this._camRight.x + dz * this._camRight.z;
        if (dot < -0.04) p.facingRight = false;
        else if (dot > 0.04) p.facingRight = true;
      } else {
        p.toB = !p.toB;
      }
      p.rig.updateFrame('walk', t + p.phase, p.facingRight);
    }

    // Hiệu ứng tia nước parabol mượt mà tại đài phun nước + xoay tượng công nghệ + Tàu điện Skytrain
    for (const d of this.fountainDrops) {
      const cycle = (t * 1.35 + d.phase) % 1;
      const radius = 0.2 + cycle * 1.35;
      const arc = 4 * cycle * (1 - cycle);
      const height = 1.38 + arc * 1.15 - cycle * 0.62;
      d.mesh.position.set(Math.cos(d.angle) * radius, height, Math.sin(d.angle) * radius);
      d.mesh.scale.setScalar(0.75 + arc * 0.45);
    }
    if (this.techSculpture) {
      this.techSculpture.rotation.y = t * 1.1;
      this.techSculpture.rotation.x = Math.sin(t * 0.8) * 0.25;
    }
    // HƯỚNG O: Tàu điện Skytrain giảm tốc & dừng đón khách 3.2 giây tại Ga NOVA (X = 0)
    if (this.skytrain) {
      const sx = this.skytrain.position.x;
      if (this._skytrainStopTimer > 0) {
        this._skytrainStopTimer -= dt;
      } else if (!this._skytrainStoppedThisPass && Math.abs(sx) < 0.8) {
        this._skytrainStopTimer = 3.2;
        this._skytrainStoppedThisPass = true;
      } else {
        const distStation = Math.abs(sx);
        const speedFactor = !this._skytrainStoppedThisPass && distStation < 14 ? Math.max(0.22, distStation / 14) : 1.0;
        this.skytrain.position.x += 13.5 * speedFactor * dt;
        if (this.skytrain.position.x > 82) {
          this.skytrain.position.x = -82;
          this._skytrainStoppedThisPass = false;
        }
      }
    }

    // HƯỚNG M & O: Nhấp nháy phản chiếu mặt sông, hơi cà phê, dắt cún cưng & đổi slide biển LED
    for (let i = 0; i < this.waterReflections.length; i++) {
      const rf = this.waterReflections[i];
      rf.mat.opacity = rf.baseOpacity * (0.78 + Math.sin(t * 3.2 + i) * 0.22);
    }
    for (const puff of this.coffeeSteamPuffs) {
      const c = (t * 0.7 + Math.abs(puff.phase)) % 1;
      puff.mesh.position.set(puff.baseX + Math.sin(t * 2 + puff.phase) * 0.12, -0.15 + c * 1.1, puff.baseZ);
      const sc = 0.6 + c * 0.9;
      puff.mesh.scale.set(sc, sc, sc);
    }
    if (this.dogWalker) {
      const dw = this.dogWalker;
      dw.x += dw.dir * 1.55 * dt;
      if (dw.x > dw.maxX) dw.dir = -1;
      if (dw.x < dw.minX) dw.dir = 1;
      dw.rig.spriteRoot.position.set(dw.x, -0.75, dw.z);
      dw.rig.updateFrame('walk', t, dw.dir > 0);
      dw.dog.position.set(dw.x + dw.dir * 1.25, -0.75 + Math.abs(Math.sin(t * 9)) * 0.14, dw.z);
      dw.dog.rotation.y = dw.dir > 0 ? 0 : Math.PI;
    }
    if (this.billboardScreen && this.billboardSlides.length > 0) {
      const nextSlide = Math.floor(t / 4.5) % this.billboardSlides.length;
      if (nextSlide !== this.billboardSlideIdx) {
        this.billboardSlideIdx = nextSlide;
        this.billboardScreen.material.map = this.billboardSlides[nextSlide];
        this.billboardScreen.material.needsUpdate = true;
      }
    }

    // Cập nhật màu đèn giao thông theo sigPhase
    for (const tl of this.trafficLights) {
      tl.redMat.color.setHex(sigPhase === 0 ? 0xef4444 : 0x334155);
      tl.yelMat.color.setHex(sigPhase === 1 ? 0xfacc15 : 0x334155);
      tl.grnMat.color.setHex(sigPhase === 2 ? 0x22c55e : 0x334155);
    }

    // HƯỚNG A: Gợn sóng sông & thuyền Pixel trôi mượt
    if (this.waterSurface?.material?.map) {
      this.waterSurface.material.map.offset.x = (t * 0.14) % 1;
    }
    for (const b of this.boats) {
      b.mesh.position.x += b.dir * b.speed * dt;
      if (b.dir > 0 && b.mesh.position.x > b.max) b.mesh.position.x = b.min;
      if (b.dir < 0 && b.mesh.position.x < b.min) b.mesh.position.x = b.max;
      b.mesh.position.y = b.baseY + Math.sin(t * 2.6 + b.phase) * 0.05;
    }

    // Trực thăng NOVA Exec Chopper cất/hạ cánh tại Sân bay NOVA Skyport (88, 1.2, -78) — không đáp lên mái kính HQ
    if (this.chopper) {
      const { group, mainRotor, tailRotor } = this.chopper;
      const hx = 88;
      const hy = 1.2;
      const hz = -78;
      const period = 28;
      const u = t % period;
      let rotorSpeed = 4.5;

      if (u < 4.5) {
        // Đỗ trên bãi H khởi động cánh quạt
        group.position.set(hx, hy, hz);
        group.rotation.set(0, 0.35, 0);
        rotorSpeed = 6 + u * 2.8;
      } else if (u < 8.5) {
        // Cất cánh thẳng đứng lên độ cao 27.5m
        const p = (u - 4.5) / 4.0;
        const ease = 1 - Math.pow(1 - p, 2);
        group.position.set(hx, hy + ease * 8.0, hz);
        group.rotation.set(0, 0.35 + ease * 0.4, -0.08 * ease);
        rotorSpeed = 20;
      } else if (u < 22.5) {
        // Bay vòng rộng quanh trụ sở & thành phố thu nhỏ
        const p = (u - 8.5) / 14.0;
        const ang = p * Math.PI * 2;
        const cx = hx + Math.sin(ang) * 32;
        const cz = hz + (1 - Math.cos(ang)) * 22;
        const cy = hy + 8.0 + Math.sin(ang * 2) * 1.4;
        const dx = Math.cos(ang) * 32;
        const dz = Math.sin(ang) * 22;
        group.position.set(cx, cy, cz);
        group.rotation.set(0, Math.atan2(-dz, dx), -0.14);
        rotorSpeed = 22;
      } else if (u < 26.5) {
        // Hạ cánh êm ái về đúng tâm bãi H
        const p = (u - 22.5) / 4.0;
        const ease = p * p;
        group.position.set(hx, hy + (1 - ease) * 8.0, hz);
        group.rotation.set(0, 0.35, 0);
        rotorSpeed = 16 - p * 8;
      } else {
        // Nghỉ trên bãi H
        group.position.set(hx, hy, hz);
        group.rotation.set(0, 0.35, 0);
        rotorSpeed = 5;
      }
      mainRotor.rotation.y += rotorSpeed * dt;
      tailRotor.rotation.x += rotorSpeed * 1.4 * dt;
    }

    // 4 Drone giao hàng & tuần tra bay quanh thành phố
    for (const d of this.drones) {
      const a = t * d.speed + d.phase;
      const nx = d.cx + Math.cos(a) * d.rx;
      const nz = d.cz + Math.sin(a) * d.rz;
      const ny = d.y + Math.sin(t * 2.2 + d.phase) * 0.65;
      d.group.position.set(nx, ny, nz);
      d.group.rotation.y = -a;
      d.led.visible = Math.sin(t * 8 + d.phase) > -0.3;
    }

    // 3 Tuabin gió quay đều & 3 cá Koi bơi vòng trong hồ công viên phía Tây
    for (const wt of this.windTurbines) {
      wt.rotor.rotation.x = t * wt.speed + wt.phase;
    }
    for (const kf of this.koiFish) {
      const a = t * 0.9 + kf.phase;
      kf.mesh.position.set(Math.cos(a) * kf.r, 0.38, Math.sin(a) * (kf.r + 1.1));
      kf.mesh.rotation.y = -a;
    }

    // HƯỚNG F, G, I, J: Vòng quay Mặt trời, Khinh khí cầu, Đàn chim, Hologram, Pháo hoa đêm & Thời tiết 4 mùa
    if (this.ferrisWheel) {
      this.ferrisWheel.rotation.z = t * 0.24;
      for (const cab of this.ferrisCabins) {
        cab.rotation.z = -this.ferrisWheel.rotation.z;
      }
    }
    for (const bl of this.balloons) {
      bl.group.position.y = bl.baseY + Math.sin(t * 0.65 + bl.phase) * 1.4;
      bl.group.position.x = bl.baseX + Math.sin(t * 0.18 + bl.phase) * 6.5;
    }
    for (const bd of this.birds) {
      const a = t * 0.42 + bd.angleOffset;
      bd.group.position.set(Math.cos(a) * bd.radius, bd.y + Math.sin(t * 1.8 + bd.angleOffset) * 0.6, Math.sin(a) * (bd.radius * 0.72));
      bd.group.rotation.y = -a + Math.PI / 2;
      const flap = Math.sin(t * 10 + bd.angleOffset * 3) * 0.55;
      bd.wingL.rotation.x = flap;
      bd.wingR.rotation.x = -flap;
    }
    if (this.mallHologram) {
      this.mallHologram.rotation.y = t * 1.1;
      this.mallHologram.position.y = 12.2 + Math.sin(t * 2.0) * 0.45;
    }
    if (this.fireworkMesh && this.fireworkMesh.visible) {
      const dum = this._weatherDummy;
      const fwCols = [0x22d3ee, 0xfef08a, 0xf43f5e, 0x34d399];
      this.fireworkMesh.material.color.setHex(fwCols[Math.floor(t / 2.6) % fwCols.length]);
      for (let i = 0; i < this.fireworkParticles.length; i++) {
        const fp = this.fireworkParticles[i];
        const cyc = ((t + fp.burstIdx * 1.3) % 2.6) / 2.6;
        const spread = cyc * 9.5;
        const grav = cyc * cyc * 4.5;
        dum.position.set(fp.cx + fp.dx * spread, fp.cy + fp.dy * spread - grav, fp.cz + fp.dz * spread);
        const sc = Math.max(0.05, 1.2 - cyc);
        dum.scale.set(sc, sc, sc);
        dum.rotation.set(t * 2, t * 2, 0);
        dum.updateMatrix();
        this.fireworkMesh.setMatrixAt(i, dum.matrix);
      }
      this.fireworkMesh.instanceMatrix.needsUpdate = true;
    }

    if ((this.weatherMode === 'spring' || this.weatherMode === 'autumn') && this.cherryMesh) {
      const dum = this._weatherDummy;
      for (let i = 0; i < this.cherryParticles.length; i++) {
        const p = this.cherryParticles[i];
        p.x += (p.vx + Math.sin(t * 1.8 + i) * 0.6) * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rot += 2.2 * dt;
        if (p.y < -0.7 || p.x > 48) {
          p.x = -46 + Math.random() * 82;
          p.y = 24 + Math.random() * 8;
          p.z = -34 + Math.random() * 78;
        }
        dum.position.set(p.x, p.y, p.z);
        dum.rotation.set(p.rot, p.rot * 0.7, p.rot * 0.5);
        dum.scale.set(1, 1, 1);
        dum.updateMatrix();
        this.cherryMesh.setMatrixAt(i, dum.matrix);
      }
      this.cherryMesh.instanceMatrix.needsUpdate = true;
    } else if (this.weatherMode === 'winter' && this.snowMesh) {
      const dum = this._weatherDummy;
      for (let i = 0; i < this.snowParticles.length; i++) {
        const p = this.snowParticles[i];
        p.x += Math.sin(t * 1.2 + p.phase) * 0.8 * dt;
        p.y += p.vy * dt;
        if (p.y < -0.7) {
          p.x = (Math.random() - 0.5) * 96;
          p.y = 26 + Math.random() * 8;
          p.z = (Math.random() - 0.5) * 86 + 6;
        }
        dum.position.set(p.x, p.y, p.z);
        dum.rotation.set(t + p.phase, t, 0);
        dum.scale.set(1, 1, 1);
        dum.updateMatrix();
        this.snowMesh.setMatrixAt(i, dum.matrix);
      }
      this.snowMesh.instanceMatrix.needsUpdate = true;
    } else if (this.weatherMode === 'rain' && this.rainMesh) {
      const dum = this._weatherDummy;
      for (let i = 0; i < this.rainParticles.length; i++) {
        const p = this.rainParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -0.8) {
          p.x = (Math.random() - 0.5) * 96;
          p.y = 28 + Math.random() * 8;
          p.z = (Math.random() - 0.5) * 86 + 6;
        }
        dum.position.set(p.x, p.y, p.z);
        dum.rotation.set(0, 0, -0.12);
        dum.scale.set(1, 1, 1);
        dum.updateMatrix();
        this.rainMesh.setMatrixAt(i, dum.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }
  }
}
