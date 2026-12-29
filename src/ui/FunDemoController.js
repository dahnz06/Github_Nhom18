import { officeDialogueService } from './OfficeDialogueService.js';

const FUN_DEMO_STEPS = [
  // HỒI I — ĐẠI LỘ PARIS & MÀN CHÀO SÂN (CẢNH 1–4)
  {
    phase: '3d',
    badge: 'Hồi I · 1/18 · Drone Bình Minh Paris',
    floor: 0,
    zoneId: null,
    atmosphere: 'day',
    camStart: [-34, 16, 46],
    camEnd: [16, 17, 44],
    targetStart: [0, 10, 8],
    targetEnd: [0, 11, 4],
    line: 'Chào mừng đến với Paris thu nhỏ! Ngắm mặt tiền La Samaritaine hai cánh kín kẽ với bảng NOVA TECH xanh ngọc hết bị nắng lóa, tầng tum mái Mansard và mái vòm kính bốn mặt kiểu Grand Palais!',
  },
  {
    phase: '3d',
    badge: 'Hồi I · 2/18 · Xe Truyền Thông NOVA MEDIA',
    floor: 0,
    zoneId: null,
    trackHeroVan: true,
    camStart: [-28, 10, 40],
    camEnd: [10, 10, 38],
    targetStart: [-15, 1.5, 26],
    targetEnd: [0, 2.5, 26],
    line: 'Nhìn kìa! Xe truyền thông lưu động NOVA MEDIA với chảo vệ tinh xoay tít và màn hình LED sống động đang lăn bánh đúng làn đường tiến thẳng về trụ sở!',
  },
  {
    phase: '3d',
    badge: 'Hồi I · 3/18 · Thảm Đỏ & Check-in (KV 1)',
    floor: 0,
    zoneId: 'kv1-reception',
    outdoorEffects: ['premiere-lights'],
    camStart: [-17, 4.2, 31],
    camEnd: [-10.8, 3.0, 21.5],
    targetStart: [-10.8, 1.5, 18],
    targetEnd: [-10.8, 1.8, 12],
    line: 'Bước lên thảm đỏ NOVA PREMIERE dưới mái hiên kính Marquise thanh giằng đồng! Nhân sự hớt hải chạy kịp giờ chấm công, còn lễ tân tươi cười đón khách VIP.',
  },
  {
    phase: '3d',
    badge: 'Hồi I · 4/18 · Hội Nghị Vỉa Hè Bistro Paris',
    floor: 0,
    zoneId: null,
    camStart: [-38, 6.5, 32],
    camEnd: [-26, 5.2, 29],
    targetStart: [-29.5, 1.2, 22.5],
    targetEnd: [-29.5, 1.2, 20.5],
    line: 'Ghé nhẹ góc Café Bistro ngoài trời: NOVA Sales và Marketing đang ngồi nhâm nhi Espresso, chốt nhanh ý tưởng táo bạo cho chiến dịch triệu view!',
  },

  // HỒI II — HẬU TRƯỜNG 12 PHÒNG BAN (CẢNH 5–11)
  {
    phase: '3d',
    badge: 'Hồi II · 5/18 · Không Gian Mở KV 10 (Tầng 1)',
    floor: 1,
    zoneId: 'kv10-coworking',
    camStart: [26, 11, 22],
    camEnd: [16, 9, 14],
    targetStart: [12, 1.5, 2],
    targetEnd: [10, 1.5, 0],
    line: 'Mở chế độ tách tầng vào khu cộng tác KV 10! Không gian pantry và coworking rộn ràng tiếng cười, nơi mọi ý tưởng đột phá được ươm mầm.',
  },
  {
    phase: '3d',
    badge: 'Hồi II · 6/18 · Chốt Deal Thần Tốc KV 3 (Tầng 2)',
    floor: 2,
    zoneId: 'kv3-sales',
    beam: ['nova-sales', 'nova-crm', 0x38bdf8],
    camStart: [-18, 13.5, 22],
    camEnd: [-10, 11.5, 14],
    targetStart: [-14, 5.5, 2],
    targetEnd: [-14, 5.5, -2],
    line: 'Lên tầng 2 qua góc mở mặt tiền gặp team Kinh Doanh! NOVA Sales vừa báo tin ký thành công hợp đồng lớn, cả phòng vỗ tay rần rần phấn khởi.',
  },
  {
    phase: '3d',
    badge: 'Hồi II · 7/18 · Tổng Đài Gỡ Rối KV 4 · CRM',
    floor: 2,
    zoneId: 'kv4-crm',
    camStart: [-6, 13, 16],
    camEnd: [2, 11, 10],
    targetStart: [-4, 5.5, 0],
    targetEnd: [-2, 5.5, -4],
    line: 'Trượt ngang qua dãy bàn tổng đài CRM! Khách hàng nhắn hỏi dồn dập nhưng NOVA CRM vẫn điềm tĩnh xử lý gọn gàng từng yêu cầu.',
  },
  {
    phase: '3d',
    badge: 'Hồi II · 8/18 · Xưởng Ý Tưởng KV 5 · Marketing',
    floor: 2,
    zoneId: 'kv5-marketing',
    beam: ['nova-marketing', 'nova-sales', 0xa855f7],
    camStart: [10, 13, 18],
    camEnd: [4, 11, 8],
    targetStart: [4, 5.5, -2],
    targetEnd: [4, 5.5, -5],
    line: 'Tại phòng Marketing, cả team đang tranh luận sôi nổi bên bảng moodboard: làm sao để logo vừa to nổi bật mà vẫn giữ nét tối giản Paris!',
  },
  {
    phase: '3d',
    badge: 'Hồi II · 9/18 · Hậu Trường Studio KV 11 (ON AIR)',
    floor: 2,
    zoneId: 'kv11-studio',
    internalEffect: 'on-air',
    camStart: [24, 13, 18],
    camEnd: [16, 10.5, 13],
    targetStart: [12.5, 5.8, 4],
    targetEnd: [12.5, 6.2, 3.5],
    line: 'Đèn ON AIR đỏ rực đã bật tại Studio KV 11! Mọi người nín thở im lặng tuyệt đối vì máy quay đang chạy ghi hình TVC bốn ka!',
  },
  {
    phase: '3d',
    badge: 'Hồi II · 10/18 · Phim Trường Ven Kênh Đào',
    floor: 0,
    zoneId: null,
    outdoorEffects: ['outdoor-shoot', 'boat-boost'],
    camStart: [-20, 6.5, 49],
    camEnd: [-4, 6.0, 48],
    targetStart: [-10, 1.2, 40.5],
    targetEnd: [-10, 1.2, 41.5],
    line: 'Cắt ra phim trường ngoại cảnh ven kênh đào! Với hai đèn softbox, clapperboard và những chiếc thuyền trôi lững lờ, khung hình thơ mộng hết nấc.',
  },
  {
    phase: '3d',
    badge: 'Hồi II · 11/18 · Cày Deadline VFX KV 12 (Tầng 3)',
    floor: 3,
    zoneId: 'kv12-postprod',
    internalEffect: 'vfx-overload',
    camStart: [24, 17, 16],
    camEnd: [16, 15, 10],
    targetStart: [12.5, 10.5, 4],
    targetEnd: [12.5, 10.5, 3],
    line: 'Lên tầng 3 xem phòng Dựng phim VFX cày deadline! Thanh tiến độ render chạy gần xong thì... ôi thôi, file bốn ka nặng quá báo quá tải rồi!',
  },

  // HỒI III — TÌNH HUỐNG DỞ KHÓC DỞ CƯỜI & PHỐI HỢP ĐA TẦNG (CẢNH 12–15)
  {
    phase: '3d',
    badge: 'Hồi III · 12/18 · Báo Động Đỏ Server KV 8 (Tầng 3)',
    floor: 3,
    zoneId: 'kv8-tech',
    internalEffect: 'server-alert',
    beam: ['nova-technical', 'nova-director', 0xef4444],
    camStart: [26, 17, -14],
    camEnd: [18, 15.5, -10],
    targetStart: [12.5, 10.5, -5],
    targetEnd: [12.5, 10.5, -5],
    line: 'Báo động đỏ tại phòng Kỹ thuật KV 8! Đèn cảnh báo chớp liên hồi, NOVA Technical lập tức lao vào kiểm tra cụm tủ Server để thông luồng dữ liệu.',
  },
  {
    phase: '3d',
    badge: 'Hồi III · 13/18 · Ngân Sách KV 6 & Nhân Sự KV 7',
    floor: 3,
    zoneId: 'kv6-finance',
    beam: ['nova-finance', 'nova-hr', 0x10b981],
    camStart: [-16, 17.5, 22],
    camEnd: [-4, 15.5, 16],
    targetStart: [-12, 10.5, 0],
    targetEnd: [-2, 10.5, -4],
    line: 'Bên cạnh đó, NOVA Finance mắt tròn xoe soi hóa đơn thuê thiết bị, còn NOVA HR tức tốc gọi thang máy điều quân chi viện kịp thời.',
  },
  {
    phase: '3d',
    badge: 'Hồi III · 14/18 · Thang Máy Kính Xuyên 4 Tầng',
    floor: 0,
    zoneId: null,
    camStart: [30, 8, -14],
    camEnd: [28, 19, -14],
    targetStart: [16, 4, -8.2],
    targetEnd: [16, 14, -8.2],
    line: 'Bám theo trục thang máy kính panoramic xuyên suốt bốn tầng! Các AI Agent từ tầng dưới đồng loạt di chuyển lên tầng bốn để họp khẩn.',
  },
  {
    phase: '3d',
    badge: 'Hồi III · 15/18 · Họp Chiến Lược Dưới Verrière (Tầng 4)',
    floor: 4,
    zoneId: 'kv9-meeting',
    beam: ['nova-director', 'nova-technical', 0xf59e0b],
    camStart: [16, 22.5, 18],
    camEnd: [-6, 21.5, 16],
    targetStart: [0, 15.2, -2],
    targetEnd: [0, 15.2, -4],
    line: 'Tại tầng bốn rực sáng dưới ánh đèn hắt của mái kính Verrière, Giám đốc Bùi Đức Anh và Phó Giám đốc Hoàng Việt Anh cùng NOVA Director chốt phương án giải cứu trong tích tắc!',
  },

  // HỒI IV — CÔNG CHIẾU, ZALO BOT & TIỆC ĐÓNG MÁY (CẢNH 16–18)
  {
    phase: '3d',
    badge: 'Hồi IV · 16/18 · Xuất Báo Cáo Về Zalo Bot',
    floor: 4,
    zoneId: 'kv2-director',
    beam: ['nova-director', 'nova-marketing', 0x38bdf8],
    camStart: [-12, 21, 18],
    camEnd: [-4, 20.5, 14],
    targetStart: [-10, 15.5, -2],
    targetEnd: [-8, 15.5, -4],
    line: 'Thành phẩm đã xuất xưởng mượt mà! Hệ thống tự động tổng hợp NOVA Daily Digest và bắn báo cáo thẳng về Zalo Bot trong nháy mắt.',
  },
  {
    phase: '3d',
    badge: 'Hồi IV · 17/18 · Vườn Treo Ô Kem & Tiệc Đóng Máy',
    floor: 0,
    zoneId: null,
    atmosphere: 'sunset',
    wrapParty: true,
    camStart: [26, 24.5, 22],
    camEnd: [-14, 24.5, 22],
    targetStart: [10, 20.5, 2],
    targetEnd: [-4, 20.5, 2],
    line: 'Ánh hoàng hôn buông xuống Paris! Cả đội ngũ lên khu vườn treo ô kem trên nóc để xả stress sau giờ render, giữa hàng rào cây xanh, đèn nấm vàng ấm và lưới thép Verrière!',
  },
  {
    phase: '3d',
    badge: 'Hồi IV · 18/18 · Chào Tạm Biệt Bầu Trời Paris',
    floor: 0,
    zoneId: null,
    atmosphere: 'sunset',
    wrapParty: true,
    camStart: [14, 28, 30],
    camEnd: [-40, 36, 52],
    targetStart: [0, 18, 2],
    targetEnd: [0, 11, 4],
    line: 'Drone lượn vòng qua đỉnh Verrière bốn mặt và tầng tum mái Mansard chào tạm biệt! Đó chính là NOVA TECH – kết nối con người, tối ưu quy trình, bứt phá sáng tạo!',
  },
];

