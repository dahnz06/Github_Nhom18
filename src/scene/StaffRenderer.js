import * as THREE from 'three';
import { NOVA_STAFF } from '../config/staff.js';
import { OFFICE_ZONES, getZoneWorldCenter } from '../config/zones.js';
import { getFloorForZone, getFloorFromY, toTowerPos, buildCrossFloorWaypoints } from '../config/floors.js';
import { chairManager } from '../state/ChairManager.js';
import { createPixelCharacterSprite } from './PixelArtCharacterFactory.js';
import { makePixelCircleTexture } from './PixelTextureGenerator.js';

const STANDING_PROP_BY_ID = {
  'NV-01': 'tablet',
  'NV-02': 'walkie',
  'NV-05': 'clipboard',
  'NV-10': 'tablet',
  'NV-16': 'clipboard',
  'NV-19': 'tablet',
  'NV-22': 'tablet',
  'NV-27': 'box',
  'NV-28': 'coffee',
};

/**
 * Dựng & điều phối 28 nhân sự văn phòng theo chuẩn Pixel Art 2.5D đồng bộ với 7 AI Agent
 * và kết nối chặt chẽ hệ thống neo ghế (ChairManager).
 */
export class StaffRenderer {
  constructor(staffGroup, officeScene) {
    this.group = staffGroup;
    this.officeScene = officeScene;
    this.staffEntries = new Map();
    this.selectedStaffId = null;
    this.hoveredStaffId = null;
    this.labelsAlwaysVisible = false;
    this.raycaster = new THREE.Raycaster();
    this.selectRingTex = makePixelCircleTexture('#ffffff', { ringOnly: true, innerRatio: 0.76 });
    this._camRight = new THREE.Vector3();

    this._buildAllStaff();
    this.officeScene.onTick((t, dt) => this._updateAnimation(t, dt));
  }

