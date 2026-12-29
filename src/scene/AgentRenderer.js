import * as THREE from 'three';
import {
  AGENT_STATUS,
  NOVA_AGENTS,
  STATUS_BADGE_LABELS,
  STATUS_COLORS,
} from '../config/agents.js';
import {
  buildCrossFloorWaypoints,
  getFloorForZone,
  getFloorFromY,
  toTowerPos,
} from '../config/floors.js';
import { chairManager } from '../state/ChairManager.js';
import { createPixelCharacterSprite } from './PixelArtCharacterFactory.js';
import { makePixelCircleTexture } from './PixelTextureGenerator.js';

export const AGENT_POSTURE = {
  SITTING: 'SITTING',
  STANDING_UP: 'STANDING_UP',
  WALKING: 'WALKING',
  SITTING_DOWN: 'SITTING_DOWN',
  WORKING_STAND: 'WORKING_STAND',
};

const HOME_DESK_AGENT_IDS = new Set(['nova-sales', 'nova-crm', 'nova-hr']);

/**
 * Hiển thị & điều phối 7 AI Agent theo phong cách Pixel Art 2.5D + State Machine 4 bước
 * (SITTING -> STANDING_UP -> WALKING -> SITTING_DOWN) gắn với ChairManager.
 */
export class AgentRenderer {
  constructor(agentsGroup, officeScene) {
    this.group = agentsGroup;
    this.officeScene = officeScene;
    this.agentEntries = new Map();
    this.selectedAgentId = null;
    this.hoveredAgentId = null;
    this.followAgentId = null;

    this.beamsGroup = new THREE.Group();
    this.group.add(this.beamsGroup);
    this.pathsGroup = new THREE.Group();
    this.group.add(this.pathsGroup);
    this.activeBeams = [];
    this.raycaster = new THREE.Raycaster();
    this._camRight = new THREE.Vector3();

    this._pixelFillTex = makePixelCircleTexture('#ffffff', { ringOnly: false, alpha: 1 });
    this._pixelRingTex = makePixelCircleTexture('#ffffff', { ringOnly: true, innerRatio: 0.72, alpha: 1 });
    this._alertIconTex = this._makePixelAlertTexture();

    this._buildAgents();
    this.officeScene.onTick((t, dt) => this._updateAnimation(t, dt));
  }

