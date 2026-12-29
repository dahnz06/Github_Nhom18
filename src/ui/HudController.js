import { ENTERPRISE_WORKFLOWS } from '../agents/EnterpriseWorkflows.js';
import { collectDailyDigest, NOVA_DAILY_DIGEST_META } from '../agents/DailyDigestAgent.js';
import { aiBrainService } from '../agents/AiBrainService.js';
import { zaloService } from './ZaloService.js';

/**
 * Điều khiển bảng Chat, Giao việc, Theo dõi phối hợp liên phòng ban,
 * chuỗi suy luận logic (Reasoning Trace) và tích hợp gửi báo cáo qua Zalo Bot API.
 */
export class HudController {
  constructor({ taskRouter, agentRenderer }) {
    this.taskRouter = taskRouter;
    this.agentRenderer = agentRenderer;

    this.logEl = document.getElementById('task-log');
    this.selectEl = document.getElementById('target-agent-select');
    this.workflowSelectEl = document.getElementById('workflow-select');
    this.runWorkflowBtn = document.getElementById('run-workflow-btn');
    this.inputEl = document.getElementById('task-input');
    this.sendBtn = document.getElementById('send-task-btn');
    this.demoBtn = document.getElementById('run-demo-btn');
    this.exportBtn = document.getElementById('export-report-btn');
    this.dailyDigestBtn = document.getElementById('daily-digest-zalo-btn');
    this.sendZaloBtn = document.getElementById('send-zalo-btn');
    this.configZaloBtn = document.getElementById('config-zalo-btn');
    this.configAiBtn = document.getElementById('config-ai-btn');
    this.resetBtn = document.getElementById('reset-agents-btn');
    this.patrolBtn = document.getElementById('toggle-patrol-btn');
    this.consoleEl = document.getElementById('task-console');
    this.toggleConsoleBtn = document.getElementById('toggle-console-btn');
    this.isExpanded = false;
    this._isSendingZalo = false;

    // Modal cấu hình Zalo
    this.zaloModal = document.getElementById('zalo-modal');
    this.zaloModalClose = document.getElementById('zalo-modal-close');
    this.zaloEnvStatus = document.getElementById('zalo-env-status');
    this.zaloAutoSendChk = document.getElementById('zalo-auto-send');
    this.zaloDailyScheduleChk = document.getElementById('zalo-daily-schedule-enabled');
    this.zaloDailyScheduleTime = document.getElementById('zalo-daily-schedule-time');
    this.zaloBotTokenInput = document.getElementById('zalo-bot-token-input');
    this.zaloToggleTokenBtn = document.getElementById('zalo-toggle-token-btn');
    this.zaloChatIdInput = document.getElementById('zalo-chat-id-input');
    this.zaloFetchChatsBtn = document.getElementById('zalo-fetch-chats-btn');
    this.zaloChatList = document.getElementById('zalo-chat-list');
    this.zaloTestBtn = document.getElementById('zalo-test-btn');
    this.zaloSaveBtn = document.getElementById('zalo-save-btn');
    this.zaloFeedback = document.getElementById('zalo-modal-feedback');

    // Modal cấu hình AI thật (Gemini API)
    this.aiModal = document.getElementById('ai-modal');
    this.aiModalClose = document.getElementById('ai-modal-close');
    this.aiEnvStatus = document.getElementById('ai-env-status');
    this.aiEnabledChk = document.getElementById('ai-enabled-chk');
    this.aiModelSelect = document.getElementById('ai-model-select');
    this.aiApiKeyInput = document.getElementById('ai-api-key-input');
    this.aiElevenLabsInput = document.getElementById('ai-elevenlabs-key-input');
    this.aiToggleKeyBtn = document.getElementById('ai-toggle-key-btn');
    this.aiClearMemoryBtn = document.getElementById('ai-clear-memory-btn');
    this.aiTestBtn = document.getElementById('ai-test-btn');
    this.aiSaveBtn = document.getElementById('ai-save-btn');
    this.aiFeedback = document.getElementById('ai-modal-feedback');

    this._populateSelect();
    this._populateWorkflows();
    this._bindEvents();
    this._bindZaloModal();
    this._bindAiModal();
    this._startDailyDigestScheduler();
    this._updateAiButtonState();
    aiBrainService.onChange(() => this._updateAiButtonState());
    aiBrainService.checkServerStatus();
  }