  _makeNameTagTexture(person) {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 68;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(4, 4, 272, 60);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#38BDF8';
    ctx.strokeRect(4, 4, 272, 60);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px monospace, Consolas, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${person.id} · ${person.name}`, 140, 28);

    ctx.fillStyle = '#93C5FD';
    ctx.font = 'bold 14px monospace, Consolas, sans-serif';
    ctx.fillText(person.role, 140, 50);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildPerson(person, idx) {
    const root = new THREE.Group();
    const fl = getFloorForZone(person.departmentZoneId);
    const worldPos = toTowerPos(person.departmentZoneId, person.position3D);
    const worldRoute = Array.isArray(person.walkRoute)
      ? person.walkRoute.map((pt) => toTowerPos(person.departmentZoneId, pt))
      : null;

    const isSitting = person.posture === 'sitting';
    let claimedChair = null;
    let postureState = 'WORKING_STAND';

    if (isSitting) {
      claimedChair = chairManager.claimNearestChairByPos(
        person.departmentZoneId,
        worldPos,
        person.id,
        0.75
      );
      if (claimedChair) {
        root.position.set(...claimedChair.sitPosition);
        postureState = 'SITTING';
      } else {
        root.position.set(...worldPos);
        postureState = 'SITTING';
      }
    } else {
      root.position.set(...worldPos);
      postureState = person.posture === 'walking' ? 'WALKING' : 'WORKING_STAND';
    }
    root.userData = { staffId: person.id, floor: fl.floor };

    const selectRingMat = new THREE.MeshBasicMaterial({
      map: this.selectRingTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const selectRing = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.06), selectRingMat);
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.045;
    root.add(selectRing);

    const pixelRig = createPixelCharacterSprite({
      isAgent: false,
      isSitting,
      tier: person.tier,
      propTag: STANDING_PROP_BY_ID[person.id] || null,
      hasGlasses: person.id === 'NV-03' || person.id === 'NV-13' || person.id === 'NV-19',
      ...person.appearance,
    });
    pixelRig.sprite.userData.staffId = person.id;
    root.add(pixelRig.spriteRoot);

    const labelMat = new THREE.SpriteMaterial({
      map: this._makeNameTagTexture(person),
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const label = new THREE.Sprite(labelMat);
    label.position.set(0, isSitting ? 1.72 : 1.92, 0);
    label.scale.set(1.65, 0.4, 1);
    label.renderOrder = 12;
    root.add(label);

    const bubbleMat = new THREE.SpriteMaterial({
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const bubble = new THREE.Sprite(bubbleMat);
    bubble.position.set(0, isSitting ? 2.25 : 2.45, 0);
    bubble.scale.set(2.8, 0.72, 1);
    bubble.renderOrder = 14;
    root.add(bubble);

    const parentGroup = this.officeScene?.getFloorLayer
      ? this.officeScene.getFloorLayer(fl.floor, 'staff')
      : this.group;
    parentGroup.add(root);
    this.staffEntries.set(person.id, {
      person: { ...person, floor: fl.floor, worldPos, walkRoute: worldRoute },
      idx,
      floor: fl.floor,
      root,
      pixelRig,
      postureState,
      chairId: claimedChair?.id || null,
      facingDirection: claimedChair ? claimedChair.facingDirection : person.rotY || 0,
      facingRight: true,
      selectRing,
      selectRingMat,
      label,
      labelMat,
      bubble,
      bubbleMat,
      homePos: claimedChair ? [...claimedChair.sitPosition] : [...worldPos],
      homeFloor: fl.floor,
      taskRoute: null,
      taskIndex: 0,
      taskSpeedScale: 1,
      taskOnArrive: null,
      taskArrivedHold: false,
      walkIndex: 1,
    });
  }

  _buildAllStaff() {
    NOVA_STAFF.forEach((person, idx) => this._buildPerson(person, idx));
  }

  _computeFacingRight(dx, dz, fallback = true) {
    if (Math.hypot(dx, dz) < 0.02) return fallback;
    this._camRight.set(1, 0, 0).applyQuaternion(this.officeScene.camera.quaternion);
    this._camRight.y = 0;
    this._camRight.normalize();
    const dot = dx * this._camRight.x + dz * this._camRight.z;
    if (dot < -0.04) return false;
    if (dot > 0.04) return true;
    return fallback;
  }

  getStaffAtPointer(ndcX, ndcY) {
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.officeScene.camera);
    const activeFloor = this.officeScene.activeFloor || 0;
    const targets = Array.from(this.staffEntries.values())
      .filter((e) => activeFloor === 0 || e.floor <= activeFloor)
      .map((e) => e.pixelRig.sprite);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      return hits[0].object.userData?.staffId || null;
    }
    return null;
  }

  setHoveredStaff(staffId) {
    if (this.hoveredStaffId === staffId) return;
    this.hoveredStaffId = staffId;
    this._syncLabelOpacity();
  }

  selectStaff(staffId) {
    this.selectedStaffId = staffId;
    for (const [id, entry] of this.staffEntries.entries()) {
      entry.selectRingMat.opacity = id === staffId ? 0.9 : 0;
    }
    this._syncLabelOpacity();
  }

  setLabelsAlwaysVisible(show = false) {
    this.labelsAlwaysVisible = Boolean(show);
    this._syncLabelOpacity();
  }

  applyFilter(predicateFn = null) {
    let visibleCount = 0;
    for (const entry of this.staffEntries.values()) {
      const show = typeof predicateFn === 'function' ? Boolean(predicateFn(entry.person)) : true;
      entry.root.visible = show;
      if (show) visibleCount += 1;
    }
    return visibleCount;
  }

  _syncLabelOpacity() {
    for (const [id, entry] of this.staffEntries.entries()) {
      const show = this.labelsAlwaysVisible || id === this.selectedStaffId || id === this.hoveredStaffId;
      entry.labelMat.opacity = show ? 1 : 0;
    }
  }

  getStaffById(staffId) {
    return this.staffEntries.get(staffId)?.person || null;
  }

  getStaffWorldPosition(staffId) {
    const entry = this.staffEntries.get(staffId);
    if (!entry) return null;
    return [entry.root.position.x, entry.root.position.y, entry.root.position.z];
  }

  getAllStaff() {
    return Array.from(this.staffEntries.values()).map((e) => e.person);
  }

  _makeBubbleTexture(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 104;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(6, 6, 408, 84);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#06b6d4';
    ctx.strokeRect(6, 6, 408, 84);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const raw = String(text || '').trim();
    const short = raw.length > 58 ? raw.slice(0, 55) + '...' : raw;
    const mid = Math.ceil(short.length / 2);
    const splitAt = short.indexOf(' ', Math.max(12, mid - 6));
    if (short.length > 28 && splitAt > 0) {
      ctx.fillText(short.slice(0, splitAt), 210, 38);
      ctx.fillText(short.slice(splitAt + 1), 210, 68);
    } else {
      ctx.fillText(short, 210, 54);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  showSpeechBubble(staffId, text) {
    this.hideAllSpeechBubbles();
    const entry = this.staffEntries.get(staffId);
    if (!entry || !text) return;
    if (entry.bubbleMat.map) entry.bubbleMat.map.dispose();
    entry.bubbleMat.map = this._makeBubbleTexture(text);
    entry.bubbleMat.needsUpdate = true;
    entry.bubbleMat.opacity = 1;
  }

  hideAllSpeechBubbles() {
    for (const entry of this.staffEntries.values()) {
      entry.bubbleMat.opacity = 0;
    }
  }

  moveStaffToZone(staffId, targetZoneId, { speedScale = 1, onArrive = null, offset = [0.8, 0, 0.8] } = {}) {
    const entry = this.staffEntries.get(staffId);
    const zone = OFFICE_ZONES.find((z) => z.id === targetZoneId);
    if (!entry || !zone) return;
    const startPos = [entry.root.position.x, entry.root.position.y, entry.root.position.z];
    const center = getZoneWorldCenter(zone);
    const endPos = [center[0] + (offset[0] || 0), center[1], center[2] + (offset[2] || 0)];
    const waypoints = buildCrossFloorWaypoints(startPos, endPos);
    entry.taskRoute = waypoints;
    entry.taskIndex = 0;
    entry.taskSpeedScale = speedScale;
    entry.taskOnArrive = onArrive;
    entry.taskArrivedHold = false;
  }

  returnStaffHome(staffId, speedScale = 1) {
    const entry = this.staffEntries.get(staffId);
    if (!entry) return;
    const startPos = [entry.root.position.x, entry.root.position.y, entry.root.position.z];
    const waypoints = buildCrossFloorWaypoints(startPos, entry.homePos);
    entry.taskRoute = waypoints;
    entry.taskIndex = 0;
    entry.taskSpeedScale = speedScale;
    entry.taskArrivedHold = false;
    entry.taskOnArrive = () => {
      entry.taskRoute = null;
      entry.root.position.set(...entry.homePos);
      this._syncStaffFloorLayer(entry, entry.homeFloor);
    };
  }

  resetAllToHome() {
    this.hideAllSpeechBubbles();
    for (const entry of this.staffEntries.values()) {
      entry.taskRoute = null;
      entry.taskOnArrive = null;
      entry.taskArrivedHold = false;
      entry.root.position.set(...entry.homePos);
      this._syncStaffFloorLayer(entry, entry.homeFloor);
    }
  }

  _syncStaffFloorLayer(entry, newFloor) {
    if (!entry || entry.floor === newFloor) return;
    entry.floor = newFloor;
    entry.root.userData.floor = newFloor;
    const layer = this.officeScene?.getFloorLayer?.(newFloor, 'staff');
    if (layer && entry.root.parent !== layer) {
      layer.add(entry.root);
    }
  }

  _updateAnimation(t, dt = 0.016) {
    const walkSpeed = 1.9 * dt;

    for (const entry of this.staffEntries.values()) {
      const { person, idx, pixelRig } = entry;
      const isSelected = entry.person.id === this.selectedStaffId;
      let animMode = 'idle';

      if (Array.isArray(entry.taskRoute) && entry.taskRoute.length > 0) {
        if (entry.taskIndex < entry.taskRoute.length) {
          const wp = entry.taskRoute[entry.taskIndex];
          const tx = wp.pos[0];
          const ty = wp.pos[1];
          const tz = wp.pos[2];
          const dx = tx - entry.root.position.x;
          const dy = ty - entry.root.position.y;
          const dz = tz - entry.root.position.z;
          const dist = Math.hypot(dx, dy, dz);
          const spd = walkSpeed * (entry.taskSpeedScale || 1) * (wp.isElevator ? 1.8 : 1.25);

          if (dist > 0.12) {
            const step = Math.min(spd, dist);
            entry.root.position.x += (dx / dist) * step;
            entry.root.position.y += (dy / dist) * step;
            entry.root.position.z += (dz / dist) * step;
            this._syncStaffFloorLayer(entry, getFloorFromY(entry.root.position.y));
            if (Math.hypot(dx, dz) > 0.02) {
              entry.facingRight = this._computeFacingRight(dx, dz, entry.facingRight);
            }
            animMode = wp.isElevator ? 'idle' : 'walk';
          } else {
            entry.root.position.set(tx, ty, tz);
            entry.taskIndex += 1;
            if (entry.taskIndex >= entry.taskRoute.length) {
              entry.taskArrivedHold = true;
              const cb = entry.taskOnArrive;
              entry.taskOnArrive = null;
              if (typeof cb === 'function') cb();
            }
          }
        } else if (entry.taskArrivedHold) {
          animMode = 'active';
        }
      } else if (person.posture === 'walking' && Array.isArray(person.walkRoute) && person.walkRoute.length > 1) {
        const target = person.walkRoute[entry.walkIndex];
        const dx = target[0] - entry.root.position.x;
        const dz = target[2] - entry.root.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.1) {
          const step = Math.min(walkSpeed, dist);
          entry.root.position.x += (dx / dist) * step;
          entry.root.position.z += (dz / dist) * step;
          entry.facingRight = this._computeFacingRight(dx, dz, entry.facingRight);
          animMode = 'walk';
        } else {
          entry.walkIndex = (entry.walkIndex + 1) % person.walkRoute.length;
        }
      } else if (entry.postureState === 'SITTING') {
        const ang = entry.facingDirection;
        entry.facingRight = this._computeFacingRight(Math.sin(ang), Math.cos(ang), entry.facingRight);
        animMode = isSelected ? 'sitting_active' : 'sitting';
      } else {
        const rot = person.rotY || 0;
        entry.facingRight = this._computeFacingRight(Math.sin(rot), Math.cos(rot), entry.facingRight);
        if (person.posture === 'presenting' || isSelected) {
          animMode = 'active';
        }
      }

      pixelRig.updateFrame(animMode, t + idx * 0.19, entry.facingRight);
      if (isSelected) {
        entry.selectRing.scale.setScalar(1 + Math.sin(t * 4) * 0.07);
      }
    }
  }
}
