import { enterpriseStore } from '../state/EnterpriseStore.js';

const STORAGE_KEY = 'nova_zalo_config_v1';
const ENDPOINT =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.netlify.app')
    ? '/.netlify/functions/send-zalo-report'
    : '/api/send-zalo-report';

function stripMarkdown(text) {
  return String(text || '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .trim();
}

export class ZaloService {
  constructor() {
    this.config = this._loadConfig();
  }

  _loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          botToken: typeof parsed.botToken === 'string' ? parsed.botToken.trim() : '',
          chatId: typeof parsed.chatId === 'string' ? parsed.chatId.trim() : '',
          autoSendAfterWorkflow: Boolean(parsed.autoSendAfterWorkflow),
          dailyScheduleEnabled: Boolean(parsed.dailyScheduleEnabled),
          dailyScheduleTime:
            typeof parsed.dailyScheduleTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.dailyScheduleTime)
              ? parsed.dailyScheduleTime
              : '17:30',
          lastScheduledDate: typeof parsed.lastScheduledDate === 'string' ? parsed.lastScheduledDate : '',
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      botToken: '',
      chatId: '',
      autoSendAfterWorkflow: false,
      dailyScheduleEnabled: false,
      dailyScheduleTime: '17:30',
      lastScheduledDate: '',
    };
  }

  getConfig() {
    return { ...this.config };
  }

  saveConfig({
    botToken = undefined,
    chatId = undefined,
    autoSendAfterWorkflow = undefined,
    dailyScheduleEnabled = undefined,
    dailyScheduleTime = undefined,
    lastScheduledDate = undefined,
  }) {
    this.config = {
      botToken: botToken !== undefined ? String(botToken).trim() : this.config.botToken,
      chatId: chatId !== undefined ? String(chatId).trim() : this.config.chatId,
      autoSendAfterWorkflow:
        autoSendAfterWorkflow !== undefined
          ? Boolean(autoSendAfterWorkflow)
          : this.config.autoSendAfterWorkflow,
      dailyScheduleEnabled:
        dailyScheduleEnabled !== undefined
          ? Boolean(dailyScheduleEnabled)
          : this.config.dailyScheduleEnabled,
      dailyScheduleTime:
        dailyScheduleTime !== undefined && /^\d{2}:\d{2}$/.test(String(dailyScheduleTime))
          ? String(dailyScheduleTime)
          : this.config.dailyScheduleTime,
      lastScheduledDate:
        lastScheduledDate !== undefined ? String(lastScheduledDate) : this.config.lastScheduledDate,
    };
    try {
      const safeToPersist = { ...this.config, botToken: '' };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeToPersist));
    } catch {
      // ignore storage errors
    }
    return this.getConfig();
  }

  async _callApi(method = 'GET', payload = null) {
    const res = await fetch(ENDPOINT, {
      method,
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        `Chưa kích hoạt Backend Function (${res.status}). Hãy deploy kèm thư mục functions/ trên Cloudflare Pages hoặc netlify dev.`
      );
    }

    const data = await res.json();
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Lỗi gửi yêu cầu Zalo (HTTP ${res.status}).`);
    }
    return data;
  }

  async checkStatus() {
    return this._callApi('GET');
  }

  async fetchRecentChats(overrideToken = null, timeout = 7) {
    const finalToken =
      (overrideToken !== null ? String(overrideToken).trim() : this.config.botToken) || undefined;
    return this._callApi('POST', {
      action: 'get-updates',
      botToken: finalToken,
      timeout,
    });
  }

  /**
   * Lắng nghe tin nhắn mới (long-polling tối đa 2 lượt x 7s ~ 14s) để tự bắt Chat ID ngay khi người dùng nhắn cho Bot.
   */
  async resolveChatId(overrideToken = null, { maxRounds = 2, onRound = null } = {}) {
    for (let round = 1; round <= maxRounds; round++) {
      onRound?.(round, maxRounds);
      const res = await this.fetchRecentChats(overrideToken, 7);
      const chats = res.chats || [];
      if (chats.length > 0) {
        const picked = chats[0];
        this.saveConfig({ chatId: picked.chatId });
        return {
          chatId: picked.chatId,
          displayName: picked.displayName || picked.chatId,
          chats,
          timedOut: false,
        };
      }
    }
    return { chatId: '', displayName: '', chats: [], timedOut: true };
  }

  async sendReport({
    reportTitle,
    agentName = 'NOVA Director',
    workflowName = 'Báo cáo Điều hành Tổng hợp',
    content,
    chatId = null,
    botToken = null,
    isDemoData = true,
  }) {
    let finalChatId = (chatId !== null ? String(chatId).trim() : this.config.chatId) || undefined;
    const finalToken =
      (botToken !== null ? String(botToken).trim() : this.config.botToken) || undefined;

    // Nếu chưa có Chat ID, tự động gọi getUpdates lấy Chat ID mới nhất trước khi gửi
    if (!finalChatId) {
      try {
        const auto = await this.resolveChatId(finalToken || null);
        if (auto.chatId) finalChatId = auto.chatId;
      } catch {
        // Bỏ qua để backend tiếp tục kiểm tra biến môi trường ZALO_CHAT_ID hoặc báo lỗi chuẩn
      }
    }

    return this._callApi('POST', {
      action: 'send-report',
      reportTitle,
      agentName,
      workflowName,
      content,
      chatId: finalChatId,
      botToken: finalToken,
      isDemoData,
    });
  }

  buildSessionReportPayload(taskRouter, overrides = {}) {
    const ov = enterpriseStore.getDirectorOverview();
    const recentLogs = (taskRouter?.sessionLogs || [])
      .filter((l) => l.tag !== 'Di chuyển' && l.tag !== 'Zalo')
      .slice(-4);

    const kpiLines = [
      `• Đơn hàng: ${ov.totalOrders} (${ov.deliveredOrders} đã bàn giao)`,
      `• Tiền đã thu: ${ov.cashCollectedMillion.toLocaleString('vi-VN')} tr VNĐ | Công nợ: ${ov.receivableDebtMillion.toLocaleString('vi-VN')} tr`,
      `• Chi phí vận hành: ${ov.operatingCostMillion.toLocaleString('vi-VN')} tr VNĐ | Ticket mở: ${ov.openTickets}`,
      `• Nhân sự hồ sơ: ${ov.employeeCount} người (Quỹ lương: ${ov.totalPayrollMillion} tr VNĐ)`,
    ];

    const logLines =
      recentLogs.length > 0
        ? [
            '',
            'Kết quả điều phối gần nhất:',
            ...recentLogs.map((l) => `- [${l.sender}]: ${stripMarkdown(l.text).split('\n')[0].slice(0, 140)}`),
          ]
        : [];

    return {
      reportTitle: overrides.reportTitle || 'Báo cáo Điều hành & Vận hành Doanh nghiệp',
      agentName: overrides.agentName || 'NOVA Director',
      workflowName: overrides.workflowName || 'Tổng hợp Phiên làm việc NOVA 3D',
      content: [...kpiLines, ...logLines].join('\n'),
      isDemoData: true,
    };
  }
}

export const zaloService = new ZaloService();