  _nowTime() {
    return new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  _populateWorkflows() {
    if (!this.workflowSelectEl) return;
    this.workflowSelectEl.innerHTML = '';
    for (const wf of ENTERPRISE_WORKFLOWS) {
      const opt = document.createElement('option');
      opt.value = wf.id;
      opt.textContent = wf.shortLabel;
      opt.title = wf.title;
      this.workflowSelectEl.appendChild(opt);
    }
  }

  _populateSelect() {
    this.selectEl.innerHTML = '';
    for (const agent of this.agentRenderer.getAllAgentStates()) {
      const opt = document.createElement('option');
      opt.value = agent.id;
      opt.textContent = `${agent.icon || '✨'} ${agent.name}`;
      this.selectEl.appendChild(opt);
    }
  }

  _bindEvents() {
    this.sendBtn.addEventListener('click', () => this._handleSend());
    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._handleSend();
    });

    this.demoBtn.addEventListener('click', () => {
      this._setConsoleExpanded(true);
      this.taskRouter.runMonthlyReportScenario(
        'Lập báo cáo tổng hợp tình hình kinh doanh, tài chính, nhân sự và vận hành toàn công ty tháng này'
      );
    });

    this.resetBtn.addEventListener('click', () => {
      this.taskRouter.resetWorkflow();
    });

    if (this.exportBtn) {
      this.exportBtn.addEventListener('click', async () => {
        const md = this.taskRouter.exportMarkdownReport();
        try {
          await navigator.clipboard?.writeText(md);
        } catch {
          // clipboard fallback ignored
        }
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'NOVA_Enterprise_Report.md';
        a.click();
        URL.revokeObjectURL(url);
        this.appendLog({
          time: this._nowTime(),
          sender: '📄 Hệ thống Báo cáo',
          receiver: 'Người dùng',
          text: 'Đã xuất tệp **NOVA_Enterprise_Report.md** và sao chép nội dung báo cáo (kèm nhãn Demo Data) để đưa vào slide/báo cáo môn học.',
          tag: 'Xuất báo cáo',
        });
      });
    }

    if (this.dailyDigestBtn) {
      this.dailyDigestBtn.addEventListener('click', () => {
        this._setConsoleExpanded(true);
        this.runDailyDigestAndSendZalo('Kích hoạt nhanh');
      });
    }

    if (this.sendZaloBtn) {
      this.sendZaloBtn.addEventListener('click', () => {
        this._setConsoleExpanded(true);
        this.sendCurrentReportToZalo();
      });
    }

    if (this.configZaloBtn) {
      this.configZaloBtn.addEventListener('click', () => this.openZaloConfig());
    }

    if (this.configAiBtn) {
      this.configAiBtn.addEventListener('click', () => this.openAiConfig());
    }

    if (this.patrolBtn) {
      this.patrolBtn.addEventListener('click', () => {
        const next = !this.taskRouter.patrolEnabled;
        this.taskRouter.setPatrolEnabled(next);
        this.patrolBtn.textContent = `Tự động: ${next ? 'BẬT' : 'TẮT'}`;
        this.patrolBtn.classList.toggle('active', next);
      });
    }

    if (this.runWorkflowBtn && this.workflowSelectEl) {
      this.runWorkflowBtn.addEventListener('click', () => {
        this._setConsoleExpanded(true);
        this.taskRouter.runWorkflow(this.workflowSelectEl.value);
      });
    }