  _makePixelAlertTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);

    // Tam giác cảnh báo Pixel Art viền đen nền đỏ-vàng
    for (let y = 1; y <= 14; y++) {
      const half = Math.floor((y - 1) * 0.55);
      const x1 = Math.max(1, 7 - half);
      const x2 = Math.min(14, 8 + half);
      ctx.fillStyle = '#111827';
      ctx.fillRect(x1 - 1, y, x2 - x1 + 3, 1);
      ctx.fillStyle = y <= 13 ? '#ef4444' : '#111827';
      ctx.fillRect(x1, y, x2 - x1 + 1, 1);
    }
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(7, 5, 2, 5);
    ctx.fillRect(7, 11, 2, 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makePillTexture(agent, status, expanded = false) {
    const shortLabel = agent.shortName || agent.name.replace('NOVA ', '');
    const statusHex =
      '#' + (STATUS_COLORS[status] || 0x14b8a6).toString(16).padStart(6, '0');

    const canvas = document.createElement('canvas');
    canvas.width = expanded ? 320 : 216;
    canvas.height = expanded ? 72 : 56;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = expanded ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 253, 250, 0.92)';
    ctx.fillRect(4, 4, canvas.width - 8, canvas.height - 8);
    ctx.lineWidth = 4;
    ctx.strokeStyle = statusHex;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = statusHex;
    ctx.fillRect(16, canvas.height / 2 - 6, 12, 12);

    ctx.fillStyle = '#0F172A';
    ctx.font = expanded ? 'bold 20px monospace, Consolas, sans-serif' : 'bold 21px monospace, Consolas, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = expanded
      ? `AI · ${shortLabel} · ${STATUS_BADGE_LABELS[status] || status}`
      : `AI · ${shortLabel}`;
    ctx.fillText(text, expanded ? canvas.width / 2 + 6 : 120, canvas.height / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _refreshBadge(entry) {
    const isHighlighted =
      entry.agent.id === this.selectedAgentId ||
      entry.agent.id === this.hoveredAgentId ||
      entry.agent.status === AGENT_STATUS.PROCESSING;

    if (entry._isBadgeExpanded === isHighlighted && entry._lastBadgeStatus === entry.agent.status) {
      return;
    }
    entry._isBadgeExpanded = isHighlighted;
    entry._lastBadgeStatus = entry.agent.status;

    if (entry.badgeMat.map) entry.badgeMat.map.dispose();
    entry.badgeMat.map = this._makePillTexture(entry.agent, entry.agent.status, isHighlighted);
    entry.badgeMat.needsUpdate = true;
    entry.badge.scale.set(isHighlighted ? 1.5 : 1.0, isHighlighted ? 0.34 : 0.26, 1);
  }

  _buildAgents() {
    const hairStyleMap = {
      'nova-director': 'sidepart',
      'nova-sales': 'bun',
      'nova-crm': 'wavy',
      'nova-marketing': 'beanie',
      'nova-finance': 'bun',
      'nova-hr': 'bob',
      'nova-technical': 'shortfade',
    };

    for (const agent of NOVA_AGENTS) {
      const root = new THREE.Group();
      const fl = getFloorForZone(agent.departmentZoneId);
      const homePos3D = toTowerPos(agent.departmentZoneId, agent.position3D);
      const homeLookAt3D = agent.defaultLookAt
        ? toTowerPos(agent.departmentZoneId, agent.defaultLookAt)
        : null;
      const meetingSeatWorld = toTowerPos('kv9-meeting', agent.meetingSeat3D);
      root.userData = { agentId: agent.id, floor: fl.floor };

      // Chiếm ghế làm việc riêng nếu Agent thuộc nhóm ngồi bàn mặc định
      let homeChair = null;
      if (HOME_DESK_AGENT_IDS.has(agent.id)) {
        homeChair = chairManager.claimNearestFreeChair(
          agent.departmentZoneId,
          agent.id,
          homePos3D,
          'desk'
        );
      }

      if (homeChair) {
        root.position.set(...homeChair.sitPosition);
      } else {
        root.position.set(...homePos3D);
      }

      // Vòng định vị Pixel Art dưới chân đặc trưng của AI Agent
      const glowDiskMat = new THREE.MeshBasicMaterial({
        map: this._pixelFillTex,
        color: STATUS_COLORS[agent.status],
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const glowDisk = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), glowDiskMat);
      glowDisk.rotation.x = -Math.PI / 2;
      glowDisk.position.y = 0.044;
      root.add(glowDisk);

      const ringMat = new THREE.MeshBasicMaterial({
        map: this._pixelRingTex,
        color: STATUS_COLORS[agent.status],
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.06), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.048;
      root.add(ring);

      const selectRingMat = new THREE.MeshBasicMaterial({
        map: this._pixelRingTex,
        color: 0xf59e0b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const selectRing = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.28), selectRingMat);
      selectRing.rotation.x = -Math.PI / 2;
      selectRing.position.y = 0.052;
      root.add(selectRing);

      const pixelRig = createPixelCharacterSprite({
        isAgent: true,
        isSitting: Boolean(homeChair),
        roleTag: agent.accessory,
        skin: 0xf5d6ba,
        hairStyle: hairStyleMap[agent.id] || 'sidepart',
        hairColor: agent.hairColor || 0x1e293b,
        outfit: agent.accentColor,
        pants: 0x1e293b,
        tie: agent.id === 'nova-director' ? 0xdc2626 : 0x06b6d4,
      });
      pixelRig.sprite.userData.agentId = agent.id;
      root.add(pixelRig.spriteRoot);

      const badgeMat = new THREE.SpriteMaterial({
        map: this._makePillTexture(agent, agent.status, false),
        transparent: true,
        depthTest: false,
      });
      const badge = new THREE.Sprite(badgeMat);
      badge.position.set(0, 1.98, 0);
      badge.scale.set(1.0, 0.26, 1);
      badge.renderOrder = 10;
      root.add(badge);

      const alertSpriteMat = new THREE.SpriteMaterial({
        map: this._alertIconTex,
        transparent: true,
        depthTest: false,
      });
      const alertSprite = new THREE.Sprite(alertSpriteMat);
      alertSprite.position.set(0.45, 2.15, 0);
      alertSprite.scale.set(0.38, 0.38, 1);
      alertSprite.visible = false;
      alertSprite.renderOrder = 14;
      root.add(alertSprite);

      const trailLine = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.55 })
      );
      trailLine.visible = false;
      this.pathsGroup.add(trailLine);

      const destMarker = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 0.72),
        new THREE.MeshBasicMaterial({
          map: this._pixelRingTex,
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      destMarker.rotation.x = -Math.PI / 2;
      destMarker.position.y = 0.046;
      destMarker.visible = false;
      this.pathsGroup.add(destMarker);

      this.group.add(root);
      this.agentEntries.set(agent.id, {
        agent: {
          ...agent,
          floor: fl.floor,
          homePos3D,
          homeLookAt3D,
          meetingSeatWorld,
          currentTask: 'Trực điều phối hệ thống',
          activeSkillName: null,
          taskHistory: [],
        },
        root,
        pixelRig,
        postureState: homeChair ? AGENT_POSTURE.SITTING : AGENT_POSTURE.WORKING_STAND,
        homeChairId: homeChair?.id || null,
        currentChairId: homeChair?.id || null,
        pendingChairId: null,
        stepTarget: null,
        facingRight: true,
        glowDisk,
        glowDiskMat,
        ring,
        ringMat,
        selectRing,
        selectRingMat,
        badge,
        badgeMat,
        alertSprite,
        hasAlert: false,
        trailLine,
        destMarker,
        _isBadgeExpanded: false,
        _lastBadgeStatus: agent.status,
        waypoints: [],
        inMeeting: false,
        lookAtTarget: null,
      });
    }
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

  getAgentAtPointer(ndcX, ndcY) {
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.officeScene.camera);
    const sprites = Array.from(this.agentEntries.values())
      .filter((e) => e.root.visible)
      .map((e) => e.pixelRig.sprite);
    const hits = this.raycaster.intersectObjects(sprites, false);
    if (hits.length > 0) {
      return hits[0].object.userData?.agentId || null;
    }
    return null;
  }

  setHoveredAgent(agentId) {
    if (this.hoveredAgentId === agentId) return;
    this.hoveredAgentId = agentId;
    for (const entry of this.agentEntries.values()) {
      this._refreshBadge(entry);
    }
  }

  selectAgent(agentId) {
    this.selectedAgentId = agentId;
    for (const [id, entry] of this.agentEntries.entries()) {
      entry.selectRingMat.opacity = id === agentId ? 0.92 : 0;
      this._refreshBadge(entry);
    }
  }

  setFollowAgent(agentId) {
    this.followAgentId = agentId;
  }

  setAgentSkill(agentId, skillName = null) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return;
    entry.agent.activeSkillName = skillName;
  }

  setAgentAlert(agentId, active = false) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return;
    entry.hasAlert = Boolean(active);
    if (entry.alertSprite) entry.alertSprite.visible = entry.hasAlert;
  }

  clearAllAlerts() {
    for (const entry of this.agentEntries.values()) {
      entry.hasAlert = false;
      if (entry.alertSprite) entry.alertSprite.visible = false;
    }
  }

  setAgentTask(agentId, taskText) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return;
    entry.agent.currentTask = taskText || 'Trực điều phối hệ thống';
    if (taskText && taskText !== 'Trực điều phối hệ thống' && taskText !== 'Trực tại bàn làm việc') {
      const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      entry.agent.taskHistory.unshift({ time, text: taskText });
      if (entry.agent.taskHistory.length > 6) entry.agent.taskHistory.pop();
    }
  }

  getAgentWorldPosition(agentId) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return null;
    return [entry.root.position.x, entry.root.position.y, entry.root.position.z];
  }

  setAgentStatus(agentId, status) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return;
    entry.agent.status = status;
    const color = STATUS_COLORS[status] || 0x14b8a6;
    entry.ringMat.color.setHex(color);
    entry.glowDiskMat.color.setHex(color);
    this._refreshBadge(entry);
  }

  _syncPathVisual(entry) {
    if (!entry.waypoints || entry.waypoints.length === 0) {
      entry.trailLine.visible = false;
      entry.destMarker.visible = false;
      return;
    }
    const pts = [
      new THREE.Vector3(entry.root.position.x, entry.root.position.y + 0.06, entry.root.position.z),
      ...entry.waypoints.map((w) => new THREE.Vector3(w.pos.x, w.pos.y + 0.06, w.pos.z)),
    ];
    entry.trailLine.geometry.dispose();
    entry.trailLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    entry.trailLine.visible = entry.root.visible;

    const last = entry.waypoints[entry.waypoints.length - 1].pos;
    entry.destMarker.position.set(last.x, last.y + 0.046, last.z);
    entry.destMarker.visible = entry.root.visible;
  }

  /**
   * Di chuyển có trình tự đứng lên (STANDING_UP) nếu đang ngồi ghế -> đi thang máy kính nếu khác tầng
   * -> bước tới điểm đích -> ngồi xuống (SITTING_DOWN -> SITTING) nếu có targetChairId.
   */
  walkPath(agentId, points, lookAtTarget = null, targetChairId = null) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return;

    if (entry.pendingChairId && entry.pendingChairId !== targetChairId) {
      chairManager.releaseChair(entry.pendingChairId, agentId);
    }
    entry.pendingChairId = targetChairId;

    const startChair = entry.currentChairId ? chairManager.getChair(entry.currentChairId) : null;
    let cursor = startChair
      ? [...startChair.entryPosition]
      : [entry.root.position.x, entry.root.position.y, entry.root.position.z];

    const expanded = [];
    for (const rawPt of points) {
      const pt = [rawPt[0], rawPt[1] || 0, rawPt[2]];
      const segs = buildCrossFloorWaypoints(cursor, pt);
      for (const s of segs) {
        expanded.push({ pos: new THREE.Vector3(...s.pos), isElevator: s.isElevator });
      }
      cursor = pt;
    }

    entry.waypoints = expanded;
    entry.lookAtTarget = lookAtTarget ? new THREE.Vector3(...lookAtTarget) : null;

    if (entry.currentChairId) {
      entry.postureState = AGENT_POSTURE.STANDING_UP;
      entry.stepTarget = startChair
        ? new THREE.Vector3(...startChair.entryPosition)
        : entry.root.position.clone();
    } else {
      entry.stepTarget = null;
      entry.postureState =
        entry.waypoints.length > 0 ? AGENT_POSTURE.WALKING : AGENT_POSTURE.WORKING_STAND;
    }
    this._syncPathVisual(entry);
  }

  moveAgentToMeeting(agentId, goToMeeting = true) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return;

    const meetingCenter = toTowerPos('kv9-meeting', [0, 0, -0.45]);

    if (goToMeeting) {
      const currentChair = entry.currentChairId ? chairManager.getChair(entry.currentChairId) : null;
      if (entry.inMeeting && currentChair?.zoneId === 'kv9-meeting') return;

      const meetingChair = chairManager.claimNearestFreeChair(
        'kv9-meeting',
        agentId,
        entry.agent.meetingSeatWorld,
        'meeting'
      );
      if (!meetingChair) return;

      entry.inMeeting = true;
      this.walkPath(agentId, [meetingChair.entryPosition], meetingCenter, meetingChair.id);
      return;
    }

    const wasInMeeting = entry.inMeeting;
    entry.inMeeting = false;

    const homeChair = entry.homeChairId ? chairManager.claimChair(entry.homeChairId, agentId) : null;
    const homeTarget = homeChair ? homeChair.entryPosition : entry.agent.homePos3D;
    const refPos = homeChair ? homeChair.sitPosition : entry.agent.homePos3D;
    const distFromHome = Math.hypot(
      entry.root.position.x - refPos[0],
      entry.root.position.y - refPos[1],
      entry.root.position.z - refPos[2]
    );

    if (!wasInMeeting && distFromHome < 0.35) {
      if (homeChair && entry.currentChairId === homeChair.id) {
        entry.postureState = AGENT_POSTURE.SITTING;
      }
      return;
    }

    this.walkPath(
      agentId,
      [homeTarget],
      entry.agent.homeLookAt3D || null,
      homeChair?.id || null
    );
  }

  showDataBeam(fromId, toId, colorHex = 0x14b8a6) {
    this.clearDataBeams();
    const a = this.agentEntries.get(fromId);
    const b = this.agentEntries.get(toId);
    if (!a || !b) return;

    const segments = 24;
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      pts.push(new THREE.Vector3());
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
    });
    const line = new THREE.Line(geo, mat);
    this.beamsGroup.add(line);

    // 3 gói dữ liệu Pixel phát sáng bay dọc cung tròn 3D giữa các phòng ban / các tầng
    const packets = [];
    const pktGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const pktMat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < 3; i++) {
      const pkt = new THREE.Mesh(pktGeo, pktMat);
      this.beamsGroup.add(pkt);
      packets.push({ mesh: pkt, offset: i / 3 });
    }

    this.activeBeams.push({ line, packets, pktGeo, pktMat, fromId, toId, segments });
  }

  clearDataBeams() {
    for (const b of this.activeBeams) {
      this.beamsGroup.remove(b.line);
      b.line.geometry.dispose();
      b.line.material.dispose();
      if (b.packets) {
        for (const p of b.packets) this.beamsGroup.remove(p.mesh);
      }
      if (b.pktGeo) b.pktGeo.dispose();
      if (b.pktMat) b.pktMat.dispose();
    }
    this.activeBeams = [];
  }

  resetAllAgents() {
    this.clearDataBeams();
    for (const [id] of this.agentEntries.entries()) {
      this.setAgentStatus(id, AGENT_STATUS.READY);
      this.setAgentSkill(id, null);
      this.setAgentTask(id, 'Trực tại bàn làm việc');
      this.moveAgentToMeeting(id, false);
    }
  }

  isAgentMoving(agentId) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return false;
    return (
      entry.waypoints.length > 0 ||
      entry.postureState === AGENT_POSTURE.STANDING_UP ||
      entry.postureState === AGENT_POSTURE.SITTING_DOWN ||
      entry.postureState === AGENT_POSTURE.WALKING
    );
  }

  returnAgentHome(agentId, viaPoints = []) {
    const entry = this.agentEntries.get(agentId);
    if (!entry) return;
    const homeChair = entry.homeChairId ? chairManager.claimChair(entry.homeChairId, agentId) : null;
    const finalDest = homeChair ? homeChair.entryPosition : entry.agent.homePos3D;
    const pts = [...viaPoints, finalDest];
    this.walkPath(agentId, pts, entry.agent.homeLookAt3D || null, homeChair?.id || null);
  }

  getAgentState(agentId) {
    return this.agentEntries.get(agentId)?.agent || null;
  }

  getAllAgentStates() {
    return Array.from(this.agentEntries.values()).map((e) => e.agent);
  }

  _updateAnimation(t, dt = 0.016) {
    let idx = 0;
    const walkSpeed = 3.5 * dt;
    const chairStepSpeed = 2.6 * dt;

    for (const entry of this.agentEntries.values()) {
      idx++;
      const agentId = entry.agent.id;
      const isProcessingNow = entry.agent.status === AGENT_STATUS.PROCESSING;
      const isActive =
        isProcessingNow ||
        entry.agent.status === AGENT_STATUS.COORDINATING ||
        Boolean(entry.agent.activeSkillName);
      const isFocused =
        isProcessingNow ||
        agentId === this.selectedAgentId ||
        agentId === this.hoveredAgentId;

      let animMode = 'idle';

      // State Machine 4 bước: SITTING -> STANDING_UP -> WALKING -> SITTING_DOWN
      if (entry.postureState === AGENT_POSTURE.STANDING_UP) {
        if (entry.stepTarget) {
          const dx = entry.stepTarget.x - entry.root.position.x;
          const dz = entry.stepTarget.z - entry.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.05) {
            const step = Math.min(chairStepSpeed, dist);
            entry.root.position.x += (dx / dist) * step;
            entry.root.position.z += (dz / dist) * step;
            entry.facingRight = this._computeFacingRight(dx, dz, entry.facingRight);
            animMode = 'walk';
          } else {
            entry.root.position.x = entry.stepTarget.x;
            entry.root.position.z = entry.stepTarget.z;
            entry.stepTarget = null;
          }
        }
        if (!entry.stepTarget) {
          if (entry.currentChairId) {
            chairManager.releaseChair(entry.currentChairId, agentId);
            entry.currentChairId = null;
          }
          entry.postureState =
            entry.waypoints.length > 0 ? AGENT_POSTURE.WALKING : AGENT_POSTURE.WORKING_STAND;
        }
      } else if (entry.postureState === AGENT_POSTURE.WALKING) {
        if (entry.waypoints.length > 0) {
          const next = entry.waypoints[0];
          if (next.isElevator) {
            const dy = next.pos.y - entry.root.position.y;
            const distY = Math.abs(dy);
            const elevSpeed = 6.2 * dt;
            if (distY > 0.08) {
              entry.root.position.y += Math.sign(dy) * Math.min(elevSpeed, distY);
              this.officeScene.setElevatorY?.(entry.root.position.y);
              animMode = 'idle';
            } else {
              entry.root.position.y = next.pos.y;
              this.officeScene.setElevatorY?.(entry.root.position.y);
              entry.waypoints.shift();
              this._syncPathVisual(entry);
            }
          } else {
            const dx = next.pos.x - entry.root.position.x;
            const dz = next.pos.z - entry.root.position.z;
            const dist = Math.hypot(dx, dz);

            if (dist > 0.1) {
              const step = Math.min(walkSpeed, dist);
              entry.root.position.x += (dx / dist) * step;
              entry.root.position.y = next.pos.y;
              entry.root.position.z += (dz / dist) * step;
              entry.facingRight = this._computeFacingRight(dx, dz, entry.facingRight);
              entry.destMarker.scale.setScalar(1 + Math.sin(t * 6 + idx) * 0.14);
              animMode = 'walk';
            } else {
              entry.root.position.x = next.pos.x;
              entry.root.position.y = next.pos.y;
              entry.root.position.z = next.pos.z;
              entry.waypoints.shift();
              this._syncPathVisual(entry);
              animMode = 'walk';
            }
          }
        } else {
          entry.trailLine.visible = false;
          entry.destMarker.visible = false;
          if (entry.pendingChairId) {
            const chair = chairManager.getChair(entry.pendingChairId);
            if (chair) {
              entry.postureState = AGENT_POSTURE.SITTING_DOWN;
              entry.stepTarget = new THREE.Vector3(...chair.sitPosition);
            } else {
              entry.pendingChairId = null;
              entry.postureState = AGENT_POSTURE.WORKING_STAND;
            }
          } else {
            entry.postureState = AGENT_POSTURE.WORKING_STAND;
          }
        }
      } else if (entry.postureState === AGENT_POSTURE.SITTING_DOWN) {
        if (entry.stepTarget) {
          const dx = entry.stepTarget.x - entry.root.position.x;
          const dz = entry.stepTarget.z - entry.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.05) {
            const step = Math.min(chairStepSpeed, dist);
            entry.root.position.x += (dx / dist) * step;
            entry.root.position.z += (dz / dist) * step;
            entry.facingRight = this._computeFacingRight(dx, dz, entry.facingRight);
            animMode = 'walk';
          } else {
            entry.root.position.x = entry.stepTarget.x;
            entry.root.position.z = entry.stepTarget.z;
            entry.stepTarget = null;
          }
        }
        if (!entry.stepTarget) {
          const chair = entry.pendingChairId ? chairManager.getChair(entry.pendingChairId) : null;
          if (chair) {
            chairManager.claimChair(chair.id, agentId);
            entry.currentChairId = chair.id;
            entry.pendingChairId = null;
            entry.postureState = AGENT_POSTURE.SITTING;
            entry.facingRight = this._computeFacingRight(
              Math.sin(chair.facingDirection),
              Math.cos(chair.facingDirection),
              entry.facingRight
            );
            animMode = isActive ? 'sitting_active' : 'sitting';
          } else {
            entry.pendingChairId = null;
            entry.postureState = AGENT_POSTURE.WORKING_STAND;
          }
        }
      } else if (entry.postureState === AGENT_POSTURE.SITTING) {
        const chair = entry.currentChairId ? chairManager.getChair(entry.currentChairId) : null;
        if (chair) {
          entry.facingRight = this._computeFacingRight(
            Math.sin(chair.facingDirection),
            Math.cos(chair.facingDirection),
            entry.facingRight
          );
        }
        animMode = isActive ? 'sitting_active' : 'sitting';
      } else {
        // WORKING_STAND
        entry.trailLine.visible = false;
        entry.destMarker.visible = false;
        const aim = entry.lookAtTarget
          ? entry.lookAtTarget
          : entry.agent.homeLookAt3D
            ? { x: entry.agent.homeLookAt3D[0], z: entry.agent.homeLookAt3D[2] }
            : null;
        if (aim) {
          const dx = aim.x - entry.root.position.x;
          const dz = aim.z - entry.root.position.z;
          entry.facingRight = this._computeFacingRight(dx, dz, entry.facingRight);
        }
        animMode = isActive ? 'active' : 'idle';
      }

      entry.pixelRig.updateFrame(animMode, t + idx * 0.23, entry.facingRight);

      const pulse = isProcessingNow ? 1 + Math.sin(t * 5 + idx) * 0.12 : 1;
      entry.ring.scale.setScalar(pulse);
      entry.glowDisk.scale.setScalar(pulse);
      entry.ringMat.opacity = isFocused ? 0.9 : 0.52;
      entry.glowDiskMat.opacity = isFocused ? 0.28 : 0.14;

      if (agentId === this.selectedAgentId) {
        entry.selectRing.scale.setScalar(1 + Math.sin(t * 4) * 0.07);
      }
      if (entry.hasAlert && entry.alertSprite) {
        entry.alertSprite.position.y = 2.16 + Math.sin(t * 8 + idx) * 0.06;
      }

      // Ẩn mượt các Agent đang ở tầng cao hơn khi người dùng bật chế độ xem tách tầng
      const curFloor = getFloorFromY(entry.root.position.y);
      const activeFloor = this.officeScene.activeFloor || 0;
      const isVisibleFloor = activeFloor === 0 || curFloor <= activeFloor;
      entry.root.visible = isVisibleFloor;
      if (!isVisibleFloor) {
        entry.trailLine.visible = false;
        entry.destMarker.visible = false;
      }
    }

    // Chống đè nhãn 2 chiều khi các Agent đứng hoặc ngồi gần nhau
    const entriesList = Array.from(this.agentEntries.values());
    for (let i = 0; i < entriesList.length; i++) {
      let tier = 0;
      let shiftX = 0;
      const a = entriesList[i];
      for (let j = 0; j < i; j++) {
        const b = entriesList[j];
        const dx = a.root.position.x - b.root.position.x;
        const dz = a.root.position.z - b.root.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.6) {
          tier++;
          shiftX += dx >= 0 ? 0.16 : -0.16;
        }
      }
      const isTop =
        a.agent.id === this.selectedAgentId ||
        a.agent.id === this.hoveredAgentId ||
        a.agent.status === AGENT_STATUS.PROCESSING;
      const targetBadgeY = (isTop ? 2.12 : 1.96) + (tier % 3) * 0.28;
      const clampedX = Math.max(-0.32, Math.min(0.32, shiftX));
      a.badge.position.y += (targetBadgeY - a.badge.position.y) * 0.16;
      a.badge.position.x += (clampedX - a.badge.position.x) * 0.16;
    }

    if (this.followAgentId) {
      const fEntry = this.agentEntries.get(this.followAgentId);
      if (fEntry && !this.officeScene._cameraAnim) {
        const target = this.officeScene.controls.target;
        const desired = new THREE.Vector3(
          fEntry.root.position.x,
          fEntry.root.position.y + 1.0,
          fEntry.root.position.z
        );
        const delta = desired.clone().sub(target).multiplyScalar(0.08);
        target.add(delta);
        this.officeScene.camera.position.add(delta);
      }
    }

    for (const b of this.activeBeams) {
      const a = this.agentEntries.get(b.fromId);
      const c = this.agentEntries.get(b.toId);
      if (a && c) {
        const p0 = new THREE.Vector3(a.root.position.x, a.root.position.y + 1.15, a.root.position.z);
        const p2 = new THREE.Vector3(c.root.position.x, c.root.position.y + 1.15, c.root.position.z);
        const mid = p0.clone().add(p2).multiplyScalar(0.5);
        mid.y = Math.max(p0.y, p2.y) + 2.4;

        const pos = b.line.geometry.attributes.position;
        const segs = b.segments || 24;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const inv = 1 - u;
          const x = inv * inv * p0.x + 2 * inv * u * mid.x + u * u * p2.x;
          const y = inv * inv * p0.y + 2 * inv * u * mid.y + u * u * p2.y;
          const z = inv * inv * p0.z + 2 * inv * u * mid.z + u * u * p2.z;
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;

        if (b.packets) {
          for (const pkt of b.packets) {
            const u = (t * 0.72 + pkt.offset) % 1;
            const inv = 1 - u;
            pkt.mesh.position.set(
              inv * inv * p0.x + 2 * inv * u * mid.x + u * u * p2.x,
              inv * inv * p0.y + 2 * inv * u * mid.y + u * u * p2.y,
              inv * inv * p0.z + 2 * inv * u * mid.z + u * u * p2.z
            );
            pkt.mesh.rotation.y = t * 4.0;
            pkt.mesh.rotation.x = t * 2.8;
          }
        }
      }
    }
  }
}
