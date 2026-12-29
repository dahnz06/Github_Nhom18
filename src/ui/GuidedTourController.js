import { OFFICE_ZONES, getZoneCameraFocus } from '../config/zones.js';
import { officeDialogueService, vietnamizeForVietnameseTTS } from './OfficeDialogueService.js';

const TOUR_STOPS = [
  {
    badge: 'Cảnh 01/11 · 12s · Giới thiệu',
    title: 'HỆ THỐNG QUẢN TRỊ CÔNG TY TRUYỀN THÔNG NOVA TECH',
    text: 'Chào mừng quý vị đến với NOVA TECH – hệ thống quản trị công ty truyền thông thông minh, tích hợp không gian văn phòng 3D và trí tuệ nhân tạo. Đây là mô hình doanh nghiệp được xây dựng nhằm mô phỏng hoạt động quản trị, phối hợp nhân sự và sản xuất truyền thông trong môi trường số.',
    floor: 0,
    zoneId: null,
    cameraPos: [34, 24, 38],
    cameraTarget: [0, 9.0, 0],
    motion: 'dolly_in',
    durationMs: 12000,
  },
  {
    badge: 'Cảnh 02/11 · 15s · Kiến trúc La Samaritaine',
    title: 'Hai cánh Art Deco – Art Nouveau & Mái Vòm Kính Verrière',
    text: 'Trụ sở NOVA TECH 4 tầng mang dấu ấn La Samaritaine Paris với cánh trái Art Deco đá vôi giật cấp, cánh phải Art Nouveau khung sắt viền men vàng, vườn sân thượng và mái vòm kính Verrière.',
    floor: 0,
    zoneId: null,
    cameraPos: [34, 22, 36],
    cameraTarget: [0, 8.0, 0],
    motion: 'orbit',
    durationMs: 15000,
  },
  {
    badge: 'Cảnh 03/11 · 18s · Tầng 1',
    title: 'Kinh doanh & Khách hàng (Sảnh Lễ Tân – Account – CRM)',
    text: 'Đây là khu vực tiếp nhận và quản lý khách hàng. Đội ngũ kinh doanh và Account chịu trách nhiệm tư vấn, tiếp nhận yêu cầu, xây dựng Brief và kết nối khách hàng với các bộ phận chuyên môn.',
    floor: 1,
    zoneId: 'kv1-reception',
    beam: ['nova-sales', 'nova-crm', 0x3b82f6],
    motion: 'orbit_slow',
    dialogue: [
      { staffId: 'NV-06', speaker: 'Hoàng Gia Minh (Account)', line: 'Khách hàng vừa gửi yêu cầu triển khai chiến dịch quảng cáo. Em đã tổng hợp Brief và chuyển sang phòng Marketing.' },
      { staffId: 'NV-08', speaker: 'Đặng Thảo Vy (CRM)', line: 'Được rồi, mình sẽ tiếp nhận thông tin và lập kế hoạch ban đầu.' },
    ],
    durationMs: 18000,
  },
  {
    badge: 'Cảnh 04/11 · 18s · Tầng 2',
    title: 'Phòng Chiến lược Marketing & Nghiên cứu Thị trường',
    text: 'Phòng Marketing chịu trách nhiệm nghiên cứu thị trường, xác định đối tượng khách hàng, xây dựng chiến lược và đề xuất các kênh truyền thông phù hợp với mục tiêu của từng dự án.',
    floor: 2,
    zoneId: 'kv5-marketing',
    beam: ['nova-marketing', 'nova-sales', 0x8b5cf6],
    motion: 'orbit_slow',
    dialogue: [
      { staffId: 'NV-10', speaker: 'Võ Gia Huy (Trưởng nhóm Marketing)', line: 'Chúng ta cần xác định đúng nhóm khách hàng mục tiêu trước khi triển khai chiến dịch.' },
      { staffId: 'NV-25', speaker: 'Cao Thu Trang (Phân tích)', line: 'Em đang tổng hợp dữ liệu và so sánh hiệu quả các kênh truyền thông.' },
    ],
    durationMs: 18000,
  },
  {
    badge: 'Cảnh 05/11 · 17s · Tầng 2',
    title: 'Phòng Sáng tạo Nội dung (Content) & Thiết kế (Design)',
    text: 'Tại khu vực sáng tạo, đội ngũ Content và Design phối hợp xây dựng nội dung, kịch bản, hình ảnh và các sản phẩm trực quan. Đây là bước chuyển hóa chiến lược truyền thông thành những sản phẩm cụ thể.',
    floor: 2,
    zoneId: 'kv5-marketing',
    motion: 'dolly_in',
    dialogue: [
      { staffId: 'NV-12', speaker: 'Phan Đức Duy (Content Creator)', line: 'Em đã hoàn thành bản nội dung đầu tiên cho chiến dịch.' },
      { staffId: 'NV-11', speaker: 'Trịnh Mai Phương (Designer)', line: 'Em sẽ dựa trên thông điệp đó để hoàn thiện hình ảnh và bộ nhận diện.' },
    ],
    durationMs: 17000,
  },
  {
    badge: 'Cảnh 06/11 · 20s · Tầng 2–3',
    title: 'Studio Media, Quay phim & Hậu kỳ Dựng phim 4K',
    text: 'Studio Media là nơi các ý tưởng được chuyển thành sản phẩm hình ảnh và video. Ekip sản xuất thực hiện quay phim, chụp ảnh, xử lý âm thanh và hậu kỳ để tạo ra sản phẩm hoàn chỉnh.',
    floor: 2,
    zoneId: 'kv11-studio',
    motion: 'orbit_slow',
    dialogue: [
      { staffId: 'NV-41', speaker: 'Nguyễn Tuấn Khải (Producer)', line: 'Kiểm tra ánh sáng và âm thanh lần cuối. Chuẩn bị bắt đầu cảnh quay.' },
      { staffId: 'NV-43', speaker: 'Trần Hữu Phước (Camera Operator)', line: 'Thiết bị đã sẵn sàng. Có thể bắt đầu.' },
    ],
    durationMs: 20000,
  },
  {
    badge: 'Cảnh 07/11 · 17s · Tầng 3',
    title: 'KV 12 · Phòng Dựng Phim, Kỹ Xảo VFX & Truyền Thông',
    text: 'Đội ngũ hậu kỳ VFX và truyền thông phụ trách dựng phim 4K, chỉnh màu, triển khai nội dung đa nền tảng và phân tích chỉ số hiệu quả chiến dịch.',
    floor: 3,
    zoneId: 'kv12-postprod',
    beam: ['nova-technical', 'nova-marketing', 0x06b6d4],
    motion: 'orbit_slow',
    dialogue: [
      { staffId: 'NV-44', speaker: 'Trần Quốc Trung (Media & Ads)', line: 'Chiến dịch đã bắt đầu triển khai. Em đang theo dõi lượt tiếp cận và tỷ lệ tương tác.' },
      { staffId: 'NV-19', speaker: 'Lê Hoàng Nam (Trưởng nhóm)', line: 'Tiếp tục cập nhật kết quả để mình đánh giá và điều chỉnh ngân sách nếu cần.' },
    ],
    durationMs: 17000,
  },
  {
    badge: 'Cảnh 08/11 · 18s · Tầng 4',
    title: 'Trung tâm Điều hành (Giám đốc Bùi Đức Anh · PGĐ Hoàng Việt Anh)',
    text: 'Đây là trung tâm điều hành NOVA TECH tại Tầng 4, nơi Ban Giám đốc cùng bộ phận Tài chính và Nhân sự giám sát tiến độ, kiểm soát ngân sách và ra quyết định chiến lược.',
    floor: 4,
    zoneId: 'kv2-director',
    beam: ['nova-director', 'nova-finance', 0xf59e0b],
    motion: 'orbit_slow',
    dialogue: [
      { staffId: 'NV-03', speaker: 'Bùi Đức Anh (Giám đốc)', line: 'Chúng ta cần kiểm soát tiến độ và ngân sách của từng dự án. Các phòng ban cập nhật kết quả lên hệ thống nhé.' },
      { staffId: 'NV-04', speaker: 'Hoàng Việt Anh (Phó Giám đốc)', line: 'Đã rõ. Em sẽ tổng hợp tiến độ và báo cáo lại.' },
    ],
    durationMs: 18000,
  },
  {
    badge: 'Cảnh 09/11 · 25s · Trọng tâm Phối hợp',
    title: 'Mô phỏng Phối hợp Liên phòng ban (Quy trình Chiến dịch Truyền thông)',
    text: 'Điểm quan trọng của NOVA TECH là khả năng kết nối các phòng ban. Từ khi tiếp nhận yêu cầu, lập kế hoạch, sáng tạo nội dung đến sản xuất và triển khai truyền thông, các nhiệm vụ được điều phối trong một quy trình thống nhất.',
    floor: 0,
    zoneId: null,
    cameraPos: [30, 20, 32],
    cameraTarget: [0, 7.5, 0],
    motion: 'orbit',
    isCollaborationScene: true,
    durationMs: 25000,
  },
  {
    badge: 'Cảnh 10/11 · 18s · AI Multi-Agent',
    title: 'Trung tâm AI Multi-Agent (7 Trợ lý Chuyên trách)',
    text: 'NOVA TECH tích hợp hệ thống 7 AI Agent với NOVA Director điều phối Sales, CRM, Marketing, Finance, HR và Technical, hỗ trợ phân tích dữ liệu và ra quyết định nhanh chóng.',
    floor: 4,
    zoneId: 'kv9-meeting',
    beam: ['nova-director', 'nova-technical', 0x22d3ee],
    motion: 'orbit',
    durationMs: 18000,
  },
  {
    badge: 'Cảnh 11/11 · 12s · Kết thúc',
    title: 'HỆ THỐNG QUẢN TRỊ CÔNG TY TRUYỀN THÔNG NOVA TECH',
    text: 'KẾT NỐI CON NGƯỜI – TỐI ƯU QUY TRÌNH – PHÁT TRIỂN SÁNG TẠO. Chuyến tham quan NOVA TECH xin được khép lại tại đây. Cảm ơn quý vị đã trải nghiệm mô hình doanh nghiệp truyền thông thông minh của chúng tôi.',
    floor: 0,
    zoneId: null,
    cameraPos: [-36, 32, 38],
    cameraTarget: [0, 11.5, 0],
    motion: 'dolly_out',
    durationMs: 12000,
  },
];

