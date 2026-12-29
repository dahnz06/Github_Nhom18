import { enterpriseStore } from '../state/EnterpriseStore.js';
import { officeDialogueService } from './OfficeDialogueService.js';

/**
 * Xưởng Sản Xuất Video AI (NOVA TECH MEDIA STUDIO).
 * Cho phép nhập Brief + Thông điệp kịch bản, chạy quy trình phối hợp 6 phòng ban,
 * và render thật một Video AI (.webm) có đồ họa chuyển động + nhạc nền Web Audio ngay trên trình duyệt.
 */
export class AiVideoStudio {
  constructor() {
    this.isRendering = false;
    this.lastVideoUrl = null;
    this.lastTitle = 'Chiến dịch Ra mắt Thương hiệu Số 2026';
    this.lastBrand = 'Tập đoàn An Bình';
    this.lastTagline = 'Bứt phá nhận diện đa kênh với TVC 4K & AI Creative Studio';
    this.lastFormat = '16:9 TVC 4K';
    this.lastStyle = 'Doanh nghiệp Hiện đại';
    this.lastSource = 'Quay trực tiếp Mô hình 3D (WebGL)';
    this.lastStoryboard = null;
  }

  renderInto(containerEl) {
    const s = enterpriseStore.state;
    const brandOptions = (s.customers || []).map((c) => c.name);

    containerEl.innerHTML = `
      <div class="dept-note">
        <strong>🎬 XƯỞNG SẢN XUẤT VIDEO AI — NOVA TECH MEDIA STUDIO</strong><br/>
        Điều phối 6 phòng ban (Giám đốc → Kinh doanh → Marketing → Tài chính → Nhân sự → Kỹ thuật &amp; VFX) để tạo ra <strong>Sản phẩm Video AI hoàn chỉnh (.webm có hình ảnh chuyển động + âm thanh)</strong>.
      </div>

      <div style="display:grid; grid-template-columns: 1.05fr 1.15fr; gap:14px; align-items:start;">
        <!-- Cột trái: Form cấu hình & Tiến trình 6 phòng ban -->
        <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:12px;">
          <h4 class="dept-subtitle" style="margin-top:0;">1. Nhập Brief &amp; Kịch bản Video AI</h4>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <label style="font-size:12px; font-weight:600; color:#0f172a;">
              Khách hàng / Nhãn hàng
              <select id="vs-brand" class="task-select" style="width:100%; margin-top:4px;">
                ${brandOptions.map((b) => `<option value="${b}" ${b === this.lastBrand ? 'selected' : ''}>${b}</option>`).join('')}
                <option value="Thương hiệu NOVA TECH" ${this.lastBrand === 'Thương hiệu NOVA TECH' ? 'selected' : ''}>Thương hiệu NOVA TECH</option>
              </select>
            </label>
            <label style="font-size:12px; font-weight:600; color:#0f172a;">
              Tên chiến dịch / Chủ đề Video AI
              <input id="vs-title" class="task-input" type="text" value="${this.lastTitle}" style="width:100%; margin-top:4px;" />
            </label>
            <label style="font-size:12px; font-weight:600; color:#0f172a;">
              Thông điệp / Kịch bản chính hiển thị trong Video
              <input id="vs-tagline" class="task-input" type="text" value="${this.lastTagline}" style="width:100%; margin-top:4px;" />
            </label>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <label style="font-size:12px; font-weight:600; color:#0f172a;">
                Định dạng
                <select id="vs-format" class="task-select" style="width:100%; margin-top:4px;">
                  <option ${this.lastFormat === '16:9 TVC 4K' ? 'selected' : ''}>16:9 TVC 4K</option>
                  <option ${this.lastFormat === '9:16 TikTok / Reels' ? 'selected' : ''}>9:16 TikTok / Reels</option>
                  <option ${this.lastFormat === '16:9 Review Phòng ban' ? 'selected' : ''}>16:9 Review Phòng ban</option>
                </select>
              </label>
              <label style="font-size:12px; font-weight:600; color:#0f172a;">
                Phong cách hình ảnh
                <select id="vs-style" class="task-select" style="width:100%; margin-top:4px;">
                  <option ${this.lastStyle === 'Doanh nghiệp Hiện đại' ? 'selected' : ''}>Doanh nghiệp Hiện đại</option>
                  <option ${this.lastStyle === 'Cyberpunk Công nghệ' ? 'selected' : ''}>Cyberpunk Công nghệ</option>
                  <option ${this.lastStyle === 'Tối giản Sang trọng' ? 'selected' : ''}>Tối giản Sang trọng</option>
                </select>
              </label>
            </div>
            <label style="font-size:12px; font-weight:600; color:#0f172a;">
              Nguồn hình ảnh Video
              <select id="vs-source" class="task-select" style="width:100%; margin-top:4px;">
                <option ${this.lastSource === 'Quay trực tiếp Mô hình 3D (WebGL)' ? 'selected' : ''}>Quay trực tiếp Mô hình 3D (WebGL)</option>
                <option ${this.lastSource === 'Đồ họa Motion Graphics AI' ? 'selected' : ''}>Đồ họa Motion Graphics AI</option>
              </select>
            </label>
            <button id="vs-run-btn" class="hud-btn active" style="padding:10px 14px; font-size:13px; background:linear-gradient(135deg,#2563eb,#06b6d4); color:#fff; border:none;">
              ${this.isRendering ? '⏳ Đang sản xuất Video AI...' : '🚀 Chạy Quy Trình 6 Phòng Ban & Xuất Video AI'}
            </button>
          </div>

          <h4 class="dept-subtitle" style="margin-top:12px;">2. Tiến trình phối hợp liên phòng ban</h4>
          <div id="vs-pipeline-steps" style="display:flex; flex-direction:column; gap:5px; font-size:11.5px;">
            ${this._renderPipelineRows(0)}
          </div>
        </div>

        <!-- Cột phải: Trình phát Video AI & Storyboard -->
        <div style="background:#0f172a; color:#f8fafc; border:1px solid #1e3a8a; border-radius:12px; padding:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px; color:#38bdf8;">🎥 Kết quả Sản phẩm Video AI (Có âm thanh)</strong>
            <span id="vs-status-badge" style="font-size:11px; padding:3px 8px; border-radius:999px; background:#1e293b; color:#94a3b8;">
              ${this.lastVideoUrl ? '✅ Đã xuất Video' : 'Sẵn sàng sản xuất'}
            </span>
          </div>

          <div id="vs-stage" style="position:relative; width:100%; aspect-ratio:16/9; background:#020617; border-radius:10px; overflow:hidden; border:1px solid #334155; display:flex; align-items:center; justify-content:center;">
            <canvas id="vs-canvas" width="960" height="540" style="width:100%; height:100%; display:${this.lastVideoUrl ? 'none' : 'block'};"></canvas>
            <video id="vs-video" controls autoplay loop playsinline style="width:100%; height:100%; display:${this.lastVideoUrl ? 'block' : 'none'};" src="${this.lastVideoUrl || ''}"></video>
          </div>

          <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
            <a id="vs-download-btn" href="${this.lastVideoUrl || '#'}" download="NOVA_TECH_AI_Video.webm"
               class="hud-btn active" style="text-decoration:none; display:${this.lastVideoUrl ? 'inline-flex' : 'none'}; align-items:center; gap:6px; background:#10b981; color:#fff; border:none;">
              ⬇️ Tải Video AI (.webm)
            </a>
            <button id="vs-voice-btn" class="hud-btn" style="display:${this.lastStoryboard ? 'inline-flex' : 'none'};">
              🔊 Nghe AI đọc lời bình TVC
            </button>
          </div>

          <div id="vs-storyboard" style="margin-top:10px; font-size:11.5px; color:#cbd5e1; background:#1e293b; border-radius:8px; padding:9px;">
            ${
              this.lastStoryboard
                ? this.lastStoryboard
                : '<em>Nhập thông điệp và nhấn <strong>Chạy Quy Trình 6 Phòng Ban &amp; Xuất Video AI</strong> để xem trực tiếp quá trình render đồ họa chuyển động và xuất file video.</em>'
            }
          </div>
        </div>
      </div>
    `;

    if (!this.lastVideoUrl) {
      const canvas = document.getElementById('vs-canvas');
      if (canvas) this._drawIdlePoster(canvas);
    }

    document.getElementById('vs-run-btn')?.addEventListener('click', () => this._startProduction());
    document.getElementById('vs-voice-btn')?.addEventListener('click', () => this._speakVoiceover());
  }

