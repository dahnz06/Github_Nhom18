import * as THREE from 'three';
import { createPixelCharacterSprite } from '../scene/PixelArtCharacterFactory.js';
import { getFloorFromY } from '../config/floors.js';
import { officeDialogueService } from './OfficeDialogueService.js';

const CINE_SCENES = [
  {
    id: 1,
    timeLabel: '0–12s',
    title: 'Cảnh 1/7 · Ngoại thất La Samaritaine NOVA TECH',
    narration: 'Chào mừng đến với NOVA TECH – Trụ sở 4 tầng lấy cảm hứng từ La Samaritaine Paris, kết hợp hai cánh Art Deco đá vôi giật cấp và Art Nouveau khung sắt viền men vàng.',
    durationMs: 12000,
    floor: 0,
    camMode: 'intro',
    waypoints: [[-10.8, 0, 20.5], [-10.8, 0, 14.5]],
  },
  {
    id: 2,
    timeLabel: '12–25s',
    title: 'Cảnh 2/7 · Sảnh Lễ Tân & Tiếp đón Đối tác',
    narration: 'Tại Sảnh Lễ Tân tầng 1, đối tác và nhãn hàng được đón tiếp chuyên nghiệp và kết nối trực tiếp tới các bộ phận chuyên môn.',
    dialogue: { staffId: 'NV-01', speaker: 'Lễ tân (Trần Minh Thư)', line: 'Xin chào! Chào mừng quý đối tác đến với NOVA TECH.' },
    durationMs: 13000,
    floor: 1,
    camMode: 'follow',
    waypoints: [[-10.8, 0, 8.2], [-8.8, 0, 6.5], [1.4, 0, -2.5], [12.5, 0, -8.2]],
  },
  {
    id: 3,
    timeLabel: '25–42s',
    title: 'Cảnh 3/7 · Kinh Doanh, CRM & Chiến lược Marketing',
    narration: 'Đội ngũ Kinh doanh, Chăm sóc khách hàng và Marketing phối hợp nghiên cứu thị trường, lập kế hoạch và xây dựng thông điệp chiến dịch.',
    dialogue: { staffId: 'NV-10', speaker: 'Trưởng nhóm Marketing (Võ Gia Huy)', line: 'Chiến dịch lần này cần một ý tưởng sáng tạo đúng nhóm khách hàng mục tiêu.' },
    durationMs: 17000,
    floor: 2,
    camMode: 'follow',
    waypoints: [[12.5, 4.8, -8.2], [0.8, 4.8, -8.2], [-4.5, 4.8, -7.2], [-4.5, 4.8, -1.5]],
  },
  {
    id: 4,
    timeLabel: '42–60s',
    title: 'Cảnh 4/7 · Studio Media & Dựng Phim 4K',
    narration: 'Studio Quay phim và Phòng Dựng phim VFX là nơi ý tưởng được hiện thực hóa thành TVC 4K, podcast và các sản phẩm truyền thông đa kênh.',
    dialogue: { staffId: 'NV-41', speaker: 'Đạo diễn sản xuất (Nguyễn Tuấn Khải)', line: 'Kiểm tra ánh sáng và âm thanh lần cuối. Chúng ta bắt đầu cảnh quay!' },
    durationMs: 18000,
    floor: 2,
    camMode: 'follow',
    waypoints: [[0.8, 4.8, -1.5], [5.8, 4.8, 1.2], [7.2, 4.8, 2.2]],
  },
  {
    id: 5,
    timeLabel: '60–78s',
    title: 'Cảnh 5/7 · Phối hợp Liên phòng ban & 7 AI Agent',
    narration: 'Tại NOVA TECH, 46 nhân sự cùng 7 AI Agent chuyên trách phối hợp nhịp nhàng từ tiếp nhận Brief đến sản xuất và kiểm soát chất lượng.',
    dialogue: { staffId: 'NV-06', speaker: 'Chuyên viên Kinh doanh (Hoàng Gia Minh)', line: 'Bản yêu cầu chiến dịch đã hoàn tất, em chuyển sang phòng Marketing triển khai ngay ạ.' },
    durationMs: 18000,
    floor: 2,
    camMode: 'follow',
    collab: true,
    waypoints: [[1.2, 4.8, 2.2], [0.8, 4.8, -5.0], [12.5, 4.8, -8.2]],
  },
  {
    id: 6,
    timeLabel: '78–100s',
    title: 'Cảnh 6/7 · Khu Cộng tác & Sản phẩm Truyền thông',
    narration: 'Các sản phẩm từ Xưởng Video AI và phòng sáng tạo được trình chiếu trực quan ngay trong tòa nhà và đồng bộ ra hệ thống Billboard ngoài phố.',
    durationMs: 22000,
    floor: 1,
    camMode: 'showroom',
    waypoints: [[12.5, 0, -8.2], [13.5, 0, 4.0], [15.8, 0, 10.5]],
  },
  {
    id: 7,
    timeLabel: '100–110s',
    title: 'Cảnh 7/7 · Vườn Sân Thượng & Mái Vòm Kính Verrière',
    narration: 'Camera bay qua khu vườn sân thượng và mái vòm kính Verrière, khép lại hành trình khám phá NOVA TECH – kết nối con người, tối ưu quy trình, bứt phá sáng tạo!',
    durationMs: 10000,
    floor: 0,
    camMode: 'outro',
    waypoints: [[15.8, 0, 10.5]],
  },
];