export class FunDemoController {
  constructor({ officeScene, zoneBuilder, agentRenderer, environmentBuilder, departmentPanel, videoRecorder = null }) {
    this.officeScene = officeScene;
    this.zoneBuilder = zoneBuilder;
    this.agentRenderer = agentRenderer;
    this.environmentBuilder = environmentBuilder;
    this.departmentPanel = departmentPanel;
    this.videoRecorder = videoRecorder;

    this.isActive = false;
    this.isPaused = false;
    this.stepIndex = 0;
    this._timer = null;
    this._secondTimer = null;
    this._stepStartMs = 0;
    this._activeCamStep = null;

    this.cursorEl = document.getElementById('demo-virtual-cursor');
    this.barEl = document.getElementById('tour-overlay');
    this.badgeEl = document.getElementById('tour-step-badge');
    this.titleEl = document.getElementById('tour-step-title');
    this.descEl = document.getElementById('tour-step-desc');
    this.progressEl = document.getElementById('tour-progress-fill');

    this.prevBtn = document.getElementById('tour-prev-btn');
    this.pauseBtn = document.getElementById('tour-pause-btn');
    this.nextBtn = document.getElementById('tour-next-btn');
    this.exitBtn = document.getElementById('tour-exit-btn');

    this._bindControls();
    this.officeScene.onTick(() => this._tickCamera());
  }

