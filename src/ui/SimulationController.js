import { OFFICE_ZONES, getZoneCameraFocus } from '../config/zones.js';
import { officeDialogueService } from './OfficeDialogueService.js';

const SIMULATION_SCENARIOS = {
  'tvc-campaign': {
    label: '3. Sản xuất Video Quảng cáo (8 bước Liên phòng)',
    steps: [
      { staffId: 'NV-06', targetZone: 'kv3-sales', speaker: 'Hoàng Gia Minh (Account)', text: 'Bước 1: Đã tiếp nhận yêu cầu từ Tập đoàn An Bình và lập xong Brief chiến dịch.', offset: [0.5, 0, 0.5] },
      { staffId: 'NV-06', targetZone: 'kv5-marketing', speaker: 'Hoàng Gia Minh (Account)', text: 'Bước 2: Em mang Brief sang phòng Marketing để anh Huy lên kế hoạch truyền thông.', offset: [1.0, 0, 0.5] },
      { staffId: 'NV-12', targetZone: 'kv5-marketing', speaker: 'Phan Đức Duy (Copywriter)', text: 'Bước 3: Em đang hoàn thiện kịch bản video 4 cảnh và thông điệp chiến dịch mới.', offset: [-1.0, 0, 0.5] },
      { staffId: 'NV-11', targetZone: 'kv5-marketing', speaker: 'Trịnh Mai Phương (Designer)', text: 'Bước 4: Em đã thiết kế xong Key Visual và banner, gửi sang Studio chuẩn bị quay.', offset: [0.0, 0, -0.8] },
      { staffId: 'NV-41', targetZone: 'kv11-studio', speaker: 'Nguyễn Tuấn Khải (DOP Studio)', text: 'Bước 5: Đã kiểm tra máy quay và ánh sáng. Studio sẵn sàng bấm máy quay TVC.', offset: [0.6, 0, 0.6] },
      { staffId: 'NV-44', targetZone: 'kv12-postprod', speaker: 'Trần Quốc Trung (Video Editor)', text: 'Bước 6: Video đã dựng xong bản nháp 4K, đang xử lý kỹ xảo VFX và âm thanh.', offset: [-0.6, 0, 0.6] },
      { staffId: 'NV-20', targetZone: 'kv8-technical', speaker: 'Đinh Công Mạnh (Tracking & Ads)', text: 'Bước 7: Đã gắn tracking đo lường Reach và chuẩn bị phát sóng đa kênh Social Media.', offset: [0.4, 0, 0.4] },
      { staffId: 'NV-04', targetZone: 'kv2-director', speaker: 'Hoàng Việt Anh (Phó Giám đốc)', text: 'Bước 8: Đã tổng hợp KPI dự kiến trình Giám đốc Bùi Đức Anh phê duyệt phát hành.', offset: [1.2, 0, 0.5] },
    ],
  },
  'client-brief': {
    label: '1. Tiếp nhận khách hàng & Lập Brief',
    steps: [
      { staffId: 'NV-01', targetZone: 'kv1-reception', speaker: 'Trần Minh Thư (Lễ tân)', text: 'Chào mừng đối tác tới NOVA TECH, em mời anh qua khu vực tư vấn gặp Account.', offset: [0.5, 0, 0.4] },
      { staffId: 'NV-06', targetZone: 'kv1-reception', speaker: 'Hoàng Gia Minh (Account)', text: 'Em đã ghi nhận đủ mục tiêu truyền thông của anh để lập Brief triển khai.', offset: [1.6, 0, 0.8] },
      { staffId: 'NV-06', targetZone: 'kv5-marketing', speaker: 'Hoàng Gia Minh (Account)', text: 'Em chuyển Brief sang Marketing để team bắt đầu nghiên cứu thị trường ngay ạ.', offset: [0.8, 0, 0.5] },
    ],
  },
  'marketing-plan': {
    label: '2. Họp lên kế hoạch Marketing',
    steps: [
      { staffId: 'NV-10', targetZone: 'kv9-meeting', speaker: 'Võ Gia Huy (TP Marketing)', text: 'Mời team Content và Design lên Phòng Họp thống nhất chiến lược tiếp cận khách hàng trẻ.', offset: [-1.2, 0, 0.5] },
      { staffId: 'NV-12', targetZone: 'kv9-meeting', speaker: 'Phan Đức Duy (Copywriter)', text: 'Em đề xuất chuỗi video ngắn kết hợp TikTok và PR báo chí trong 2 tuần đầu.', offset: [1.0, 0, 0.5] },
      { staffId: 'NV-11', targetZone: 'kv9-meeting', speaker: 'Trịnh Mai Phương (Designer)', text: 'Em sẽ đồng bộ nhận diện xanh Navy và xanh ngọc cho toàn bộ ấn phẩm chiến dịch.', offset: [0.0, 0, 1.3] },
    ],
  },
  'brand-design': {
    label: '4. Thiết kế Bộ nhận diện Thương hiệu',
    steps: [
      { staffId: 'NV-11', targetZone: 'kv5-marketing', speaker: 'Trịnh Mai Phương (Designer)', text: 'Em đã hoàn thành bản thiết kế thứ nhất. Anh Huy xem giúp em phần màu sắc nhé.', offset: [0.5, 0, 0.4] },
      { staffId: 'NV-10', targetZone: 'kv5-marketing', speaker: 'Võ Gia Huy (TP Marketing)', text: 'Phần hình ảnh ổn rồi. Em chỉnh lại tiêu đề nổi bật hơn để gửi khách duyệt.', offset: [-0.8, 0, 0.4] },
    ],
  },
  'social-campaign': {
    label: '5. Triển khai Chiến dịch Social Media',
    steps: [
      { staffId: 'NV-25', targetZone: 'kv10-lounge', speaker: 'Cao Thu Trang (Phân tích Dữ liệu)', text: 'Dữ liệu Social Listening cho thấy khung giờ 20 giờ tối đạt tương tác cao nhất.', offset: [0.5, 0, 0.4] },
      { staffId: 'NV-12', targetZone: 'kv5-marketing', speaker: 'Phan Đức Duy (Content)', text: 'Em đã lên lịch đăng bài tự động trên TikTok, Facebook và YouTube Shorts.', offset: [0.5, 0, 0.4] },
      { staffId: 'NV-20', targetZone: 'kv8-technical', speaker: 'Đinh Công Mạnh (Tracking)', text: 'Dashboard ROI đang ghi nhận lượt tiếp cận tăng trưởng ổn định theo thời gian thực.', offset: [0.5, 0, 0.4] },
    ],
  },
  'project-review': {
    label: '6. Họp báo cáo Tiến độ Dự án',
    steps: [
      { staffId: 'NV-04', targetZone: 'kv9-meeting', speaker: 'Hoàng Việt Anh (Phó Giám đốc)', text: 'Các trưởng bộ phận báo cáo nhanh tiến độ sản xuất TVC và chi phí thực tế nhé.', offset: [-1.2, 0, 0.6] },
      { staffId: 'NV-13', targetZone: 'kv9-meeting', speaker: 'Trần Thu Hà (Kế toán trưởng)', text: 'Ngân sách quay Studio và hậu kỳ đang nằm trong định mức an toàn, lợi nhuận đạt 36%.', offset: [1.2, 0, 0.6] },
      { staffId: 'NV-03', targetZone: 'kv2-director', speaker: 'Bùi Đức Anh (Giám đốc)', text: 'Rất tốt, duyệt phương án bàn giao đúng tiến độ cho khách hàng trong tuần này.', offset: [0.0, 0, 0.5] },
    ],
  },
  'cross-dept': {
    label: '7. Điều phối Công việc giữa các Phòng ban',
    steps: [
      { staffId: 'NV-06', targetZone: 'kv6-finance', speaker: 'Hoàng Gia Minh (Account)', text: 'Chị Hà ơi, em mang hợp đồng đã ký từ Sales lên Kế toán để xuất hóa đơn ạ.', offset: [0.8, 0, 0.5] },
      { staffId: 'NV-43', targetZone: 'kv11-studio', speaker: 'Trần Hữu Phước (Quay phim)', text: 'Em đã nhận kịch bản từ Marketing và chuẩn bị thẻ nhớ quay tại Studio KV 11.', offset: [0.5, 0, 0.5] },
      { staffId: 'NV-46', targetZone: 'kv12-postprod', speaker: 'Đỗ Văn Hậu (Xuất bản NAS)', text: 'Em chuyển file source từ Studio lên Phòng Dựng phim KV 12 để hoàn thiện hậu kỳ 4K.', offset: [0.5, 0, 0.5] },
    ],
  },
};