/**
 * Bộ điều khiển Chế độ Tham quan 3D Chuyên nghiệp (11 Cảnh Cinematic · ~3 phút 10 giây)
 * Kèm điều khiển Trước/Tiếp/Tạm dừng, Ẩn HUD, Tên NV, Âm lượng, Toàn màn hình và Phối hợp Cảnh 09.
 */
export class GuidedTourController {
  constructor({ officeScene, zoneBuilder, agentRenderer, staffRenderer = null, onToggleTourBtn = null }) {
    this.officeScene = officeScene;
    this.zoneBuilder = zoneBuilder;
    this.agentRenderer = agentRenderer;
    this.staffRenderer = staffRenderer;
    this.onToggleTourBtn = onToggleTourBtn;

    this.isActive = false;
    this.isPaused = false;
    this.voiceEnabled = true;
    this.volume = 0.85;
    this.currentIndex = 0;
    this._timer = null;
    this._collabTimers = [];
    this._voices = [];
    this._selectedVoiceName = '';
    this._currentAudio = null;
    this._speechToken = 0;
    this._savedCamPos = null;
    this._savedCamTarget = null;
    this.cleanMode = true;
    this.labelsVisible = false;

    this.overlayEl = document.getElementById('tour-overlay');
    this.badgeEl = document.getElementById('tour-step-badge');
    this.titleEl = document.getElementById('tour-step-title');
    this.descEl = document.getElementById('tour-step-desc');
    this.progressEl = document.getElementById('tour-progress-fill');
    this.prevBtn = document.getElementById('tour-prev-btn');
    this.pauseBtn = document.getElementById('tour-pause-btn');
    this.nextBtn = document.getElementById('tour-next-btn');
    this.hideHudBtn = document.getElementById('tour-hide-hud-btn');
    this.labelsBtn = document.getElementById('tour-labels-btn');
    this.voiceBtn = document.getElementById('tour-voice-btn');
    this.volumeSlider = document.getElementById('tour-volume-slider');
    this.fullscreenBtn = document.getElementById('tour-fullscreen-btn');
    this.exitBtn = document.getElementById('tour-exit-btn');

    this._loadVoices();
    this._bindEvents();
    this._syncVoiceBtn();
    this._bindCinematicTick();
  }