  _bindControls() {
    this.prevBtn?.addEventListener('click', () => {
      if (!this.isActive) return;
      this.isPaused = false;
      if (this.pauseBtn) this.pauseBtn.textContent = '⏸';
      this.runStep(Math.max(0, this.stepIndex - 1));
    });
    this.nextBtn?.addEventListener('click', () => {
      if (!this.isActive) return;
      this.isPaused = false;
      if (this.pauseBtn) this.pauseBtn.textContent = '⏸';
      this.runStep(this.stepIndex + 1);
    });
    this.pauseBtn?.addEventListener('click', () => {
      if (!this.isActive) return;
      this.isPaused = !this.isPaused;
      if (this.pauseBtn) this.pauseBtn.textContent = this.isPaused ? '▶' : '⏸';
      if (this.isPaused) {
        clearTimeout(this._timer);
        officeDialogueService.stop();
      } else {
        this.runStep(this.stepIndex);
      }
    });
    this.exitBtn?.addEventListener('click', () => {
      if (this.isActive) this.stop();
    });
  }

  _tickCamera() {
    if (!this.isActive || !this._activeCamStep) return;
    const st = this._activeCamStep;
    const van = st.trackHeroVan ? this.environmentBuilder?.europeanDiorama?.heroVan : null;
    if (van) {
      const vx = van.position.x;
      const vz = van.position.z;
      this.officeScene.camera.position.set(vx - 11, 7.5, vz + 14);
      this.officeScene.controls.target.set(vx + 2, 1.5, vz - 1.5);
      this.officeScene.controls.update();
      return;
    }
    const elapsed = (performance.now() - this._stepStartMs) / 1000;
    const t = Math.min(1, elapsed / 9.5);
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const lerp3 = (a, b) => [
      a[0] + (b[0] - a[0]) * ease,
      a[1] + (b[1] - a[1]) * ease,
      a[2] + (b[2] - a[2]) * ease,
    ];
    this.officeScene.camera.position.set(...lerp3(st.camStart, st.camEnd));
    this.officeScene.controls.target.set(...lerp3(st.targetStart, st.targetEnd));
    this.officeScene.controls.update();
  }