export class SimulationController {
  constructor({ officeScene, zoneBuilder, staffRenderer }) {
    this.officeScene = officeScene;
    this.zoneBuilder = zoneBuilder;
    this.staffRenderer = staffRenderer;

    this.isActive = false;
    this.isPaused = false;
    this.speed = 1;
    this.scenarioKey = 'tvc-campaign';
    this.stepIndex = 0;
    this._timer = null;

    this.panelEl = document.getElementById('sim-panel');
    this.selectEl = document.getElementById('sim-scenario-select');
    this.startBtn = document.getElementById('sim-start-btn');
    this.pauseBtn = document.getElementById('sim-pause-btn');
    this.resetBtn = document.getElementById('sim-reset-btn');
    this.speedBtn = document.getElementById('sim-speed-btn');
    this.audioBtn = document.getElementById('sim-audio-btn');
    this.progressEl = document.getElementById('sim-progress-fill');
    this.logEl = document.getElementById('sim-log-list');
    this.closeBtn = document.getElementById('sim-close-btn');

    this._populateScenarios();
    this._bindEvents();
  }

  _populateScenarios() {
    if (!this.selectEl) return;
    this.selectEl.innerHTML = Object.entries(SIMULATION_SCENARIOS)
      .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
      .join('');
    this.selectEl.value = this.scenarioKey;
  }