    if (this.toggleConsoleBtn) {
      this.toggleConsoleBtn.addEventListener('click', () => {
        this._setConsoleExpanded(!this.isExpanded);
      });
    }
  }

  _showModalFeedback(msg, isError = false) {
    if (!this.zaloFeedback) return;
    this.zaloFeedback.textContent = msg;
    this.zaloFeedback.classList.remove('hidden', 'error', 'success');
    this.zaloFeedback.classList.add(isError ? 'error' : 'success');
  }

  async openZaloConfig() {
    if (!this.zaloModal) return;
    const cfg = zaloService.getConfig();
    if (this.zaloAutoSendChk) this.zaloAutoSendChk.checked = cfg.autoSendAfterWorkflow;
    if (this.zaloDailyScheduleChk) this.zaloDailyScheduleChk.checked = cfg.dailyScheduleEnabled;
    if (this.zaloDailyScheduleTime) this.zaloDailyScheduleTime.value = cfg.dailyScheduleTime || '17:30';
    if (this.zaloBotTokenInput) {
      this.zaloBotTokenInput.value = cfg.botToken || '';
      this.zaloBotTokenInput.type = 'password';
    }
    if (this.zaloToggleTokenBtn) this.zaloToggleTokenBtn.textContent = '👁️ Hiện';
    if (this.zaloChatIdInput) this.zaloChatIdInput.value = cfg.chatId;
    if (this.zaloChatList) this.zaloChatList.innerHTML = '';
    if (this.zaloFeedback) this.zaloFeedback.classList.add('hidden');

    this.zaloModal.classList.remove('hidden');

    if (this.zaloEnvStatus) {
      this.zaloEnvStatus.textContent = '⏳ Đang kiểm tra kết nối Netlify Function...';
      try {
        const st = await zaloService.checkStatus();
        if (st.configured) {
          this.zaloEnvStatus.innerHTML =
            `✅ <strong>Đã cấu hình ZALO_BOT_TOKEN trên Netlify</strong> (ưu tiên dùng biến môi trường)` +
            (st.hasDefaultChatId
              ? ' · Đã có sẵn <code>ZALO_CHAT_ID</code> mặc định.'
              : ' · Nhập Chat ID bên dưới hoặc bấm Lấy Chat ID tự động.');
        } else if (cfg.botToken) {
          this.zaloEnvStatus.innerHTML =
            '✅ <strong>Sẵn sàng sử dụng bằng ZALO_BOT_TOKEN đã lưu trên trình duyệt của bạn</strong> (không cần cấu hình biến môi trường Netlify).';
        } else {
          this.zaloEnvStatus.innerHTML =
            'ℹ️ <strong>Chưa đặt ZALO_BOT_TOKEN trên Netlify.</strong> Bạn chỉ cần dán trực tiếp <code>ZALO_BOT_TOKEN</code> vào ô bên dưới để dùng ngay trên web!';
        }
      } catch (err) {
        this.zaloEnvStatus.textContent = `⚠️ ${err.message}`;
      }
    }
  }

  _bindZaloModal() {
    if (!this.zaloModal) return;

    this.zaloModalClose?.addEventListener('click', () => {
      this.zaloModal.classList.add('hidden');
    });
    this.zaloModal.addEventListener('click', (e) => {
      if (e.target === this.zaloModal) this.zaloModal.classList.add('hidden');
    });

    this.zaloToggleTokenBtn?.addEventListener('click', () => {
      if (!this.zaloBotTokenInput) return;
      const isHidden = this.zaloBotTokenInput.type === 'password';
      this.zaloBotTokenInput.type = isHidden ? 'text' : 'password';
      this.zaloToggleTokenBtn.textContent = isHidden ? '🙈 Ẩn' : '👁️ Hiện';
    });

    // Tự động lưu localStorage khi người dùng nhập token / chatId / đổi checkbox / giờ gửi
    const autoPersistConfig = () => {
      zaloService.saveConfig({
        botToken: this.zaloBotTokenInput?.value || '',
        chatId: this.zaloChatIdInput?.value || '',
        autoSendAfterWorkflow: Boolean(this.zaloAutoSendChk?.checked),
        dailyScheduleEnabled: Boolean(this.zaloDailyScheduleChk?.checked),
        dailyScheduleTime: this.zaloDailyScheduleTime?.value || '17:30',
      });
    };
    this.zaloBotTokenInput?.addEventListener('change', autoPersistConfig);
    this.zaloBotTokenInput?.addEventListener('blur', autoPersistConfig);
    this.zaloChatIdInput?.addEventListener('change', autoPersistConfig);
    this.zaloAutoSendChk?.addEventListener('change', autoPersistConfig);
    this.zaloDailyScheduleChk?.addEventListener('change', autoPersistConfig);
    this.zaloDailyScheduleTime?.addEventListener('change', autoPersistConfig);

    this.zaloModal.querySelectorAll('.zalo-time-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const presetTime = btn.dataset.time;
        if (this.zaloDailyScheduleTime && presetTime) {
          this.zaloDailyScheduleTime.value = presetTime;
          autoPersistConfig();
          this._showModalFeedback(`Đã đặt khung giờ tự động tổng hợp cuối ngày: ${presetTime}.`, false);
        }
      });
    });

    const renderChatOptions = (chats) => {
      if (!this.zaloChatList) return;
      if (chats.length === 0) {
        this.zaloChatList.innerHTML =
          '<div class="mini-item">Chưa có tin nhắn gần nhất nào gửi tới Bot. Hãy nhắn thử 1 câu bất kỳ (ví dụ: "Xin chào") cho Bot trên Zalo rồi bấm Lưu cấu hình hoặc Lấy Chat ID lại.</div>';
        return;
      }
      this.zaloChatList.innerHTML = chats
        .map(
          (c) => `
          <button type="button" class="zalo-chat-option" data-chat-id="${c.chatId}">
            <strong>${c.displayName}</strong> <span class="pill-tag">${c.chatType}</span>
            <div class="zalo-chat-sub">ID: <code>${c.chatId}</code>${c.lastText ? ` · "${c.lastText}"` : ''}</div>
          </button>`
        )
        .join('');
      this.zaloChatList.querySelectorAll('.zalo-chat-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.chatId || '';
          if (this.zaloChatIdInput) this.zaloChatIdInput.value = picked;
          autoPersistConfig();
          this._showModalFeedback(`Đã chọn & lưu Chat ID: ${picked}. Bấm "Gửi tin nhắn test" để kiểm tra.`, false);
        });
      });
    };

    this.zaloSaveBtn?.addEventListener('click', async () => {
      const tokenVal = this.zaloBotTokenInput?.value?.trim() || '';
      let chatIdVal = this.zaloChatIdInput?.value?.trim() || '';
      const autoSendVal = Boolean(this.zaloAutoSendChk?.checked);
      const scheduleEnabledVal = Boolean(this.zaloDailyScheduleChk?.checked);
      const scheduleTimeVal = this.zaloDailyScheduleTime?.value || '17:30';

      let saved = zaloService.saveConfig({
        botToken: tokenVal,
        chatId: chatIdVal,
        autoSendAfterWorkflow: autoSendVal,
        dailyScheduleEnabled: scheduleEnabledVal,
        dailyScheduleTime: scheduleTimeVal,
      });

      // Nếu chưa có Chat ID, tự động lắng nghe Zalo Bot (~14 giây) khi bấm Lưu cấu hình
      let autoNote = '';
      if (!chatIdVal) {
        if (this.zaloSaveBtn) this.zaloSaveBtn.disabled = true;
        try {
          const auto = await zaloService.resolveChatId(tokenVal || null, {
            maxRounds: 2,
            onRound: (round, total) => {
              this._showModalFeedback(
                `⏳ Đang lắng nghe Zalo Bot (lượt ${round}/${total})... Hãy mở Zalo và nhắn ngay 1 chữ (vd: "hi") cho Bot để tự lấy Chat ID!`,
                false
              );
            },
          });
          renderChatOptions(auto.chats || []);
          if (auto.chatId) {
            chatIdVal = auto.chatId;
            if (this.zaloChatIdInput) this.zaloChatIdInput.value = chatIdVal;
            saved = zaloService.getConfig();
            autoNote = ` · Đã tự động điền Chat ID: ${chatIdVal} (${auto.displayName})`;
          } else {
            this._showModalFeedback(
              '✅ Bot Token hợp lệ & đã lưu! Chưa thấy tin nhắn mới gửi tới Bot trong 14 giây qua — hãy bấm "🔍 Lấy Chat ID tự động" rồi mở Zalo nhắn ngay chữ "hi" cho Bot (nếu Bot đang bật Webhook hãy tắt Webhook trước).',
              false
            );
            return;
          }
        } catch (err) {
          this._showModalFeedback(
            `⚠️ Đã lưu cài đặt, nhưng chưa tự lấy được Chat ID: ${err.message}`,
            true
          );
          return;
        } finally {
          if (this.zaloSaveBtn) this.zaloSaveBtn.disabled = false;
        }
      }

      this._showModalFeedback(
        `✅ Đã lưu cấu hình Zalo (Token: ${saved.botToken ? 'Đã lưu' : 'Biến Netlify'}${saved.chatId ? ` · Chat ID: ${saved.chatId}` : ''}${autoNote} · Lịch cuối ngày: ${saved.dailyScheduleEnabled ? `BẬT (${saved.dailyScheduleTime})` : 'TẮT'}).`,
        false
      );
      this.appendLog({
        time: this._nowTime(),
        sender: '⚙️ Cấu hình Zalo',
        receiver: 'Hệ thống',
        text: `Đã lưu cấu hình Zalo: Tự động sau Workflow **${saved.autoSendAfterWorkflow ? 'BẬT' : 'TẮT'}** · Tổng hợp cuối ngày **${saved.dailyScheduleEnabled ? `BẬT (${saved.dailyScheduleTime})` : 'TẮT'}**${saved.chatId ? ` · Chat ID \`${saved.chatId}\`` : ''}.`,
        tag: 'Zalo',
      });
    });

    this.zaloFetchChatsBtn?.addEventListener('click', async () => {
      autoPersistConfig();
      if (this.zaloFetchChatsBtn) this.zaloFetchChatsBtn.disabled = true;
      try {
        const auto = await zaloService.resolveChatId(this.zaloBotTokenInput?.value || '', {
          maxRounds: 2,
          onRound: (round, total) => {
            this._showModalFeedback(
              `⏳ Đang lắng nghe tin nhắn từ Zalo Bot (lượt ${round}/${total} · ~14 giây)... Hãy mở Zalo nhắn 1 chữ (vd: "hi") cho Bot ngay lúc này!`,
              false
            );
          },
        });
        const chats = auto.chats || [];
        renderChatOptions(chats);
        if (auto.chatId && this.zaloChatIdInput) {
          this.zaloChatIdInput.value = auto.chatId;
          autoPersistConfig();
          this._showModalFeedback(
            `✅ Đã bắt được & tự điền Chat ID: ${auto.chatId} (${auto.displayName})! Bấm "🧪 Gửi tin nhắn test" ngay.`,
            false
          );
        } else {
          this._showModalFeedback(
            '✅ Bot Token hợp lệ nhưng chưa có tin nhắn mới trong 14 giây vừa qua. Hãy bấm lại "🔍 Lấy Chat ID tự động" rồi nhắn chữ "hi" cho Bot trên Zalo ngay trong lúc đang lắng nghe.',
            false
          );
        }
      } catch (err) {
        this._showModalFeedback(`❌ ${err.message}`, true);
      } finally {
        if (this.zaloFetchChatsBtn) this.zaloFetchChatsBtn.disabled = false;
      }
    });

    this.zaloTestBtn?.addEventListener('click', async () => {
      autoPersistConfig();
      if (this.zaloTestBtn) this.zaloTestBtn.disabled = true;
      this._showModalFeedback('⏳ Đang gửi tin nhắn test về Zalo...', false);
      const chatIdVal = this.zaloChatIdInput?.value?.trim() || '';
      const tokenVal = this.zaloBotTokenInput?.value?.trim() || '';
      try {
        const res = await zaloService.sendReport({
          reportTitle: 'Kiểm tra kết nối Zalo Bot API',
          agentName: 'NOVA Director',
          workflowName: 'Test kết nối hệ thống',
          content:
            'Kết nối giữa NOVA ENTERPRISE 3D và Zalo Bot Platform API hoạt động ổn định!\nHệ thống sẵn sàng gửi báo cáo tự động sau mỗi Workflow.',
          chatId: chatIdVal || null,
          botToken: tokenVal || null,
          isDemoData: true,
        });
        this._showModalFeedback(`✅ ${res.message} (Chat ID: ${res.chatId})`, false);
        this.appendLog({
          time: this._nowTime(),
          sender: '💬 Zalo Bot',
          receiver: `Chat ${res.chatId}`,
          text: `**${res.message}** (Tin nhắn test kết nối · \`[Demo Data / Mô phỏng]\`).`,
          tag: 'Zalo',
        });
      } catch (err) {
        this._showModalFeedback(`❌ ${err.message}`, true);
        this.appendLog({
          time: this._nowTime(),
          sender: '💬 Zalo Bot',
          receiver: 'Hệ thống',
          text: `Không gửi được tin nhắn test: ${err.message}`,
          tag: 'Lỗi Zalo',
        });
      } finally {
        if (this.zaloTestBtn) this.zaloTestBtn.disabled = false;
      }
    });
  }

  _startDailyDigestScheduler() {
    const checkTick = () => {
      const cfg = zaloService.getConfig();
      if (!cfg.dailyScheduleEnabled || !cfg.dailyScheduleTime) return;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      if (currentHHMM === cfg.dailyScheduleTime && cfg.lastScheduledDate !== todayKey) {
        zaloService.saveConfig({ lastScheduledDate: todayKey });
        this._setConsoleExpanded(true);
        this.runDailyDigestAndSendZalo(`Lịch tự động ${cfg.dailyScheduleTime}`);
      }
    };
    setInterval(checkTick, 20000);
  }

  async runDailyDigestAndSendZalo(triggerLabel = 'Kích hoạt nhanh') {
    if (this._isSendingZalo) return;
    this._isSendingZalo = true;
    if (this.dailyDigestBtn) this.dailyDigestBtn.disabled = true;
    if (this.sendZaloBtn) this.sendZaloBtn.disabled = true;

    this.appendLog({
      time: this._nowTime(),
      sender: `📰 ${NOVA_DAILY_DIGEST_META.name}`,
      receiver: '7 Phòng ban',
      text: `Đang thu thập dữ liệu công việc trong ngày từ **Director · Sales · CRM · Marketing · Finance · HR · Technical** (${triggerLabel})...`,
      tag: 'Daily Digest',
    });

    await new Promise((r) => setTimeout(r, 450));

    const digest = collectDailyDigest({
      agentRenderer: this.agentRenderer,
      taskRouter: this.taskRouter,
    });

    this.appendLog({
      time: this._nowTime(),
      sender: `📰 ${NOVA_DAILY_DIGEST_META.name}`,
      receiver: 'Người dùng (Preview)',
      text: digest.previewMarkdown,
      tag: NOVA_DAILY_DIGEST_META.skillName,
      thoughtSteps: digest.thoughtSteps,
    });

    this.appendLog({
      time: this._nowTime(),
      sender: '💬 Zalo Bot',
      receiver: 'Zalo API',
      text: 'Đang gửi Báo cáo Tổng hợp Cuối ngày về Zalo Bot...',
      tag: 'Zalo',
    });

    try {
      const res = await zaloService.sendReport({
        reportTitle: digest.reportTitle,
        agentName: NOVA_DAILY_DIGEST_META.name,
        workflowName: `Tổng hợp công việc cuối ngày (${triggerLabel})`,
        content: digest.zaloContent,
        isDemoData: true,
      });
      this.appendLog({
        time: this._nowTime(),
        sender: `📰 ${NOVA_DAILY_DIGEST_META.name}`,
        receiver: `Zalo Chat ${res.chatId}`,
        text: `✅ **${res.message}** lúc ${res.sentAt} (\`${digest.reportTitle}\` · \`[Demo Data / Mô phỏng]\`).`,
        tag: 'Zalo',
      });
    } catch (err) {
      this.appendLog({
        time: this._nowTime(),
        sender: `📰 ${NOVA_DAILY_DIGEST_META.name}`,
        receiver: 'Hệ thống',
        text: `❌ Gửi báo cáo cuối ngày về Zalo thất bại: ${err.message}`,
        tag: 'Lỗi Zalo',
      });
    } finally {
      this._isSendingZalo = false;
      if (this.dailyDigestBtn) this.dailyDigestBtn.disabled = false;
      if (this.sendZaloBtn) this.sendZaloBtn.disabled = false;
    }
  }

  async sendCurrentReportToZalo(overrides = {}) {
    if (this._isSendingZalo) return;
    this._isSendingZalo = true;
    if (this.sendZaloBtn) this.sendZaloBtn.disabled = true;

    this.appendLog({
      time: this._nowTime(),
      sender: '💬 Zalo Bot',
      receiver: 'Zalo API',
      text: 'Đang gửi báo cáo về Zalo...',
      tag: 'Zalo',
    });

    try {
      const payload = zaloService.buildSessionReportPayload(this.taskRouter, overrides);
      const res = await zaloService.sendReport(payload);
      this.appendLog({
        time: this._nowTime(),
        sender: '💬 Zalo Bot',
        receiver: `Chat ${res.chatId}`,
        text: `✅ **${res.message}** lúc ${res.sentAt} (\`${payload.workflowName}\` · \`[Demo Data / Mô phỏng]\`).`,
        tag: 'Zalo',
      });
    } catch (err) {
      this.appendLog({
        time: this._nowTime(),
        sender: '💬 Zalo Bot',
        receiver: 'Hệ thống',
        text: `❌ Gửi Zalo thất bại: ${err.message}`,
        tag: 'Lỗi Zalo',
      });
    } finally {
      this._isSendingZalo = false;
      if (this.sendZaloBtn) this.sendZaloBtn.disabled = false;
    }
  }

  _updateAiButtonState() {
    if (!this.configAiBtn) return;
    const st = aiBrainService.getStatusSummary();
    if (st.active) {
      this.configAiBtn.textContent = '🧠 AI: Gemini';
      this.configAiBtn.classList.add('ai-live');
      this.configAiBtn.title = `Đang bật Trí tuệ AI thật (${st.model}) · Bộ nhớ: ${st.historyCount} lượt`;
    } else {
      this.configAiBtn.textContent = '🧠 AI: Mô phỏng';
      this.configAiBtn.classList.remove('ai-live');
      this.configAiBtn.title = 'Nhấn để gắn Gemini API Key và bật Trí tuệ AI thật cho 7 Agent';
    }
  }

  _showAiFeedback(msg, isError = false) {
    if (!this.aiFeedback) return;
    this.aiFeedback.textContent = msg;
    this.aiFeedback.classList.remove('hidden', 'error', 'success');
    this.aiFeedback.classList.add(isError ? 'error' : 'success');
  }

  async openAiConfig() {
    if (!this.aiModal) return;
    const cfg = aiBrainService.getConfig();
    if (this.aiEnabledChk) this.aiEnabledChk.checked = cfg.enabled;
    if (this.aiModelSelect) this.aiModelSelect.value = cfg.model || 'gemini-3.5-flash-lite';
    if (this.aiApiKeyInput) {
      this.aiApiKeyInput.value = cfg.apiKey || '';
      this.aiApiKeyInput.type = 'password';
    }
    if (this.aiElevenLabsInput) {
      try {
        this.aiElevenLabsInput.value = localStorage.getItem('nova_elevenlabs_key') || '';
      } catch {
        this.aiElevenLabsInput.value = '';
      }
    }
    if (this.aiToggleKeyBtn) this.aiToggleKeyBtn.textContent = '👁️ Hiện';
    if (this.aiFeedback) this.aiFeedback.classList.add('hidden');
    this.aiModal.classList.remove('hidden');

    if (this.aiEnvStatus) {
      this.aiEnvStatus.textContent = 'Đang kiểm tra trạng thái AI Brain Function trên Netlify...';
      const st = await aiBrainService.checkServerStatus();
      const summary = aiBrainService.getStatusSummary();
      if (st.hasEnvKey) {
        this.aiEnvStatus.innerHTML =
          '✅ <strong>Đã phát hiện GEMINI_API_KEY trên Netlify Environment Variables.</strong> 7 AI Agent sẵn sàng suy luận thật ngay lập tức!';
      } else if (summary.hasLocalKey) {
        this.aiEnvStatus.innerHTML =
          `✅ <strong>Đang dùng GEMINI_API_KEY lưu cục bộ trên trình duyệt</strong> (Model: <code>${summary.model}</code> · Bộ nhớ phiên: ${summary.historyCount} lượt).`;
      } else {
        this.aiEnvStatus.innerHTML =
          'ℹ️ <strong>Chưa có GEMINI_API_KEY.</strong> Hãy dán API Key miễn phí từ Google AI Studio vào ô bên dưới rồi bấm <strong>Lưu cấu hình AI</strong> để kích hoạt trí tuệ AI thật.';
      }
    }
  }

  _bindAiModal() {
    if (!this.aiModal) return;
    const close = () => this.aiModal.classList.add('hidden');
    this.aiModalClose?.addEventListener('click', close);
    this.aiModal.addEventListener('click', (e) => {
      if (e.target === this.aiModal) close();
    });

    this.aiToggleKeyBtn?.addEventListener('click', () => {
      if (!this.aiApiKeyInput) return;
      const hidden = this.aiApiKeyInput.type === 'password';
      this.aiApiKeyInput.type = hidden ? 'text' : 'password';
      this.aiToggleKeyBtn.textContent = hidden ? '🙈 Ẩn' : '👁️ Hiện';
    });

    this.aiClearMemoryBtn?.addEventListener('click', () => {
      aiBrainService.clearHistory();
      this._showAiFeedback('🧹 Đã xóa bộ nhớ hội thoại phiên hiện tại cho cả 7 AI Agent.');
    });

    this.aiSaveBtn?.addEventListener('click', () => {
      if (this.aiElevenLabsInput) {
        try {
          localStorage.setItem('nova_elevenlabs_key', this.aiElevenLabsInput.value.trim());
        } catch {
          // ignore
        }
      }
      const saved = aiBrainService.saveConfig({
        enabled: Boolean(this.aiEnabledChk?.checked),
        model: this.aiModelSelect?.value || 'gemini-3.5-flash-lite',
        apiKey: this.aiApiKeyInput?.value || '',
      });
      const active = aiBrainService.isRealAiActive();
      this._showAiFeedback(
        active
          ? `✅ Đã lưu cấu hình AI thật (${saved.model}). Giờ bạn có thể nhập bất kỳ câu hỏi tự do nào cho 7 Agent!`
          : '✅ Đã lưu cấu hình. Hệ thống đang chạy ở chế độ Mô phỏng cục bộ (chưa bật hoặc chưa nhập API Key).'
      );
    });

    this.aiTestBtn?.addEventListener('click', async () => {
      const apiKey = this.aiApiKeyInput?.value.trim() || '';
      const model = this.aiModelSelect?.value || 'gemini-3.5-flash-lite';
      if (this.aiTestBtn) this.aiTestBtn.disabled = true;
      this._showAiFeedback('⏳ Đang gửi lệnh kiểm thử tới Google Gemini API...');
      try {
        const res = await aiBrainService.testConnection(apiKey, model);
        aiBrainService.saveConfig({
          enabled: Boolean(this.aiEnabledChk?.checked),
          model,
          apiKey: apiKey || aiBrainService.getConfig().apiKey,
        });
        this._showAiFeedback(`✅ ${res.reply} (${res.model} · ${res.latencyMs}ms)`);
      } catch (err) {
        this._showAiFeedback(`❌ Kiểm tra thất bại: ${err.message}`, true);
      } finally {
        if (this.aiTestBtn) this.aiTestBtn.disabled = false;
      }
    });
  }

  _setConsoleExpanded(expanded) {
    this.isExpanded = expanded;
    if (this.consoleEl) {
      this.consoleEl.classList.toggle('expanded', expanded);
    }
    if (this.toggleConsoleBtn) {
      this.toggleConsoleBtn.textContent = expanded ? 'Thu gọn ▾' : 'Mở rộng ▴';
    }
  }

  _handleSend() {
    const text = this.inputEl.value.trim();
    if (!text) return;
    this._setConsoleExpanded(true);
    const targetId = this.selectEl.value;
    this.inputEl.value = '';
    this.taskRouter.sendDirectTask(targetId, text);
  }

  _formatRichText(raw) {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="demo-badge">$1</code>')
      .replace(/\n/g, '<br/>');
  }

  appendLog({ time, sender, receiver, text, tag, thoughtSteps = null }) {
    const item = document.createElement('div');
    item.className = 'task-log-item';

    const reasoningHtml =
      Array.isArray(thoughtSteps) && thoughtSteps.length > 0
        ? `<details class="reasoning-trace">
             <summary>Xem chuỗi suy luận logic (${thoughtSteps.length} bước)</summary>
             <div class="reasoning-steps">
               ${thoughtSteps.map((s) => `<div class="reasoning-step">${this._formatRichText(s)}</div>`).join('')}
             </div>
           </details>`
        : '';

    item.innerHTML = `
      <div class="task-log-meta">
        <span><strong>${sender}</strong> → ${receiver}</span>
        <span>${tag ? `[${tag}] · ` : ''}${time}</span>
      </div>
      <div class="task-log-text">${this._formatRichText(text)}</div>
      ${reasoningHtml}
    `;
    this.logEl.appendChild(item);
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }
}