  start() {
    if (this.isActive) {
      this.stop();
      return;
    }
    this.isActive = true;
    this.isPaused = false;
    this.stepIndex = 0;
    if (this.pauseBtn) this.pauseBtn.textContent = '⏸';
    document.getElementById('open-fun-demo-btn')?.classList.add('active');
    this.runStep(0);
  }

  stop() {
    this.isActive = false;
    this.isPaused = false;
    this._activeCamStep = null;
    clearTimeout(this._timer);
    clearTimeout(this._secondTimer);
    officeDialogueService.stop();
    document.body.classList.remove('demo-hide-cursor', 'tour-clean-mode', 'demo-cinematic-3d');
    this.cursorEl?.classList.add('hidden');
    this.barEl?.classList.add('hidden');
    this.zoneBuilder?.highlightZone(null);
    this.officeScene?.setInternalSceneEffect(null);
    this.officeScene?.setWrapPartyMode(false);
    this.environmentBuilder?.europeanDiorama?.setDemoEffect('premiere-lights', false);
    this.environmentBuilder?.europeanDiorama?.setDemoEffect('outdoor-shoot', false);
    this.environmentBuilder?.setAtmosphereMode('day');
    this.officeScene?.setAtmosphereMode('day');
    this.officeScene?.setActiveFloor(0, false);
    document.getElementById('open-fun-demo-btn')?.classList.remove('active');
  }