  _bindEvents() {
    this.selectEl?.addEventListener('change', () => {
      this.scenarioKey = this.selectEl.value;
      if (this.isActive) this.reset();
    });
    this.startBtn?.addEventListener('click', () => this.start());
    this.pauseBtn?.addEventListener('click', () => this.togglePause());
    this.resetBtn?.addEventListener('click', () => this.reset());
    this.speedBtn?.addEventListener('click', () => {
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 0.5 : 1;
      if (this.speedBtn) this.speedBtn.textContent = `⏩ Tốc độ: ${this.speed}x`;
    });
    this.audioBtn?.addEventListener('click', () => {
      officeDialogueService.setMuted(!officeDialogueService.isMuted);
      if (this.audioBtn) {
        this.audioBtn.textContent = officeDialogueService.isMuted ? '🔇 Âm thanh: TẮT' : '🔊 Âm thanh: BẬT';
      }
    });
    this.closeBtn?.addEventListener('click', () => this.panelEl?.classList.add('hidden'));
  }

  openPanel() {
    this.panelEl?.classList.remove('hidden');
  }

  _appendLog(msg) {
    if (!this.logEl) return;
    const t = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const row = document.createElement('div');
    row.className = 'sim-log-item';
    row.innerHTML = `<span class="sim-log-time">[${t}]</span> ${msg}`;
    this.logEl.prepend(row);
  }

  start() {
    this._clearTimer();
    this.isActive = true;
    this.isPaused = false;
    this.stepIndex = 0;
    if (this.pauseBtn) this.pauseBtn.textContent = '⏸ Tạm dừng';
    if (this.logEl) this.logEl.innerHTML = '';
    const sc = SIMULATION_SCENARIOS[this.scenarioKey];
    this._appendLog(`<strong>[MÔ PHỎNG / DEMO]</strong> Bắt đầu: <b>${sc.label}</b>`);
    this._runCurrentStep();
  }

  togglePause() {
    if (!this.isActive) return;
    this.isPaused = !this.isPaused;
    if (this.pauseBtn) this.pauseBtn.textContent = this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng';
    if (this.isPaused) {
      this._clearTimer();
      officeDialogueService.stop();
    } else {
      this._scheduleNext();
    }
  }

  reset() {
    this._clearTimer();
    this.isActive = false;
    this.isPaused = false;
    this.stepIndex = 0;
    officeDialogueService.stop();
    this.staffRenderer.resetAllToHome();
    if (this.progressEl) this.progressEl.style.width = '0%';
    if (this.pauseBtn) this.pauseBtn.textContent = '⏸ Tạm dừng';
    this._appendLog('<em>Đã đặt lại toàn bộ nhân sự về vị trí ban đầu.</em>');
  }

  _clearTimer() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }

  _runCurrentStep() {
    if (!this.isActive || this.isPaused) return;
    const sc = SIMULATION_SCENARIOS[this.scenarioKey];
    if (!sc || this.stepIndex >= sc.steps.length) {
      this.isActive = false;
      if (this.progressEl) this.progressEl.style.width = '100%';
      this._appendLog('✅ <strong>Hoàn thành kịch bản mô phỏng!</strong>');
      return;
    }

    const step = sc.steps[this.stepIndex];
    const pct = Math.round(((this.stepIndex + 1) / sc.steps.length) * 100);
    if (this.progressEl) this.progressEl.style.width = `${pct}%`;

    const zone = OFFICE_ZONES.find((z) => z.id === step.targetZone);
    if (zone) {
      const focus = getZoneCameraFocus(zone);
      this.officeScene.setActiveFloor(focus.floor, false);
      this.officeScene.focusCamera(focus.position, focus.target);
      this.zoneBuilder.highlightZone(zone.id);
    }

    this._appendLog(`<b>${step.speaker}:</b> ${step.text}`);
    this.staffRenderer.selectStaff(step.staffId);
    this.staffRenderer.moveStaffToZone(step.staffId, step.targetZone, {
      speedScale: this.speed,
      offset: step.offset || [0.6, 0, 0.6],
      onArrive: () => {
        this.staffRenderer.showSpeechBubble(step.staffId, step.text);
      },
    });
    this.staffRenderer.showSpeechBubble(step.staffId, step.text);
    officeDialogueService.speakCustomLine(step.staffId, step.speaker, step.text, step.targetZone);

    this._scheduleNext();
  }

  _scheduleNext() {
    this._clearTimer();
    const delay = Math.round(5200 / this.speed);
    this._timer = setTimeout(() => {
      if (!this.isActive || this.isPaused) return;
      this.stepIndex += 1;
      this._runCurrentStep();
    }, delay);
  }
}
