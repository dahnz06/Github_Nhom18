export function vietnamizeForVietnameseTTS(text) {
  return String(text || '')
    .replace(/\bNOVA TECH\b/gi, 'Nô-va Tếch')
    .replace(/\bNOVA\b/gi, 'Nô-va')
    .replace(/\bMulti-Agent\b/gi, 'đa tác nhân')
    .replace(/\bContent Creator\b/gi, 'chuyên viên sáng tạo nội dung')
    .replace(/\bCamera Operator\b/gi, 'kỹ thuật viên quay phim')
    .replace(/\bVideo Editor\b/gi, 'kỹ thuật viên dựng phim')
    .replace(/\bProject Manager\b/gi, 'quản lý dự án')
    .replace(/\bStudio Media\b/gi, 'phòng quay phim và thu âm')
    .replace(/\bSocial Media\b/gi, 'mạng xã hội')
    .replace(/\bKey Visual\b/gi, 'hình ảnh chủ đạo')
    .replace(/\bBooking KOLs\b/gi, 'đặt lịch người nổi tiếng')
    .replace(/\bAccount Care\b/gi, 'chăm sóc khách hàng')
    .replace(/\bMarketing\b/gi, 'Ma-két-ting')
    .replace(/\bAdvertising\b/gi, 'quảng cáo')
    .replace(/\bCopywriter\b/gi, 'biên tập viên kịch bản')
    .replace(/\bDesigner\b/gi, 'chuyên viên thiết kế')
    .replace(/\bDesign\b/gi, 'thiết kế đồ họa')
    .replace(/\bContent\b/gi, 'nội dung')
    .replace(/\bProducer\b/gi, 'đạo diễn sản xuất')
    .replace(/\bAccount\b/gi, 'chuyên viên kinh doanh')
    .replace(/\bBrief\b/gi, 'bản yêu cầu chiến dịch')
    .replace(/\bProposal\b/gi, 'đề xuất dự án')
    .replace(/\bDirector\b/gi, 'Giám đốc điều hành')
    .replace(/\bSales\b/gi, 'Kinh doanh')
    .replace(/\bFinance\b/gi, 'Tài chính')
    .replace(/\bCRM\b/gi, 'chăm sóc khách hàng')
    .replace(/\bHR\b/gi, 'Nhân sự')
    .replace(/\bTech\b/gi, 'Kỹ thuật')
    .replace(/\bTikTok\b/gi, 'Tích Tóc')
    .replace(/\bFacebook\b/gi, 'Phây-búc')
    .replace(/\bYouTube\b/gi, 'Diu-túp')
    .replace(/\bStudio\b/gi, 'phòng quay')
    .replace(/\bPodcast\b/gi, 'phát thanh số')
    .replace(/\bHost\b/gi, 'người dẫn chương trình')
    .replace(/\bMC\b/gi, 'người dẫn chương trình')
    .replace(/\bEditor\b/gi, 'kỹ thuật viên dựng phim')
    .replace(/\bVFX\b/gi, 'kỹ xảo hình ảnh')
    .replace(/\bIMC\b/gi, 'truyền thông tích hợp')
    .replace(/\bROI\b/gi, 'hiệu quả đầu tư')
    .replace(/\bSLA\b/gi, 'tiêu chuẩn dịch vụ')
    .replace(/\bNAS\b/gi, 'máy chủ lưu trữ')
    .replace(/\b4K\b/gi, 'bốn ca')
    .replace(/\bAI\b/g, 'trí tuệ nhân tạo')
    .replace(/\bKPI\b/gi, 'chỉ số hiệu suất')
    .replace(/\bVIP\b/gi, 'khách hàng quan trọng');
}

/**
 * Dịch vụ Hội thoại Tiếng Việt & Âm thanh Môi trường (Web Speech API + Web Audio API).
 * - Chỉ phát âm thanh sau thao tác chủ động của người dùng.
 * - Dừng hội thoại cũ trước khi phát hội thoại mới (không bao giờ phát chồng).
 * - Đồng bộ phụ đề (#subtitle-bar) và bong bóng thoại 3D trên đầu nhân vật.
 */