  _playStepCue() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      g.gain.setValueAtTime(0.05, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
      setTimeout(() => ctx.close().catch(() => {}), 400);
    } catch {}
  }

  _moveCursorTo(selector, doClick = false, delayMs = 950) {
    const target = document.querySelector(selector);
    if (!target || !this.cursorEl) return;
    const r = target.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    this.cursorEl.classList.remove('hidden');
    this.cursorEl.style.left = `${x}px`;
    this.cursorEl.style.top = `${y}px`;
    if (doClick) {
      setTimeout(() => {
        if (!this.isActive) return;
        this.cursorEl.classList.add('clicking');
        target.click();
        setTimeout(() => this.cursorEl?.classList.remove('clicking'), 360);
      }, delayMs);
    }
  }

  runStep(idx) {
    if (!this.isActive) return;
    if (idx >= FUN_DEMO_STEPS.length) {
      const shouldStopRec = this.videoRecorder?.isRecording && this.videoRecorder?.fullDemoActive;
      this.stop();
      if (shouldStopRec) {
        setTimeout(() => this.videoRecorder.stop(), 350);
      }
      return;
    }
    this.stepIndex = idx;
    this._stepStartMs = performance.now();
    clearTimeout(this._secondTimer);
    const st = FUN_DEMO_STEPS[idx];
    st.beforeAction?.();
    this._playStepCue();

    if (st.atmosphere) {
      this.environmentBuilder?.setAtmosphereMode(st.atmosphere);
      this.officeScene?.setAtmosphereMode(st.atmosphere);
    }
    this.officeScene?.setInternalSceneEffect(st.internalEffect || null);
    this.officeScene?.setWrapPartyMode(Boolean(st.wrapParty));
    this.environmentBuilder?.europeanDiorama?.setDemoEffect('premiere-lights', st.outdoorEffects?.includes('premiere-lights'));
    this.environmentBuilder?.europeanDiorama?.setDemoEffect('outdoor-shoot', st.outdoorEffects?.includes('outdoor-shoot'));

    if (st.outdoorEffects?.length) {
      for (const eff of st.outdoorEffects) {
        if (eff === 'boat-boost' || eff === 'fountain-boost' || eff === 'stage-party') {
          this.environmentBuilder?.europeanDiorama?.triggerLandmarkAction(eff);
        }
      }
    }

    if (this.barEl) this.barEl.classList.remove('hidden');
    if (this.badgeEl) this.badgeEl.textContent = st.badge;
    if (this.titleEl) this.titleEl.textContent = '🎭 DEMO VUI NHỘN · 18 CẢNH NOVA TECH';
    if (this.descEl) this.descEl.textContent = st.line;
    if (this.progressEl) this.progressEl.style.width = `${((idx + 1) / FUN_DEMO_STEPS.length) * 100}%`;
    this.videoRecorder?.logSubtitle?.(st.line);

    if (st.phase === '3d') {
      document.body.classList.add('demo-hide-cursor', 'tour-clean-mode', 'demo-cinematic-3d');
      this.cursorEl?.classList.add('hidden');
      this.officeScene.setActiveFloor(st.floor, false);
      this.zoneBuilder.highlightZone(st.zoneId || null);
      this._activeCamStep = st;
      if (st.beam && this.agentRenderer?.triggerBeam) {
        this.agentRenderer.triggerBeam(st.beam[0], st.beam[1], st.beam[2]);
      }
    } else {
      this._activeCamStep = null;
      document.body.classList.remove('demo-hide-cursor', 'tour-clean-mode', 'demo-cinematic-3d');
      this.officeScene.setActiveFloor(0, false);
      this.zoneBuilder.highlightZone(null);
      if (st.cursorTarget) {
        this._moveCursorTo(st.cursorTarget, Boolean(st.clickTarget), 900);
      }
      if (st.secondCursorTarget) {
        this._secondTimer = setTimeout(() => {
          if (!this.isActive || this.stepIndex !== idx) return;
          this._moveCursorTo(st.secondCursorTarget, Boolean(st.secondClickTarget), 900);
        }, 3400);
      }
    }

    let advanced = false;
    const goNext = () => {
      if (advanced || !this.isActive || this.isPaused || this.stepIndex !== idx) return;
      advanced = true;
      clearTimeout(this._timer);
      this.runStep(idx + 1);
    };

    clearTimeout(this._timer);
    this._timer = setTimeout(goNext, 26000);

    officeDialogueService.speakCustomLine(null, 'AI MC NOVA', st.line, null, 1.1, () => {
      setTimeout(goNext, 850);
    });
  }
}