/**
 * Chế độ Video Giới thiệu Doanh nghiệp 110 giây (CINEMATIC TOUR MODE)
 * với nhân vật chính NOVA TOUR GUIDE đi xuyên suốt 7 cảnh & camera bám góc nhìn thứ ba.
 */
export class CinematicTourController {
  constructor({ officeScene, staffRenderer }) {
    this.officeScene = officeScene;
    this.staffRenderer = staffRenderer;

    this.isActive = false;
    this.isPaused = false;
    this.speed = 1;
    this.voiceEnabled = true;
    this.subtitlesEnabled = true;
    this.cleanMode = true;
    this.sceneIndex = 0;
    this._timer = null;
    this._subTimer = null;
    this._savedCamPos = null;
    this._savedCamTarget = null;

    // Nhân vật chính NOVA TOUR GUIDE
    this.guideGroup = new THREE.Group();
    this.guideGroup.visible = false;
    this.guideRig = createPixelCharacterSprite({
      isAgent: false,
      isSitting: false,
      tier: 'staff',
      propTag: 'tablet',
      skin: 0xf4cbb2,
      hairStyle: 'sidepart',
      hairColor: 0x0f172a,
      outfit: 0x1e3a8a, // Polo xanh navy
      pants: 0x0f172a,
      tie: 0x06b6d4,
    });
    this.guideGroup.add(this.guideRig.spriteRoot);
    this.officeScene.scene.add(this.guideGroup);

    this._waypoints = [];
    this._wpIndex = 0;
    this._facingRight = true;
    this._camRight = new THREE.Vector3();

    this.overlayEl = document.getElementById('cine-overlay');
    this.badgeEl = document.getElementById('cine-badge');
    this.titleEl = document.getElementById('cine-title');
    this.descEl = document.getElementById('cine-desc');
    this.progressEl = document.getElementById('cine-progress-fill');
    this.pauseBtn = document.getElementById('cine-pause-btn');
    this.restartBtn = document.getElementById('cine-restart-btn');
    this.skipBtn = document.getElementById('cine-skip-btn');
    this.speedBtn = document.getElementById('cine-speed-btn');
    this.voiceBtn = document.getElementById('cine-voice-btn');
    this.subBtn = document.getElementById('cine-sub-btn');
    this.hudBtn = document.getElementById('cine-hud-btn');
    this.fsBtn = document.getElementById('cine-fs-btn');
    this.exitBtn = document.getElementById('cine-exit-btn');

    this._bindEvents();
    this._bindTick();
  }