class OfficeDialogueService {
  constructor() {
    this.isMuted = false;
    this.subtitlesEnabled = true;
    this.volume = 0.85;
    this.currentZoneId = null;
    this._audioCtx = null;
    this._mediaDest = null;
    this._keepaliveStarted = false;
    this._isRecordingCanvas = false;
    this._ambienceTimer = null;
    this._currentTtsAudio = null;
    this._speakToken = 0;
    this._onLineStart = null;
    this._onSpeakEnd = null;

    this.zoneDialogues = {
      'kv1-reception': [
        { staffId: 'NV-01', speaker: 'Trần Minh Thư (Lễ tân)', pitch: 1.16, line: 'Chào anh Quân, mời anh ngồi khu sofa đợi một chút, em báo lên Ban Giám đốc xuống đón anh họp pitching gói TVC ạ.' },
        { staffId: 'NV-30', speaker: 'Nguyễn Minh Quân (Đối tác VIP)', pitch: 0.92, line: 'Cảm ơn em, bên anh cũng mang sẵn brief chiến dịch quý mới để trao đổi với Giám đốc Bùi Đức Anh.' },
      ],
      'kv2-director': [
        { staffId: 'NV-03', speaker: 'Bùi Đức Anh (Giám đốc)', pitch: 0.9, line: 'Việt Anh ơi, bản Proposal cho Tập đoàn An Bình anh thấy ổn rồi, em đôn đốc bên Studio và Hậu kỳ chốt lịch quay tuần này nhé.' },
        { staffId: 'NV-04', speaker: 'Hoàng Việt Anh (Phó Giám đốc)', pitch: 1.0, line: 'Dạ anh, em đã giao bên Creative chuẩn bị kịch bản 4 cảnh và báo Tài chính duyệt ngân sách ngay sáng nay rồi ạ.' },
      ],
      'kv3-sales': [
        { staffId: 'NV-05', speaker: 'Vũ Thành Đạt (Trưởng phòng Account)', pitch: 0.94, line: 'Minh và Ánh kiểm tra lại báo giá gói IMC 120 triệu cho Minh Phát nhé, khách cần chốt hợp đồng trong chiều nay.' },
        { staffId: 'NV-06', speaker: 'Hoàng Gia Minh (Account)', pitch: 1.05, line: 'Dạ em đang gửi hợp đồng bản mềm qua khách và chuyển yêu cầu thiết kế sang phòng Marketing ạ.' },
      ],
      'kv4-crm': [
        { staffId: 'NV-08', speaker: 'Đặng Thảo Vy (Trưởng nhóm Account Care)', pitch: 1.15, line: 'Huy ơi, khách hàng vừa phản hồi muốn chỉnh lại câu slogan ở giây thứ 5 của video, em báo gấp qua bên Dựng phim nhé.' },
        { staffId: 'NV-09', speaker: 'Bùi Quang Huy (Chăm sóc KH)', pitch: 0.95, line: 'Ok chị Vy, em vừa tạo ticket ưu tiên cao và chuyển yêu cầu sang ekip hậu kỳ xử lý ngay cho kịp deadline ạ.' },
      ],
      'kv5-marketing': [
        { staffId: 'NV-10', speaker: 'Võ Gia Huy (Trưởng phòng Marketing)', pitch: 0.95, line: 'Chiến dịch lần này cần tập trung vào nhóm khách hàng trẻ. Em kiểm tra lại dữ liệu và đề xuất các kênh phù hợp nhé.' },
        { staffId: 'NV-11', speaker: 'Trịnh Mai Phương (Designer)', pitch: 1.18, line: 'Dạ, em sẽ phân tích TikTok và Facebook trước, rồi chỉnh lại tiêu đề Key Visual cho nổi bật hơn ạ.' },
      ],
      'kv6-finance': [
        { staffId: 'NV-13', speaker: 'Trần Thu Hà (Kế toán trưởng)', pitch: 1.12, line: 'Tuấn đối chiếu giúp chị khoản tạm ứng thuê thiết bị quay Studio và chi phí booking KOLs tháng này nhé.' },
        { staffId: 'NV-14', speaker: 'Ngô Minh Tuấn (Kế toán)', pitch: 0.94, line: 'Dạ chị Hà, em đã khớp xong chứng từ 120 triệu từ Minh Phát và cập nhật bảng cân đối ngân sách rồi ạ.' },
      ],
      'kv7-hr': [
        { staffId: 'NV-16', speaker: 'Phạm Bảo Ngọc (Trưởng phòng Nhân sự)', pitch: 1.15, line: 'Yến sắp xếp lịch phỏng vấn 2 bạn Video Editor chiều nay, còn Kiên tổng hợp ngày công tăng ca của ekip quay TVC nhé.' },
        { staffId: 'NV-17', speaker: 'Nguyễn Hải Yến (Tuyển dụng)', pitch: 1.2, line: 'Dạ chị Ngọc, em đã gửi thư mời phỏng vấn và chuẩn bị sẵn hồ sơ onboarding cho nhân sự mới ạ.' },
      ],
      'kv8-technical': [
        { staffId: 'NV-19', speaker: 'Lê Hoàng Nam (Trưởng phòng Kỹ thuật)', pitch: 0.92, line: 'Mạnh kiểm tra lại đường truyền NAS và dashboard đo ROI chiến dịch, đảm bảo không bị nghẽn khi xuất file 4K.' },
        { staffId: 'NV-20', speaker: 'Đinh Công Mạnh (Kỹ sư Dữ liệu)', pitch: 1.02, line: 'Hệ thống đang ổn định 99,9%, tốc độ đồng bộ dữ liệu đạt 42 mili-giây, sẵn sàng phục vụ hậu kỳ ạ.' },
      ],
      'kv9-meeting': [
        { staffId: 'NV-22', speaker: 'Chu Anh Dũng (Điều phối Họp)', pitch: 0.96, line: 'Mời đại diện Account, Creative và Kỹ thuật tổng duyệt lại bản nháp TVC trước khi trình Giám đốc phê duyệt phát hành.' },
        { staffId: 'NV-23', speaker: 'Lưu Bích Ngọc (Creative Review)', pitch: 1.14, line: 'Nhịp cắt cảnh 2 rất mượt rồi, chỉ cần tăng âm lượng nhạc nền thêm một chút ở đoạn kết là chuẩn ạ.' },
      ],
      'kv10-lounge': [
        { staffId: 'NV-25', speaker: 'Cao Thu Trang (Phân tích Xu hướng)', pitch: 1.16, line: 'Mọi người ơi, tuần này xu hướng video ngắn dạng review văn phòng thực tế đang tăng tương tác rất mạnh trên TikTok.' },
        { staffId: 'NV-27', speaker: 'Đào Nhật Hạ (Producer)', pitch: 1.08, line: 'Hay quá Trang, để mình đưa ngay ý tưởng này vào kịch bản quay tại Studio Tầng 2 chiều nay luôn!' },
      ],
      'kv11-studio': [
        { staffId: 'NV-41', speaker: 'Nguyễn Tuấn Khải (Đạo diễn Hình ảnh)', pitch: 0.92, line: 'Đội quay đã chuẩn bị đủ thiết bị chưa? Ánh sáng đèn key-light nâng lên một chút, chuẩn bị bấm máy!' },
        { staffId: 'NV-42', speaker: 'Lê Bảo Trâm (Host & MC Studio)', pitch: 1.18, line: 'Đã kiểm tra máy quay và ánh sáng. Studio sẵn sàng để bắt đầu quay tập review NOVA TECH mới nhất ạ.' },
      ],
      'kv12-postprod': [
        { staffId: 'NV-44', speaker: 'Trần Quốc Trung (Trưởng nhóm Dựng phim)', pitch: 0.93, line: 'Anh em ghép xong lớp kỹ xảo VFX logo NOVA chưa, nhớ xuất bản Master 4K và kiểm tra lại phần âm thanh nhé.' },
        { staffId: 'NV-45', speaker: 'Phạm Minh Châu (Colorist & VFX)', pitch: 1.15, line: 'Video đã dựng xong bản nháp. Em đang chỉnh màu điện ảnh và kiểm tra lại âm thanh trước khi xuất file ạ.' },
      ],
    };
  }