  _renderPipelineRows(activeStep) {
    const steps = [
      { dept: 'KV 2 · Giám Đốc (Bùi Đức Anh / PGĐ Hoàng Việt Anh)', task: 'Duyệt Brief & KPI chiến dịch' },
      { dept: 'KV 3 · Kinh Doanh (Account)', task: 'Chốt gói sản xuất & tiến độ bàn giao' },
      { dept: 'KV 5 · Marketing & Creative', task: 'Viết kịch bản 4 cảnh & tạo Key Visual' },
      { dept: 'KV 6 · Tài Chính – Kế Toán', task: 'Duyệt ngân sách Studio & chi phí render' },
      { dept: 'KV 11 · Studio Quay Phim', task: 'Ghi hình góc máy & thu âm Podcast' },
      { dept: 'KV 12 · Dựng Phim & VFX', task: 'Render Video AI 4K có âm thanh (.webm)' },
    ];
    return steps
      .map((st, idx) => {
        const stepNo = idx + 1;
        let badge = '⏳ Chờ';
        let bg = '#ffffff';
        let col = '#64748b';
        if (activeStep > stepNo) {
          badge = '✅ Xong';
          bg = '#ecfdf5';
          col = '#059669';
        } else if (activeStep === stepNo) {
          badge = '⚡ Đang chạy';
          bg = '#eff6ff';
          col = '#2563eb';
        }
        return `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:5px 8px; border-radius:8px; background:${bg}; border:1px solid #e2e8f0;">
            <div>
              <strong style="color:#0f172a;">${st.dept}</strong>
              <div style="color:#475569; font-size:10.5px;">${st.task}</div>
            </div>
            <span style="font-weight:700; color:${col}; white-space:nowrap; margin-left:8px;">${badge}</span>
          </div>
        `;
      })
      .join('');
  }