  _bindCinematicTick() {
    this.officeScene?.onTick((_t, dt = 0.016) => {
      if (!this.isActive || this.isPaused || this.officeScene._cameraAnim) return;
      const stop = TOUR_STOPS[this.currentIndex];
      if (!stop) return;
      const cam = this.officeScene.camera;
      const target = this.officeScene.controls?.target;
      if (!cam || !target) return;

      const dx = cam.position.x - target.x;
      const dz = cam.position.z - target.z;
      const speed = stop.motion === 'orbit' ? 0.14 : 0.065;
      const ang = speed * dt;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      let nx = dx * cosA - dz * sinA;
      let nz = dx * sinA + dz * cosA;

      if (stop.motion === 'dolly_in') {
        nx *= 1 - 0.04 * dt;
        nz *= 1 - 0.04 * dt;
      } else if (stop.motion === 'dolly_out') {
        nx *= 1 + 0.035 * dt;
        nz *= 1 + 0.035 * dt;
      }

      cam.position.x = target.x + nx;
      cam.position.z = target.z + nz;
      cam.lookAt(target);
    });
  }

  _loadVoices() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const refresh = () => {
      this._voices = window.speechSynthesis.getVoices() || [];
    };
    refresh();
    window.speechSynthesis.onvoiceschanged = refresh;
  }

  _pickNativeMaleVietnameseVoice() {
    const voices = this._voices.length > 0 ? this._voices : window.speechSynthesis?.getVoices?.() || [];
    const viVoices = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('vi'));
    if (viVoices.length === 0) return null;

    const maleVi =
      viVoices.find((v) => /namminh|adam|male|\bnam\b|\ban\b/i.test(v.name) && /online|natural/i.test(v.name)) ||
      viVoices.find((v) => /namminh|adam|male|\bnam\b|\ban\b/i.test(v.name)) ||
      viVoices[0];
    if (maleVi) this._selectedVoiceName = maleVi.name;
    return maleVi || null;
  }

  _syncVoiceBtn() {
    if (!this.voiceBtn) return;
    this.voiceBtn.textContent = this.voiceEnabled ? '🔊 Giọng đọc (VI): BẬT' : '🔇 Giọng đọc: TẮT';
    this.voiceBtn.classList.toggle('active', this.voiceEnabled);
  }

  _setSubtitle(speaker, text) {
    const bar = document.getElementById('subtitle-bar');
    if (!bar) return;
    if (!text) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }
    bar.classList.remove('hidden');
    bar.innerHTML = `<span class="subtitle-speaker">🎙️ ${speaker}:</span> <span class="subtitle-text">${text}</span>`;
  }

  _bindEvents() {
    this.prevBtn?.addEventListener('click', () => this.goToStep(this.currentIndex - 1));
    this.nextBtn?.addEventListener('click', () => this.goToStep(this.currentIndex + 1));
    this.exitBtn?.addEventListener('click', () => this.stop());
    this.pauseBtn?.addEventListener('click', () => {
      this.isPaused = !this.isPaused;
      if (this.pauseBtn) {
        this.pauseBtn.textContent = this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng';
      }
      if (this.isPaused) {
        this._clearTimer();
        this._clearCollabTimers();
        this._stopSpeech();
      } else {
        this._scheduleNext(TOUR_STOPS[this.currentIndex]?.durationMs || 15000);
      }
    });
    this.hideHudBtn?.addEventListener('click', () => {
      this.cleanMode = !this.cleanMode;
      document.body.classList.toggle('tour-clean-mode', this.cleanMode);
      if (this.hideHudBtn) {
        this.hideHudBtn.textContent = this.cleanMode ? '👁️ Hiện HUD' : '🎥 Ẩn HUD';
        this.hideHudBtn.classList.toggle('active', this.cleanMode);
      }
    });
    this.labelsBtn?.addEventListener('click', () => {
      this.labelsVisible = !this.labelsVisible;
      window.dispatchEvent(new CustomEvent('nova:toggle-staff-labels', { detail: { show: this.labelsVisible } }));
      if (this.labelsBtn) this.labelsBtn.classList.toggle('active', this.labelsVisible);
    });
    this.volumeSlider?.addEventListener('input', () => {
      this.volume = Math.max(0, Math.min(1, Number(this.volumeSlider.value) || 0));
      officeDialogueService.setVolume(this.volume);
      if (this._currentAudio) this._currentAudio.volume = this.volume;
    });
    this.fullscreenBtn?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    this.voiceBtn?.addEventListener('click', () => {
      this.voiceEnabled = !this.voiceEnabled;
      this._syncVoiceBtn();
      if (this.voiceEnabled && this.isActive) {
        const stop = TOUR_STOPS[this.currentIndex];
        if (stop) this._speak(`${stop.title}. ${stop.text}`);
      } else {
        this._stopSpeech();
      }
    });
  }

  toggle() {
    if (this.isActive) this.stop();
    else this.start();
  }

  start() {
    this._savedCamPos = this.officeScene?.camera ? this.officeScene.camera.position.toArray() : null;
    this._savedCamTarget = this.officeScene?.controls ? this.officeScene.controls.target.toArray() : null;
    this.isActive = true;
    this.isPaused = false;
    this.cleanMode = true;
    document.body.classList.add('tour-clean-mode');
    if (this.hideHudBtn) {
      this.hideHudBtn.textContent = '👁️ Hiện HUD';
      this.hideHudBtn.classList.add('active');
    }
    if (this.pauseBtn) this.pauseBtn.textContent = '⏸ Tạm dừng';
    this.overlayEl?.classList.remove('hidden');
    this.onToggleTourBtn?.(true);
    this.goToStep(0);
  }

  stop() {
    this.isActive = false;
    this.isPaused = false;
    this.cleanMode = false;
    document.body.classList.remove('tour-clean-mode');
    if (this.hideHudBtn) {
      this.hideHudBtn.textContent = '🎥 Ẩn HUD';
      this.hideHudBtn.classList.remove('active');
    }
    this._clearTimer();
    this._clearCollabTimers();
    this._stopSpeech();
    this._setSubtitle('', '');
    this.staffRenderer?.resetAllToHome();
    this.overlayEl?.classList.add('hidden');
    this.agentRenderer?.clearDataBeams();
    this.zoneBuilder?.highlightZone(null);
    this.officeScene?.setActiveFloor(0, false);
    if (this._savedCamPos && this._savedCamTarget) {
      this.officeScene?.focusCamera(this._savedCamPos, this._savedCamTarget, 900);
    }
    this.onToggleTourBtn?.(false);
  }

  _clearCollabTimers() {
    for (const id of this._collabTimers) clearTimeout(id);
    this._collabTimers = [];
  }

  _runScene09Collaboration() {
    this._clearCollabTimers();
    if (!this.staffRenderer) return;
    const events = [
      { ms: 800, staffId: 'NV-06', zone: 'kv5-marketing', speaker: 'Account (Hoàng Gia Minh)', line: 'Đây là Brief của khách hàng. Nhờ phòng Marketing xây dựng phương án triển khai.' },
      { ms: 5200, staffId: 'NV-10', zone: 'kv5-marketing', speaker: 'Marketing (Võ Gia Huy)', line: 'Đã nhận thông tin. Mình sẽ phối hợp cùng Content và Design để phát triển ý tưởng.' },
      { ms: 9600, staffId: 'NV-12', zone: 'kv11-studio', speaker: 'Content (Phan Đức Duy)', line: 'Kịch bản đã hoàn thành. Mình chuyển sang Studio để chuẩn bị sản xuất nhé.' },
      { ms: 14200, staffId: 'NV-41', zone: 'kv11-studio', speaker: 'Producer (Nguyễn Tuấn Khải)', line: 'Đội Media đã nhận kịch bản. Chúng tôi sẽ chuẩn bị buổi quay.' },
      { ms: 18800, staffId: 'NV-04', zone: 'kv2-director', speaker: 'Quản lý Dự án (Hoàng Việt Anh)', line: 'Tôi sẽ cập nhật tiến độ và theo dõi các hạng mục đến khi bàn giao.' },
    ];
    events.forEach((ev) => {
      const tid = setTimeout(() => {
        if (!this.isActive || this.isPaused) return;
        this.staffRenderer.selectStaff(ev.staffId);
        this.staffRenderer.moveStaffToZone(ev.staffId, ev.zone, {
          speedScale: 1.4,
          onArrive: () => this.staffRenderer.showSpeechBubble(ev.staffId, ev.line),
        });
        this.staffRenderer.showSpeechBubble(ev.staffId, ev.line);
        this._setSubtitle(ev.speaker, ev.line);
      }, ev.ms);
      this._collabTimers.push(tid);
    });
  }

  goToStep(idx) {
    if (!this.isActive) return;
    this._clearTimer();
    this._clearCollabTimers();
    this._stopSpeech();
    this.staffRenderer?.hideAllSpeechBubbles();

    const total = TOUR_STOPS.length;
    this.currentIndex = ((idx % total) + total) % total;
    const stop = TOUR_STOPS[this.currentIndex];

    if (this.badgeEl) this.badgeEl.textContent = stop.badge;
    if (this.titleEl) this.titleEl.textContent = stop.title;
    if (this.descEl) this.descEl.textContent = stop.text;
    if (this.progressEl) this.progressEl.style.width = `${((this.currentIndex + 1) / total) * 100}%`;

    this.officeScene.setActiveFloor(stop.floor, false);
    if (stop.zoneId) {
      const zone = OFFICE_ZONES.find((z) => z.id === stop.zoneId);
      if (zone) {
        const focus = getZoneCameraFocus(zone);
        this.officeScene.focusCamera(focus.position, focus.target, 1250);
        this.zoneBuilder.highlightZone(zone.id);
      }
    } else if (stop.cameraPos && stop.cameraTarget) {
      this.officeScene.focusCamera(stop.cameraPos, stop.cameraTarget, 1300);
      this.zoneBuilder.highlightZone(null);
    }

    this.agentRenderer.clearDataBeams();
    if (stop.beam && this.agentRenderer) {
      this.agentRenderer.showDataBeam(stop.beam[0], stop.beam[1], stop.beam[2]);
    }
    if (this.currentIndex === 9 && this.agentRenderer) {
      this.agentRenderer.showDataBeam('nova-director', 'nova-sales', 0x3b82f6);
      this.agentRenderer.showDataBeam('nova-director', 'nova-marketing', 0x8b5cf6);
      this.agentRenderer.showDataBeam('nova-director', 'nova-finance', 0x10b981);
    }

    if (stop.isCollaborationScene) {
      this._runScene09Collaboration();
    } else if (Array.isArray(stop.dialogue) && stop.dialogue.length > 0) {
      stop.dialogue.forEach((d, i) => {
        const tid = setTimeout(() => {
          if (!this.isActive || this.isPaused) return;
          this.staffRenderer?.showSpeechBubble(d.staffId, d.line);
          this._setSubtitle(d.speaker, d.line);
        }, 1200 + i * 5200);
        this._collabTimers.push(tid);
      });
    } else {
      this._setSubtitle('Thuyết minh NOVA TECH', stop.text);
    }

    if (this.voiceEnabled) {
      if (!this.isPaused) {
        this._scheduleNext(Math.max(stop.durationMs || 15000, 38000));
      }
      const dialogueText = Array.isArray(stop.dialogue)
        ? ' ' + stop.dialogue.map((d) => `${d.speaker.split('(')[0].trim()} nói: ${d.line}`).join(' ')
        : '';
      this._speak(`${stop.title}. ${stop.text}${dialogueText}`, () => {
        if (this.isActive && !this.isPaused) {
          this._scheduleNext(1400);
        }
      });
    } else if (!this.isPaused) {
      this._scheduleNext(stop.durationMs || 15000);
    }
  }

  _scheduleNext(ms) {
    this._clearTimer();
    this._timer = setTimeout(() => {
      if (!this.isActive || this.isPaused) return;
      if (this.currentIndex + 1 >= TOUR_STOPS.length) {
        this.stop();
      } else {
        this.goToStep(this.currentIndex + 1);
      }
    }, ms);
  }

  _clearTimer() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }

  _vietnamizeForSpeech(text) {
    return vietnamizeForVietnameseTTS(text);
  }

  _splitSpeechChunks(text, maxLen = 160) {
    const words = String(text || '').split(/\s+/);
    const chunks = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > maxLen && cur) {
        chunks.push(cur);
        cur = w;
      } else {
        cur = (cur + ' ' + w).trim();
      }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }

  _playGentleCueTone() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || this.volume <= 0.02) return;
      const ctx = new AudioCtx();
      const t = ctx.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.11);
        g.gain.setValueAtTime(0.001, t + i * 0.11);
        g.gain.exponentialRampToValueAtTime(Math.min(0.12, this.volume * 0.1), t + i * 0.11 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.11 + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t + i * 0.11);
        osc.stop(t + i * 0.11 + 0.3);
      });
      setTimeout(() => ctx.close().catch(() => {}), 700);
    } catch {
      // ignore
    }
  }

  _speak(text, onFinished = null) {
    this._stopSpeech();
    if (!text) {
      if (onFinished) onFinished();
      return;
    }

    const token = ++this._speechToken;
    const spokenText = this._vietnamizeForSpeech(text);
    const nativeMaleVi = this._pickNativeMaleVietnameseVoice();
    this._playGentleCueTone();

    // Chỉ dùng Web Speech API nếu trình duyệt thực sự có giọng Tiếng Việt (tránh đọc bằng giọng Tiếng Anh mặc định)
    if (nativeMaleVi && typeof window !== 'undefined' && window.speechSynthesis) {
      let started = false;
      setTimeout(() => {
        if (token !== this._speechToken) return;
        try {
          window.speechSynthesis.resume?.();
          const utter = new SpeechSynthesisUtterance(spokenText);
          utter.voice = nativeMaleVi;
          utter.lang = 'vi-VN';
          utter.pitch = 0.96;
          utter.rate = 1.08;
          utter.volume = this.volume;
          window.__novaTourUtter = utter; // tránh GC cắt ngang lời đọc trên Chrome/Cốc Cốc
          utter.onstart = () => { started = true; };
          utter.onend = () => {
            if (token === this._speechToken && onFinished) onFinished();
          };
          utter.onerror = () => {
            if (token === this._speechToken) this._playServerVietnameseTts(spokenText, token, onFinished);
          };
          window.speechSynthesis.speak(utter);
          setTimeout(() => {
            if (!started && token === this._speechToken) {
              try { window.speechSynthesis.cancel(); } catch {}
              this._playServerVietnameseTts(spokenText, token, onFinished);
            }
          }, 1200);
        } catch {
          if (token === this._speechToken) this._playServerVietnameseTts(spokenText, token, onFinished);
        }
      }, 75);
      return;
    }

    this._playServerVietnameseTts(spokenText, token, onFinished);
  }

  _playServerVietnameseTts(text, token, onFinished = null) {
    const chunks = this._splitSpeechChunks(text, 160);
    let idx = 0;

    const ttsBase = window.location.hostname.endsWith('.workers.dev')
      ? '/api/tts-vi'
      : 'https://nova-enterprise-3d.ducanhskyy.workers.dev/api/tts-vi';

    const audioQueue = chunks.map((chunk) => {
      const a = new Audio(`${ttsBase}?text=${encodeURIComponent(chunk)}`);
      a.preload = 'auto';
      a.preservesPitch = true;
      a.playbackRate = 1.18;
      a.volume = this.volume;
      return a;
    });

    const playNext = () => {
      if (token !== this._speechToken) return;
      if (idx >= audioQueue.length) {
        if (onFinished) onFinished();
        return;
      }
      const audio = audioQueue[idx++];
      this._currentAudio = audio;
      audio.onended = () => {
        if (token === this._speechToken) playNext();
      };
      audio.onerror = () => {
        if (token === this._speechToken) playNext();
      };
      audio.play().catch(() => {
        if (token === this._speechToken && onFinished) onFinished();
      });
    };

    playNext();
  }

  _stopSpeech() {
    this._speechToken++;
    if (this._currentAudio) {
      try {
        this._currentAudio.pause();
        this._currentAudio.src = '';
      } catch {
        // ignore
      }
      this._currentAudio = null;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
  }
}
