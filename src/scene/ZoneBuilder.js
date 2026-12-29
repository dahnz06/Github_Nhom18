import * as THREE from 'three';
import { OFFICE_ZONES, getZoneWorldCenter, validateZoneOverlaps } from '../config/zones.js';
import { ELEVATOR_CONFIG, TOWER_FLOORS, getFloorForZone } from '../config/floors.js';
import { NOVA_THEME } from '../config/novaTheme.js';
import { makePixelTileTexture } from './PixelTextureGenerator.js';

/**
 * Dựng sàn 10 khu vực chức năng & hành lang kết nối thang máy trên cả 4 tầng của NOVA Tech Tower.
 */
export class ZoneBuilder {
  constructor(zonesGroup, officeScene = null) {
    this.zonesGroup = zonesGroup;
    this.officeScene = officeScene;
    this.zoneMeshes = new Map();
    this.alertZoneId = null;
    this._buildFloorCorridors();
    this._buildZones();
  }

  _targetGroup(floorNum) {
    if (this.officeScene?.getFloorLayer) {
      return this.officeScene.getFloorLayer(floorNum, 'zones');
    }
    return this.zonesGroup;
  }

  _buildFloorCorridors() {
    const guideLedMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.62,
    });

    const addCorridor = (parent, fy, w, d, x, z, ledHorizontal = true) => {
      const corridorMat = new THREE.MeshStandardMaterial({
        map: makePixelTileTexture(
          NOVA_THEME.colors.corridorFloor,
          'corridor',
          Math.max(1, Math.round(w / 1.8)),
          Math.max(1, Math.round(d / 1.8))
        ),
        roughness: 0.68,
        metalness: 0.1,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, d), corridorMat);
      mesh.position.set(x, fy + 0.011, z);
      mesh.receiveShadow = true;
      parent.add(mesh);

      const led = new THREE.Mesh(
        new THREE.BoxGeometry(ledHorizontal ? w - 0.6 : 0.05, 0.026, ledHorizontal ? 0.05 : d - 0.6),
        guideLedMat
      );
      led.position.set(x, fy + 0.015, z);
      parent.add(led);
    };

    const { corridorX, doorX, doorZ } = ELEVATOR_CONFIG;

    for (const fl of TOWER_FLOORS) {
      const parent = this._targetGroup(fl.floor);
      const fy = fl.y;
      // Hành lang dẫn tới cửa thang máy trên tất cả 4 tầng
      addCorridor(parent, fy, doorX - corridorX + 2.4, 2.4, (corridorX + doorX) / 2, doorZ, true);
      if (fl.floor === 1) {
        addCorridor(parent, fy, 3.2, 16.5, 0, -0.5, false);
        addCorridor(parent, fy, 38, 2.4, 0, -8.2, true);
      } else {
        addCorridor(parent, fy, 2.6, 19.5, corridorX, 0, false);
      }
    }
  }

  _buildZones() {
    const overlaps = validateZoneOverlaps(OFFICE_ZONES);
    if (overlaps.length > 0) {
      console.warn('Phát hiện chồng lấn bounding box giữa các khu vực:', overlaps);
    }

    for (const zone of OFFICE_ZONES) {
      const fl = getFloorForZone(zone.id);
      const center = getZoneWorldCenter(zone);
      const parent = this._targetGroup(fl.floor);
      const group = new THREE.Group();
      group.userData = { zoneId: zone.id, floor: fl.floor };

      const floorStyle =
        zone.id === 'kv2-director'
          ? 'rug'
          : zone.id === 'kv10-lounge'
            ? 'wood'
            : zone.id === 'kv8-technical'
              ? 'corridor'
              : 'floor';
      const padColor =
        zone.id === 'kv2-director'
          ? 0xdbeafe
          : zone.id === 'kv10-lounge'
            ? 0xe6ccb2
            : zone.id === 'kv8-technical'
              ? 0xcbd5e1
              : zone.floorColor;

      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(zone.width, 0.03, zone.depth),
        new THREE.MeshStandardMaterial({
          map: makePixelTileTexture(
            padColor,
            floorStyle,
            Math.max(3, Math.round(zone.width / 1.4)),
            Math.max(3, Math.round(zone.depth / 1.4))
          ),
          roughness: 0.72,
          metalness: 0.04,
        })
      );
      pad.position.set(center[0], fl.y + 0.015, center[2]);
      pad.receiveShadow = true;
      group.add(pad);

      const borderMat = new THREE.MeshStandardMaterial({
        color: zone.accentColor,
        emissive: zone.accentColor,
        emissiveIntensity: 0.16,
        roughness: 0.35,
        transparent: true,
        opacity: 0.88,
      });
      const thickness = 0.14;
      const addBorder = (w, d, x, z) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, d), borderMat);
        b.position.set(x, fl.y + 0.03, z);
        group.add(b);
      };
      addBorder(zone.width, thickness, center[0], center[2] - zone.depth / 2 + thickness / 2);
      addBorder(zone.width, thickness, center[0], center[2] + zone.depth / 2 - thickness / 2);
      addBorder(thickness, zone.depth, center[0] - zone.width / 2 + thickness / 2, center[2]);
      addBorder(thickness, zone.depth, center[0] + zone.width / 2 - thickness / 2, center[2]);

      const postGeo = new THREE.BoxGeometry(0.16, 0.52, 0.16);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(postGeo, borderMat);
          post.position.set(
            center[0] + sx * (zone.width / 2 - 0.14),
            fl.y + 0.26,
            center[2] + sz * (zone.depth / 2 - 0.14)
          );
          group.add(post);
        }
      }

      parent.add(group);
      this.zoneMeshes.set(zone.id, { zone, group, borderMat });
    }
  }

  highlightZone(zoneId) {
    for (const [id, entry] of this.zoneMeshes.entries()) {
      if (id === this.alertZoneId) continue;
      entry.borderMat.color.setHex(entry.zone.accentColor);
      entry.borderMat.emissive.setHex(entry.zone.accentColor);
      entry.borderMat.emissiveIntensity = id === zoneId ? 0.72 : 0.16;
      entry.borderMat.opacity = id === zoneId ? 1.0 : 0.88;
    }
  }

  setZoneAlert(zoneId, active = true) {
    const prev = this.alertZoneId;
    this.alertZoneId = active ? zoneId : null;
    if (prev && prev !== this.alertZoneId) {
      const oldEntry = this.zoneMeshes.get(prev);
      if (oldEntry) {
        oldEntry.borderMat.color.setHex(oldEntry.zone.accentColor);
        oldEntry.borderMat.emissive.setHex(oldEntry.zone.accentColor);
        oldEntry.borderMat.emissiveIntensity = 0.16;
      }
    }
  }

  getZoneAtPointer(ndcX, ndcY) {
    if (!this.officeScene?.camera) return null;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.officeScene.camera);
    const candidates = [];
    for (const entry of this.zoneMeshes.values()) {
      if (entry.group.visible && entry.group.parent?.visible !== false) {
        candidates.push(entry.group);
      }
    }
    const hits = raycaster.intersectObjects(candidates, true);
    if (!hits.length) return null;
    let obj = hits[0].object;
    while (obj) {
      for (const [id, entry] of this.zoneMeshes.entries()) {
        if (obj === entry.group) return id;
      }
      obj = obj.parent;
    }
    return null;
  }

  update(t) {
    if (!this.alertZoneId) return;
    const entry = this.zoneMeshes.get(this.alertZoneId);
    if (!entry) return;
    const blink = Math.sin(t * 9) > 0;
    const col = blink ? 0xef4444 : 0xf59e0b;
    entry.borderMat.color.setHex(col);
    entry.borderMat.emissive.setHex(col);
    entry.borderMat.emissiveIntensity = blink ? 0.95 : 0.45;
    entry.borderMat.opacity = 1.0;
  }
}
