import { officeDialogueService } from './OfficeDialogueService.js';

const MIME_CANDIDATES_MP4_FIRST = [
  { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4', label: 'MP4 (H.264)' },
  { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
  { mime: 'video/webm;codecs=vp9', ext: 'webm', label: 'WebM (VP9)' },
  { mime: 'video/webm', ext: 'webm', label: 'WebM' },
];

const MIME_CANDIDATES_WEBM_FIRST = [
  { mime: 'video/webm;codecs=vp9', ext: 'webm', label: 'WebM (VP9)' },
  { mime: 'video/webm;codecs=vp8', ext: 'webm', label: 'WebM (VP8)' },
  { mime: 'video/webm', ext: 'webm', label: 'WebM' },
  { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4', label: 'MP4 (H.264)' },
  { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
];

const MIME_CANDIDATES_WITH_AUDIO = [
  { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WebM (VP9)' },
  { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WebM (VP8)' },
  { mime: 'video/webm', ext: 'webm', label: 'WebM' },
  { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', label: 'MP4 (H.264)' },
  { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
];

const QUALITY_PRESETS = {
  '720p': { videoBitsPerSecond: 3_500_000, fps: 30, label: '720p · Nhẹ dễ gửi' },
  '1080p': { videoBitsPerSecond: 7_500_000, fps: 60, label: '1080p · Sắc nét' },
};

function formatTimestampName() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function formatSrtTime(ms) {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3_600_000);
  const m = Math.floor((clamped % 3_600_000) / 60_000);
  const s = Math.floor((clamped % 60_000) / 1000);
  const milli = clamped % 1000;
  const pad2 = (n) => String(n).padStart(2, '0');
  const pad3 = (n) => String(n).padStart(3, '0');
  return `${pad2(h)}:${pad2(m)}:${pad2(s)},${pad3(milli)}`;
}

export class VideoRecorderManager {
  constructor() {
    this.recorder = null;
    this.chunks = [];
    this.stream = null;
    this.isRecording = false;
    this.startMs = 0;
    this.timerInterval = null;
    this.srtEntries = [];
    this.activeSubtitle = null;
    this.fullDemoActive = false;

    this.mode = 'tab'; // 'tab' (có tiếng) | 'canvas' (chỉ hình 3D sạch)
    this.quality = '720p'; // '720p' | '1080p'
    this.preferredFormat = 'webm'; // 'webm' | 'mp4'

    this.recBadgeEl = document.getElementById('rec-status-pill');
    this.recTimerEl = document.getElementById('rec-status-timer');
    this.recFormatEl = document.getElementById('rec-status-format');
    this.quickBtn = document.getElementById('quick-record-3d-btn');
    this.stopPillBtn = document.getElementById('rec-stop-pill-btn');

    this.stopPillBtn?.addEventListener('click', () => this.stop());
  }

  getBestFormat(withAudio = false) {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return { mime: 'video/webm', ext: 'webm', label: 'WebM' };
    }
    const list = withAudio
      ? MIME_CANDIDATES_WITH_AUDIO
      : (this.preferredFormat === 'mp4' ? MIME_CANDIDATES_MP4_FIRST : MIME_CANDIDATES_WEBM_FIRST);
    for (const c of list) {
      if (MediaRecorder.isTypeSupported(c.mime)) return c;
    }
    return { mime: 'video/webm', ext: 'webm', label: 'WebM' };
  }

  setFormat(fmt) {
    this.preferredFormat = fmt === 'mp4' ? 'mp4' : 'webm';
  }

  setMode(mode) {
    this.mode = mode === 'tab' ? 'tab' : 'canvas';
  }

  setQuality(q) {
    this.quality = q === '1080p' ? '1080p' : '720p';
  }

  logSubtitle(text) {
    if (!this.isRecording || !text) return;
    const nowOffset = performance.now() - this.startMs;
    if (this.activeSubtitle) {
      this.activeSubtitle.endMs = Math.max(this.activeSubtitle.startMs + 500, nowOffset);
      this.srtEntries.push(this.activeSubtitle);
    }
    this.activeSubtitle = {
      startMs: nowOffset,
      endMs: nowOffset + 5000,
      text: String(text).trim(),
    };
  }

  _finalizeSrt() {
    if (this.activeSubtitle) {
      this.activeSubtitle.endMs = Math.max(this.activeSubtitle.startMs + 800, performance.now() - this.startMs);
      this.srtEntries.push(this.activeSubtitle);
      this.activeSubtitle = null;
    }
    if (!this.srtEntries.length) return;
    const srtContent = this.srtEntries
      .map((item, idx) => `${idx + 1}\n${formatSrtTime(item.startMs)} --> ${formatSrtTime(item.endMs)}\n${item.text}\n`)
      .join('\n');
    const blob = new Blob([srtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nova-tech-demo-${formatTimestampName()}.srt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async start({ fullDemo = false } = {}) {
    if (this.isRecording) {
      this.stop();
      return false;
    }
    if (typeof MediaRecorder === 'undefined') {
      alert('Trình duyệt hiện tại không hỗ trợ MediaRecorder.');
      return false;
    }

    const qCfg = QUALITY_PRESETS[this.quality] || QUALITY_PRESETS['720p'];
    let captureStream = null;
    let hasAudio = false;

    if (this.mode === 'tab') {
      try {
        captureStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: qCfg.fps },
          audio: true,
        });
        hasAudio = captureStream.getAudioTracks().length > 0;
        const vTrack = captureStream.getVideoTracks()[0];
        if (vTrack) {
          vTrack.onended = () => {
            if (this.isRecording) this.stop();
          };
        }
      } catch {
        return false;
      }
    } else {
      const webglCanvas = document.querySelector('#canvas-container canvas');
      if (!webglCanvas || typeof webglCanvas.captureStream !== 'function') {
        alert('Không tìm thấy WebGL Canvas để ghi hình.');
        return false;
      }
      // Canvas mode: ghi thuần video WebGL (không trộn audio rỗng để tránh kẹt/cắt video)
      const canvasStream = webglCanvas.captureStream(qCfg.fps);
      captureStream = new MediaStream(canvasStream.getVideoTracks());
      hasAudio = false;
      officeDialogueService.setCanvasRecordingActive(false);
    }

    const fmt = this.getBestFormat(hasAudio);

    this.stream = captureStream;
    this.chunks = [];
    this.srtEntries = [];
    this.activeSubtitle = null;
    this.fullDemoActive = Boolean(fullDemo);

    const options = {
      mimeType: fmt.mime,
      videoBitsPerSecond: qCfg.videoBitsPerSecond,
    };
    try {
      this.recorder = new MediaRecorder(this.stream, options);
    } catch {
      this.recorder = new MediaRecorder(this.stream);
    }

    this.recorder.ondataavailable = (e) => {
      if (e.data?.size > 0) this.chunks.push(e.data);
    };

    this.recorder.onstop = () => {
      const actualMime = this.recorder?.mimeType || fmt.mime;
      const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(this.chunks, { type: actualMime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nova-tech-demo-${formatTimestampName()}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 6000);

      if (this.srtEntries.length || this.activeSubtitle) {
        setTimeout(() => this._finalizeSrt(), 800);
      }

      this.stream?.getTracks().forEach((t) => t.stop());
      this.stream = null;
      this.isRecording = false;
      this.fullDemoActive = false;
      officeDialogueService.setCanvasRecordingActive(false);
      clearInterval(this.timerInterval);

      this.recBadgeEl?.classList.add('hidden');
      if (this.quickBtn) {
        this.quickBtn.textContent = '⏺️ Quay 3D';
        this.quickBtn.classList.remove('active');
      }
      document.body.classList.remove('tour-clean-mode');
    };

    this.isRecording = true;
    this.startMs = performance.now();
    // Dùng timeslice 1000ms cho WebM để ghi ổn định dài 3+ phút; không dùng timeslice nếu chọn MP4
    if (fmt.ext === 'mp4') {
      this.recorder.start();
    } else {
      this.recorder.start(1000);
    }
    document.body.classList.add('tour-clean-mode');

    if (this.quickBtn) {
      this.quickBtn.textContent = `⏹ Dừng (.${fmt.ext})`;
      this.quickBtn.classList.add('active');
    }
    if (this.recFormatEl) {
      this.recFormatEl.textContent = `${fmt.label} · ${this.quality}`;
    }
    if (this.recBadgeEl) {
      this.recBadgeEl.classList.remove('hidden');
    }

    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const sec = Math.floor((performance.now() - this.startMs) / 1000);
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      if (this.recTimerEl) this.recTimerEl.textContent = `● REC · ${m}:${s}`;
    }, 500);

    return true;
  }

  stop() {
    if (this.recorder && this.recorder.state === 'recording') {
      this.recorder.stop();
    }
  }
}