  _bindEvents() {
    this.pauseBtn?.addEventListener('click', () => this.togglePause());
    this.restartBtn?.addEventListener('click', () => this.start());
    this.skipBtn?.addEventListener('click', () => this.goToScene(this.sceneIndex + 1));
    this.speedBtn?.addEventListener('click', () => {
      this.speed = this.speed === 1 ? 1.5 : this.speed === 1.5 ? 2 : this.speed === 2 ? 0.5 : 1;
      if (this.speedBtn) this.speedBtn.textContent = `⏩ ${this.speed}x`;
    });
    this.voiceBtn?.addEventListener('click', () => {
      this.voiceEnabled = !this.voiceEnabled;
      officeDialogueService.setMuted(!this.voiceEnabled);
      if (this.voiceBtn) {
        this.voiceBtn.textContent = this.voiceEnabled ? '🔊' : '🔇';
        this.voiceBtn.classList.toggle('active', this.voiceEnabled);
      }
    });
    this.subBtn?.addEventListener('click', () => {
      this.subtitlesEnabled = !this.subtitlesEnabled;
      officeDialogueService.setSubtitlesEnabled(this.subtitlesEnabled);
      if (this.subBtn) {
        this.subBtn.textContent = this.subtitlesEnabled ? '💬 Phụ đề: BẬT' : '💬 Phụ đề: TẮT';
        this.subBtn.classList.toggle('active', this.subtitlesEnabled);
      }
    });
    this.hudBtn?.addEventListener('click', () => {
      this.cleanMode = !this.cleanMode;
      document.body.classList.toggle('tour-clean-mode', this.cleanMode);
      if (this.hudBtn) {
        this.hudBtn.textContent = this.cleanMode ? '👁️' : '🎥';
        this.hudBtn.classList.toggle('active', this.cleanMode);
      }
    });
    this.fsBtn?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    this.exitBtn?.addEventListener('click', () => this.stop());
  }

  _bindTick() {
    this.officeScene.onTick((t, dt = 0.016) => {
      if (!this.isActive || this.isPaused) return;
      const sc = CINE_SCENES[this.sceneIndex];
      if (!sc) return;

      let animMode = sc.camMode === 'showroom' && this._wpIndex >= this._waypoints.length ? 'active' : 'idle';
      if (this._wpIndex < this._waypoints.length) {
        const target = this._waypoints[this._wpIndex];
        const dx = target[0] - this.guideGroup.position.x;
        const dy = target[1] - this.guideGroup.position.y;
        const dz = target[2] - this.guideGroup.position.z;
        const dist = Math.hypot(dx, dy, dz);
        const walkSpeed = 2.6 * this.speed * dt;

        if (dist > 0.14) {
          const step = Math.min(walkSpeed, dist);
          this.guideGroup.position.x += (dx / dist) * step;
          this.guideGroup.position.y += (dy / dist) * step;
          this.guideGroup.position.z += (dz / dist) * step;
          this._camRight.set(1, 0, 0).applyQuaternion(this.officeScene.camera.quaternion);
          this._camRight.y = 0;
          this._camRight.normalize();
          const dot = dx * this._camRight.x + dz * this._camRight.z;
          if (dot < -0.04) this._facingRight = false;
          else if (dot > 0.04) this._facingRight = true;
          animMode = 'walk';
        } else {
          this.guideGroup.position.set(target[0], target[1], target[2]);
          this._wpIndex += 1;
        }
      }

      this.guideRig.updateFrame(animMode, t, this._facingRight);

      // Camera cinematic góc nhìn thứ ba bám mượt theo NOVA TOUR GUIDE
      const cam = this.officeScene.camera;
      const ctrl = this.officeScene.controls;
      if (!cam || !ctrl) return;

      const gx = this.guideGroup.position.x;
      const gy = this.guideGroup.position.y;
      const gz = this.guideGroup.position.z;
      const lerpAlpha = 1 - Math.exp(-3.0 * dt);

      if (sc.camMode === 'intro') {
        const desiredPos = new THREE.Vector3(gx - 8, gy + 12, gz + 18);
        const desiredTgt = new THREE.Vector3(gx, gy + 2.2, gz - 4);
        cam.position.lerp(desiredPos, lerpAlpha * 0.6);
        ctrl.target.lerp(desiredTgt, lerpAlpha * 0.8);
      } else if (sc.camMode === 'outro') {
        const desiredPos = new THREE.Vector3(-32, 26, 38);
        const desiredTgt = new THREE.Vector3(0, 9.0, 0);
        cam.position.lerp(desiredPos, lerpAlpha * 0.55);
        ctrl.target.lerp(desiredTgt, lerpAlpha * 0.7);
      } else if (sc.camMode === 'showroom' && this._wpIndex >= this._waypoints.length) {
        const desiredPos = new THREE.Vector3(gx - 5.2, gy + 3.8, gz + 5.2);
        const desiredTgt = new THREE.Vector3(18.2, 1.4, 10.5);
        cam.position.lerp(desiredPos, lerpAlpha);
        ctrl.target.lerp(desiredTgt, lerpAlpha);
      } else {
        const desiredPos = new THREE.Vector3(gx + 5.8, gy + 5.0, gz + 7.2);
        const desiredTgt = new THREE.Vector3(gx, gy + 1.2, gz);
        cam.position.lerp(desiredPos, lerpAlpha);
        ctrl.target.lerp(desiredTgt, lerpAlpha);
      }
      cam.lookAt(ctrl.target);
    });
  }