  _drawIdlePoster(canvas) {
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 960, 540);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 540);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 960; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 540); ctx.stroke();
    }
    for (let y = 0; y < 540; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(960, y); ctx.stroke();
    }
    ctx.fillStyle = '#06b6d4';
    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.fillText('NOVA TECH MEDIA · AI VIDEO STUDIO', 60, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Segoe UI, sans-serif';
    ctx.fillText('Sẵn sàng sản xuất Video AI', 60, 240);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '20px Segoe UI, sans-serif';
    ctx.fillText('Nhấn nút bên trái để chạy 6 phòng ban và render video thật', 60, 290);
  }

  async _startProduction() {
    if (this.isRendering) return;
    this.isRendering = true;

    this.lastBrand = document.getElementById('vs-brand')?.value || 'Tập đoàn An Bình';
    this.lastTitle = (document.getElementById('vs-title')?.value || 'Chiến dịch Ra mắt Thương hiệu Số 2026').trim();
    this.lastTagline = (document.getElementById('vs-tagline')?.value || 'Bứt phá nhận diện đa kênh').trim();
    this.lastFormat = document.getElementById('vs-format')?.value || '16:9 TVC 4K';
    this.lastStyle = document.getElementById('vs-style')?.value || 'Doanh nghiệp Hiện đại';
    this.lastSource = document.getElementById('vs-source')?.value || 'Quay trực tiếp Mô hình 3D (WebGL)';
    window.__novaUpdateBillboard?.(this.lastBrand, this.lastTitle, this.lastTagline);

    const btn = document.getElementById('vs-run-btn');
    const badge = document.getElementById('vs-status-badge');
    const stepsEl = document.getElementById('vs-pipeline-steps');
    const canvas = document.getElementById('vs-canvas');
    const video = document.getElementById('vs-video');

    if (video) video.style.display = 'none';
    if (canvas) canvas.style.display = 'block';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ 6 Phòng ban đang phối hợp sản xuất...';
    }

    for (let s = 1; s <= 6; s++) {
      if (stepsEl) stepsEl.innerHTML = this._renderPipelineRows(s);
      if (badge) {
        badge.textContent = `⚡ Bước ${s}/6`;
        badge.style.background = '#1e3a8a';
        badge.style.color = '#38bdf8';
      }
      await new Promise((r) => setTimeout(r, 360));
    }

    if (stepsEl) stepsEl.innerHTML = this._renderPipelineRows(7);
    if (badge) badge.textContent = '🎞️ Đang render Video AI (10s)...';

    try {
      const blob = await this._renderVideoBlob(canvas);
      if (this.lastVideoUrl) URL.revokeObjectURL(this.lastVideoUrl);
      this.lastVideoUrl = URL.createObjectURL(blob);

      if (canvas) canvas.style.display = 'none';
      if (video) {
        video.src = this.lastVideoUrl;
        video.style.display = 'block';
        video.play().catch(() => {});
      }

      const dlBtn = document.getElementById('vs-download-btn');
      if (dlBtn) {
        dlBtn.href = this.lastVideoUrl;
        dlBtn.style.display = 'inline-flex';
      }

      this.lastStoryboard = `
        <strong style="color:#38bdf8;">📋 Kịch bản 4 cảnh đã xuất (Demo Data):</strong><br/>
        • <b>Cảnh 1 (0–2.5s):</b> Mở màn thương hiệu <b>${this.lastBrand}</b> &amp; Logo NOVA TECH MEDIA.<br/>
        • <b>Cảnh 2 (2.5–5s):</b> Thông điệp <b>"${this.lastTitle}"</b> — ${this.lastTagline}.<br/>
        • <b>Cảnh 3 (5–7.5s):</b> Chỉ số KPI chiến dịch &amp; Studio KV 11 – VFX KV 12 (${this.lastFormat}).<br/>
        • <b>Cảnh 4 (7.5–10s):</b> Phê duyệt phát hành (GĐ Bùi Đức Anh · PGĐ Hoàng Việt Anh).
      `;
      const sbEl = document.getElementById('vs-storyboard');
      if (sbEl) sbEl.innerHTML = this.lastStoryboard;
      const vBtn = document.getElementById('vs-voice-btn');
      if (vBtn) vBtn.style.display = 'inline-flex';

      if (badge) {
        badge.textContent = '✅ Đã xuất Video AI';
        badge.style.background = '#065f46';
        badge.style.color = '#6ee7b7';
      }

      enterpriseStore.recordAudit?.('Xuất Video AI', `Hoàn thành sản phẩm "${this.lastTitle}" cho ${this.lastBrand}`);
    } catch (err) {
      if (badge) badge.textContent = '⚠️ Lỗi render: ' + err.message;
    } finally {
      this.isRendering = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🚀 Chạy Quy Trình 6 Phòng Ban & Xuất Video AI';
      }
    }
  }

  _createAmbientAudioTrack() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      const master = audioCtx.createGain();
      master.gain.value = 0.08;
      master.connect(dest);

      const chords = [
        [261.63, 329.63, 392.0], // C major
        [220.0, 261.63, 329.63], // Am
        [174.61, 220.0, 261.63], // F major
        [196.0, 246.94, 293.66], // G major
      ];
      const now = audioCtx.currentTime;
      chords.forEach((chord, idx) => {
        const t0 = now + idx * 2.5;
        chord.forEach((freq) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.001, t0);
          g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.35);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 2.45);
          osc.connect(g);
          g.connect(master);
          osc.start(t0);
          osc.stop(t0 + 2.5);
        });
      });
      return { audioCtx, stream: dest.stream };
    } catch {
      return null;
    }
  }

  _renderVideoBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
        reject(new Error('Trình duyệt không hỗ trợ MediaRecorder'));
        return;
      }
      const videoStream = canvas.captureStream(30);
      const audio = this._createAmbientAudioTrack();
      const combinedStream = audio
        ? new MediaStream([...videoStream.getVideoTracks(), ...audio.stream.getAudioTracks()])
        : videoStream;

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(combinedStream, { mimeType });
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        if (audio?.audioCtx) audio.audioCtx.close().catch(() => {});
        resolve(new Blob(chunks, { type: mimeType }));
      };
      recorder.onerror = (e) => {
        if (audio?.audioCtx) audio.audioCtx.close().catch(() => {});
        reject(e.error || new Error('MediaRecorder error'));
      };

      const isVertical = this.lastFormat.includes('9:16');
      const useLive3D = this.lastSource.includes('Mô hình 3D');
      const liveWebGLCanvas = useLive3D ? document.querySelector('#canvas-container canvas') : null;
      const W = isVertical ? 540 : 960;
      const H = isVertical ? 960 : 540;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      const totalMs = 10000;
      const start = performance.now();
      recorder.start();

      const palette =
        this.lastStyle === 'Cyberpunk Công nghệ'
          ? ['#090d16', '#3b0764', '#22d3ee', '#f472b6']
          : this.lastStyle === 'Tối giản Sang trọng'
          ? ['#0f172a', '#1e293b', '#f59e0b', '#e2e8f0']
          : ['#0f172a', '#1e3a8a', '#06b6d4', '#38bdf8'];

      const scenes = [
        {
          tag: 'CẢNH 1 / 4 · THƯƠNG HIỆU ĐỒNG HÀNH',
          head: `${this.lastBrand}`,
          sub: 'Hợp tác sản xuất cùng Hệ thống Truyền thông NOVA TECH MEDIA',
          kpi: 'SẢNH LỄ TÂN (KV 1)  •  PHÒNG KINH DOANH (KV 3)',
        },
        {
          tag: 'CẢNH 2 / 4 · THÔNG ĐIỆP CHIẾN DỊCH',
          head: this.lastTitle,
          sub: this.lastTagline,
          kpi: `ĐỊNH DẠNG: ${this.lastFormat}  •  PHONG CÁCH: ${this.lastStyle}`,
        },
        {
          tag: 'CẢNH 3 / 4 · STUDIO & HẬU KỲ VFX 4K',
          head: 'Sản xuất Đa kênh & Đo lường ROI',
          sub: 'Dự kiến tiếp cận 1.2M+ Reach · Tỷ lệ tương tác 8.4% (Demo Data)',
          kpi: 'STUDIO (KV 11)  •  DỰNG PHIM & KỸ XẢO VFX (KV 12)',
        },
        {
          tag: 'CẢNH 4 / 4 · PHÊ DUYỆT & PHÁT SÓNG',
          head: 'SẢN PHẨM HOÀN CHỈNH',
          sub: 'Giám đốc: Bùi Đức Anh  •  Phó Giám đốc: Hoàng Việt Anh',
          kpi: 'NOVA TECH MEDIA ENTERPRISE  •  READY FOR BROADCAST',
        },
      ];

      const particles = Array.from({ length: 24 }, (_, i) => ({
        x: (i * 97) % 960,
        y: (i * 61) % 540,
        r: 2 + (i % 4),
        sp: 0.4 + (i % 5) * 0.25,
      }));

      const drawFrame = (now) => {
        const elapsed = Math.max(0, now - start);
        const progress = Math.min(1, elapsed / totalMs);
        const sIdx = Math.max(0, Math.min(3, Math.floor(progress * 4)));
        const localP = progress * 4 - sIdx;
        const sc = scenes[sIdx];

        if (liveWebGLCanvas && liveWebGLCanvas.width > 0 && liveWebGLCanvas.height > 0) {
          // Center-crop trực tiếp khung hình WebGL 3D thực tế sang tỷ lệ 9:16 hoặc 16:9
          const srcRatio = liveWebGLCanvas.width / liveWebGLCanvas.height;
          const dstRatio = W / H;
          let sx = 0, sy = 0, sw = liveWebGLCanvas.width, sh = liveWebGLCanvas.height;
          if (srcRatio > dstRatio) {
            sw = liveWebGLCanvas.height * dstRatio;
            sx = (liveWebGLCanvas.width - sw) / 2;
          } else {
            sh = liveWebGLCanvas.width / dstRatio;
            sy = (liveWebGLCanvas.height - sh) / 2;
          }
          ctx.drawImage(liveWebGLCanvas, sx, sy, sw, sh, 0, 0, W, H);
          const ov = ctx.createLinearGradient(0, H * 0.48, 0, H);
          ov.addColorStop(0, 'rgba(15,23,42,0)');
          ov.addColorStop(1, 'rgba(15,23,42,0.92)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, W, H);

          ctx.fillStyle = '#dc2626';
          ctx.fillRect(24, 24, 12, 12);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 14px Segoe UI, sans-serif';
          ctx.fillText('LIVE 3D  •  NOVA TECH MEDIA STUDIO', 44, 35);

          const cardY = H - 220;
          ctx.fillStyle = palette[2];
          ctx.font = 'bold 14px Segoe UI, sans-serif';
          ctx.fillText(sc.tag, 28, cardY);
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${isVertical ? 24 : 30}px Segoe UI, sans-serif`;
          this._fillWrapped(ctx, sc.head, 28, cardY + 34, W - 56, 32);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `${isVertical ? 16 : 19}px Segoe UI, sans-serif`;
          this._fillWrapped(ctx, sc.sub, 28, cardY + 102, W - 56, 24);

          ctx.fillStyle = '#1e293b';
          ctx.fillRect(28, H - 36, W - 56, 6);
          ctx.fillStyle = palette[2];
          ctx.fillRect(28, H - 36, (W - 56) * progress, 6);
        } else {
        // Background gradient
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, palette[0]);
        g.addColorStop(1, palette[1]);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        // Moving perspective grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 1;
        const shift = (elapsed * 0.04) % 48;
        for (let gx = -48; gx < W + 48; gx += 48) {
          ctx.beginPath(); ctx.moveTo(gx + shift, 0); ctx.lineTo(gx + shift, H); ctx.stroke();
        }
        for (let gy = 0; gy < H; gy += 48) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }

        // Floating particles
        ctx.fillStyle = palette[3];
        for (const pt of particles) {
          const px = (pt.x + elapsed * 0.03 * pt.sp) % W;
          const py = (pt.y + Math.sin(elapsed * 0.002 + pt.x) * 18 + H) % H;
          ctx.globalAlpha = 0.35;
          ctx.beginPath(); ctx.arc(px, py, pt.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#dc2626';
        ctx.fillRect(36, 38, 12, 12);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 14px Segoe UI, sans-serif';
        ctx.fillText('ON AIR  •  NOVA TECH AI STUDIO', 58, 49);

        const pad = 36;
        const cardY = isVertical ? 220 : 92;
        const cardH = isVertical ? 440 : 320;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(pad, cardY, W - pad * 2, cardH);
        ctx.fillStyle = palette[2];
        ctx.fillRect(pad, cardY, 8, cardH);

        const slideX = Math.max(0, (1 - Math.min(1, localP * 3.2)) * 36);
        ctx.fillStyle = palette[2];
        ctx.font = 'bold 16px Segoe UI, sans-serif';
        ctx.fillText(sc.tag, pad + 26 + slideX, cardY + 42);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${isVertical ? 28 : 34}px Segoe UI, sans-serif`;
        this._fillWrapped(ctx, sc.head, pad + 26 + slideX, cardY + 98, W - pad * 2 - 52, 40);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `${isVertical ? 19 : 21}px Segoe UI, sans-serif`;
        this._fillWrapped(ctx, sc.sub, pad + 26 + slideX, cardY + 210, W - pad * 2 - 52, 28);

        ctx.fillStyle = palette[3];
        ctx.font = 'bold 14px Segoe UI, sans-serif';
        ctx.fillText(sc.kpi, pad + 26 + slideX, cardY + cardH - 32);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pad, H - 64, W - pad * 2, 8);
        ctx.fillStyle = palette[2];
        ctx.fillRect(pad, H - 64, (W - pad * 2) * progress, 8);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '14px Segoe UI, sans-serif';
        ctx.fillText(`Thời lượng: ${(elapsed / 1000).toFixed(1)}s / 10.0s  •  NOVA TECH MEDIA`, pad, H - 30);
        }

        if (elapsed < totalMs) {
          requestAnimationFrame(drawFrame);
        } else {
          recorder.stop();
        }
      };

      requestAnimationFrame(drawFrame);
    });
  }

  _fillWrapped(ctx, text, x, y, maxW, lineH) {
    const words = String(text).split(' ');
    let line = '';
    let cy = y;
    for (const w of words) {
      const test = (line + ' ' + w).trim();
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, cy);
        line = w;
        cy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }

  _speakVoiceover() {
    const text = `Xin chào. Đây là sản phẩm video trí tuệ nhân tạo của Công ty Truyền thông Nô-va Tếch, thực hiện cho ${this.lastBrand}, với chiến dịch ${this.lastTitle}. ${this.lastTagline}. Sản phẩm được phê duyệt bởi Giám đốc Bùi Đức Anh và Phó Giám đốc Hoàng Việt Anh.`;
    officeDialogueService.speakCustomLine('NV-03', 'Lời bình Video AI', text, 'kv11-studio', 0.98);
  }
}