  setCallbacks({ onLineStart = null, onSpeakEnd = null } = {}) {
    this._onLineStart = onLineStart;
    this._onSpeakEnd = onSpeakEnd;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.isMuted) this.stop();
  }

  setSubtitlesEnabled(enabled) {
    this.subtitlesEnabled = Boolean(enabled);
    if (!this.subtitlesEnabled) this._renderSubtitle('', '');
  }

  getDialogue(zoneId) {
    return this.zoneDialogues[zoneId] || this.zoneDialogues['kv1-reception'];
  }

  _renderSubtitle(speaker, line) {
    const bar = document.getElementById('subtitle-bar');
    if (!bar) return;
    if (!this.subtitlesEnabled || !line) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }
    bar.classList.remove('hidden');
    bar.innerHTML = `<span class="subtitle-speaker">🗣️ ${speaker}:</span> <span class="subtitle-text">"${line}"</span>`;
  }

  _stopAmbience() {
    if (this._ambienceTimer) {
      clearInterval(this._ambienceTimer);
      this._ambienceTimer = null;
    }
  }

  _startAmbience(zoneId) {
    this._stopAmbience();
    if (this.isMuted || this.volume <= 0.02) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this._audioCtx || this._audioCtx.state === 'closed') {
        this._audioCtx = new AudioCtx();
      }
      if (this._audioCtx.state === 'suspended') {
        this._audioCtx.resume().catch(() => {});
      }

      const isStudio = zoneId === 'kv11-studio' || zoneId === 'kv12-postprod';
      const isMeeting = zoneId === 'kv9-meeting' || zoneId === 'kv2-director';
      const intervalMs = isStudio ? 950 : isMeeting ? 1300 : 420;

      this._ambienceTimer = setInterval(() => {
        if (this.isMuted || !this._audioCtx) return;
        const t = this._audioCtx.currentTime;
        const osc = this._audioCtx.createOscillator();
        const g = this._audioCtx.createGain();
        const ambVol = Math.min(0.03, this.volume * 0.025);

        if (isStudio) {
          // Soft camera shutter / studio equipment blip
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(680, t);
          osc.frequency.exponentialRampToValueAtTime(240, t + 0.06);
          g.gain.setValueAtTime(ambVol, t);
          g.gain.exponentialRampToValueAtTime(0.0005, t + 0.07);
          osc.connect(g);
          g.connect(this._audioCtx.destination);
          if (this._mediaDest) g.connect(this._mediaDest);
          osc.start(t);
          osc.stop(t + 0.075);
        } else if (isMeeting) {
          // Soft ambient room tone
          osc.type = 'sine';
          osc.frequency.setValueAtTime(220, t);
          g.gain.setValueAtTime(ambVol * 0.6, t);
          g.gain.exponentialRampToValueAtTime(0.0005, t + 0.25);
          osc.connect(g);
          g.connect(this._audioCtx.destination);
          if (this._mediaDest) g.connect(this._mediaDest);
          osc.start(t);
          osc.stop(t + 0.26);
        } else {
          // Soft keyboard typing click
          osc.type = 'square';
          osc.frequency.setValueAtTime(900 + Math.random() * 500, t);
          g.gain.setValueAtTime(ambVol * 0.5, t);
          g.gain.exponentialRampToValueAtTime(0.0005, t + 0.022);
          osc.connect(g);
          g.connect(this._audioCtx.destination);
          if (this._mediaDest) g.connect(this._mediaDest);
          osc.start(t);
          osc.stop(t + 0.025);
        }
      }, intervalMs);
    } catch {
      // ignore Web Audio autoplay restrictions
    }
  }

  getRecorderAudioStream() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this._audioCtx || this._audioCtx.state === 'closed') {
        this._audioCtx = new AudioCtx();
      }
      if (this._audioCtx.state === 'suspended') {
        this._audioCtx.resume().catch(() => {});
      }
      if (!this._mediaDest && typeof this._audioCtx.createMediaStreamDestination === 'function') {
        this._mediaDest = this._audioCtx.createMediaStreamDestination();
      }
      if (this._mediaDest && !this._keepaliveStarted) {
        this._keepaliveStarted = true;
        const osc = this._audioCtx.createOscillator();
        const g = this._audioCtx.createGain();
        g.gain.value = 0.00001;
        osc.connect(g);
        g.connect(this._mediaDest);
        osc.start();
      }
      return this._mediaDest?.stream || null;
    } catch {
      return null;
    }
  }

  setCanvasRecordingActive(active) {
    this._isRecordingCanvas = Boolean(active);
  }

  stop() {
    this._speakToken += 1;
    this._stopAmbience();
    this._renderSubtitle('', '');
    if (this._currentTtsAudio) {
      try {
        this._currentTtsAudio.pause();
        this._currentTtsAudio.src = '';
      } catch {
        // ignore
      }
      this._currentTtsAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this._onSpeakEnd?.();
  }

  _playWorkerTts(text, token, onDone) {
    const ttsBase = window.location.hostname.endsWith('.workers.dev')
      ? '/api/tts-vi'
      : 'https://nova-enterprise-3d.ducanhskyy.workers.dev/api/tts-vi';
    const clean = vietnamizeForVietnameseTTS(text).slice(0, 190);
    const audio = new Audio(`${ttsBase}?text=${encodeURIComponent(clean)}`);
    audio.volume = this.volume;
    audio.playbackRate = 1.12;
    this._currentTtsAudio = audio;
    audio.onended = () => {
      if (this._speakToken === token) onDone?.();
    };
    audio.onerror = () => {
      if (this._speakToken === token) onDone?.();
    };
    audio.play().catch(() => {
      if (this._speakToken === token) onDone?.();
    });
  }

  speakZoneDialogue(zoneId) {
    this.currentZoneId = zoneId;
    this.stop();
    if (this.isMuted) return;

    const token = this._speakToken;
    const lines = this.getDialogue(zoneId);
    this._startAmbience(zoneId);

    const voices = window.speechSynthesis?.getVoices?.() || [];
    const viVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('vi'));

    if (!viVoice || !('speechSynthesis' in window)) {
      let i = 0;
      const nextLine = () => {
        if (this._speakToken !== token) return;
        if (i >= lines.length) {
          this._stopAmbience();
          this._renderSubtitle('', '');
          this._onSpeakEnd?.();
          return;
        }
        const item = lines[i++];
        this._renderSubtitle(item.speaker, item.line);
        this._onLineStart?.(item.staffId, item.speaker, item.line);
        this._playWorkerTts(item.line, token, nextLine);
      };
      nextLine();
      return;
    }

    setTimeout(() => {
      if (this._speakToken !== token) return;
      lines.forEach((item, idx) => {
        const utter = new SpeechSynthesisUtterance(vietnamizeForVietnameseTTS(item.line));
        utter.lang = 'vi-VN';
        utter.voice = viVoice;
        utter.pitch = item.pitch || 1.0;
        utter.rate = 1.05;
        utter.volume = this.volume;
        window.__novaDialogueUtter = utter;
        let started = false;

        utter.onstart = () => {
          started = true;
          if (this._speakToken !== token) return;
          this._renderSubtitle(item.speaker, item.line);
          this._onLineStart?.(item.staffId, item.speaker, item.line);
        };
        utter.onerror = () => {
          if (this._speakToken === token && idx === 0) {
            this._playWorkerTts(item.line, token, () => {
              this._stopAmbience();
              this._renderSubtitle('', '');
              this._onSpeakEnd?.();
            });
          }
        };
        utter.onend = () => {
          if (this._speakToken !== token) return;
          if (idx === lines.length - 1) {
            this._stopAmbience();
            this._renderSubtitle('', '');
            this._onSpeakEnd?.();
          }
        };
        window.speechSynthesis.resume?.();
        window.speechSynthesis.speak(utter);
        if (idx === 0) {
          setTimeout(() => {
            if (!started && this._speakToken === token) {
              try { window.speechSynthesis.cancel(); } catch {}
              this._renderSubtitle(item.speaker, item.line);
              this._onLineStart?.(item.staffId, item.speaker, item.line);
              this._playWorkerTts(item.line, token, () => {
                this._stopAmbience();
                this._renderSubtitle('', '');
                this._onSpeakEnd?.();
              });
            }
          }, 1200);
        }
      });
    }, 75);
  }

  speakCustomLine(staffId, speaker, line, zoneId = null, pitch = 1.02, onDone = null) {
    this.stop();
    if (this.isMuted || !line) {
      if (onDone) setTimeout(onDone, 4000);
      return;
    }
    const token = this._speakToken;
    if (zoneId) this._startAmbience(zoneId);
    const finishAll = () => {
      this._stopAmbience();
      this._renderSubtitle('', '');
      this._onSpeakEnd?.();
      if (this._speakToken === token) onDone?.();
    };

    const voices = window.speechSynthesis?.getVoices?.() || [];
    const viVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('vi'));

    if (this._isRecordingCanvas || !viVoice || !('speechSynthesis' in window)) {
      this._renderSubtitle(speaker, line);
      this._onLineStart?.(staffId, speaker, line);
      this._playWorkerTts(line, token, finishAll);
      return;
    }

    setTimeout(() => {
      if (this._speakToken !== token) return;
      let started = false;
      const utter = new SpeechSynthesisUtterance(vietnamizeForVietnameseTTS(line));
      utter.lang = 'vi-VN';
      utter.voice = viVoice;
      utter.pitch = pitch;
      utter.rate = 1.05;
      utter.volume = this.volume;
      window.__novaDialogueUtter = utter;
      utter.onstart = () => {
        started = true;
        if (this._speakToken !== token) return;
        this._renderSubtitle(speaker, line);
        this._onLineStart?.(staffId, speaker, line);
      };
      utter.onerror = () => {
        if (this._speakToken !== token) return;
        this._renderSubtitle(speaker, line);
        this._onLineStart?.(staffId, speaker, line);
        this._playWorkerTts(line, token, finishAll);
      };
      utter.onend = () => {
        if (this._speakToken !== token) return;
        finishAll();
      };
      window.speechSynthesis.resume?.();
      window.speechSynthesis.speak(utter);
      setTimeout(() => {
        if (!started && this._speakToken === token) {
          try { window.speechSynthesis.cancel(); } catch {}
          this._renderSubtitle(speaker, line);
          this._onLineStart?.(staffId, speaker, line);
          this._playWorkerTts(line, token, finishAll);
        }
      }, 1200);
    }, 75);
  }

  speakStaffLine(person) {
    if (!person) return;
    const text = `${person.name}, ${person.role} tại ${person.deptName}, đang thực hiện: ${person.currentTask}.`;
    this.speakCustomLine(person.id, `${person.name} (${person.role})`, text, person.departmentZoneId, 1.04);
  }
}

export const officeDialogueService = new OfficeDialogueService();