  start() {
    this._savedCamPos = this.officeScene.camera.position.toArray();
    this._savedCamTarget = this.officeScene.controls.target.toArray();
    this.isActive = true;
    this.isPaused = false;
    this.cleanMode = true;
    document.body.classList.add('tour-clean-mode');
    if (this.hudBtn) {
      this.hudBtn.textContent = '👁️';
      this.hudBtn.classList.add('active');
    }
    if (this.pauseBtn) this.pauseBtn.textContent = '⏸ Tạm dừng';
    this.guideGroup.visible = true;
    this.guideGroup.position.set(-10.8, 0, 20.5);
    this.overlayEl?.classList.remove('hidden');
    this.goToScene(0);
  }

  togglePause() {
    if (!this.isActive) return;
    this.isPaused = !this.isPaused;
    if (this.pauseBtn) this.pauseBtn.textContent = this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng';
    if (this.isPaused) {
      clearTimeout(this._timer);
      clearTimeout(this._subTimer);
      officeDialogueService.stop();
    } else {
      this._scheduleNext(CINE_SCENES[this.sceneIndex]?.durationMs || 15000);
    }
  }

  stop() {
    this.isActive = false;
    this.isPaused = false;
    clearTimeout(this._timer);
    clearTimeout(this._subTimer);
    officeDialogueService.stop();
    this.guideGroup.visible = false;
    this.staffRenderer?.resetAllToHome();
    document.body.classList.remove('tour-clean-mode');
    this.overlayEl?.classList.add('hidden');
    this.officeScene.setActiveFloor(0, false);
    if (this._savedCamPos && this._savedCamTarget) {
      this.officeScene.focusCamera(this._savedCamPos, this._savedCamTarget, 850);
    }
  }

  goToScene(idx) {
    if (!this.isActive) return;
    clearTimeout(this._timer);
    clearTimeout(this._subTimer);
    officeDialogueService.stop();

    if (idx >= CINE_SCENES.length) {
      this.stop();
      return;
    }

    this.sceneIndex = Math.max(0, idx);
    const sc = CINE_SCENES[this.sceneIndex];
    this._waypoints = sc.waypoints.map((p) => [...p]);
    this._wpIndex = 0;

    if (this.sceneIndex === 0) {
      this.guideGroup.position.set(-10.8, 0, 20.5);
    } else if (sc.waypoints.length > 0 && Math.abs(this.guideGroup.position.y - sc.waypoints[0][1]) > 0.5) {
      this.guideGroup.position.set(...sc.waypoints[0]);
    }

    this.officeScene.setActiveFloor(sc.floor, false);
    if (this.badgeEl) this.badgeEl.textContent = `Cảnh ${sc.id}/7 · ${sc.timeLabel}`;
    if (this.titleEl) this.titleEl.textContent = sc.title;
    if (this.descEl) this.descEl.textContent = sc.narration;
    if (this.progressEl) this.progressEl.style.width = `${((this.sceneIndex + 1) / CINE_SCENES.length) * 100}%`;

    if (sc.collab) {
      this.staffRenderer?.moveStaffToZone('NV-06', 'kv5-marketing', { speedScale: 1.3 });
      this.staffRenderer?.moveStaffToZone('NV-41', 'kv11-studio', { speedScale: 1.2 });
    }

    if (this.voiceEnabled) {
      officeDialogueService.speakCustomLine(null, 'NOVA TOUR GUIDE', sc.narration, null, 0.98);
      if (sc.dialogue) {
        this._subTimer = setTimeout(() => {
          if (!this.isActive || this.isPaused) return;
          this.staffRenderer?.showSpeechBubble(sc.dialogue.staffId, sc.dialogue.line);
          officeDialogueService.speakCustomLine(sc.dialogue.staffId, sc.dialogue.speaker, sc.dialogue.line, null, 1.04);
        }, Math.round(7800 / this.speed));
      }
    }

    this._scheduleNext(sc.durationMs);
  }

  _scheduleNext(ms) {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      if (!this.isActive || this.isPaused) return;
      this.goToScene(this.sceneIndex + 1);
    }, Math.round(ms / this.speed));
  }
}
