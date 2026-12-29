import { enterpriseStore } from '../state/EnterpriseStore.js';
import { ENTERPRISE_DEMO_DATA } from '../config/enterpriseDemoData.js';

const STORAGE_KEY = 'nova_ai_brain_config_v1';
const ENDPOINT =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.netlify.app')
    ? '/.netlify/functions/ai-agent-brain'
    : '/api/ai-agent-brain';

const DEFAULT_CONFIG = {
  enabled: true,
  apiKey: '',
  model: 'gemini-3.5-flash-lite',
};

/**
 * Dịch vụ kết nối Trí tuệ AI thật (Google Gemini API) qua Netlify Function
 * kèm bộ nhớ hội thoại phiên (Conversation Memory) cho 7 AI Agent NOVA ENTERPRISE.
 */
class AiBrainService {
  constructor() {
    this.config = this._loadConfig();
    this.serverStatus = {
      checked: false,
      hasEnvKey: false,
      defaultModel: 'gemini-3.5-flash-lite',
      reachable: false,
    };
    this.history = [];
    this._listeners = [];
  }

  _loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_CONFIG };
      const parsed = JSON.parse(raw);
      const savedModel = String(parsed.model || DEFAULT_CONFIG.model).trim();
      const migratedModel =
        savedModel === 'gemini-2.5-flash' || savedModel === 'gemini-2.0-flash'
          ? 'gemini-3.5-flash-lite'
          : savedModel || DEFAULT_CONFIG.model;
      return {
        enabled: parsed.enabled !== undefined ? Boolean(parsed.enabled) : true,
        apiKey: String(parsed.apiKey || '').trim(),
        model: migratedModel,
      };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  getConfig() {
    return { ...this.config };
  }

  saveConfig(patch = {}) {
    this.config = {
      ...this.config,
      ...patch,
      apiKey: patch.apiKey !== undefined ? String(patch.apiKey).trim() : this.config.apiKey,
      model: patch.model !== undefined ? String(patch.model).trim() : this.config.model,
      enabled: patch.enabled !== undefined ? Boolean(patch.enabled) : this.config.enabled,
    };
    try {
      const safeToPersist = { ...this.config, apiKey: '' };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeToPersist));
    } catch {
      // ignore storage quota errors
    }
    this._notify();
    return this.getConfig();
  }

  onChange(cb) {
    this._listeners.push(cb);
  }

  _notify() {
    this._listeners.forEach((cb) => cb(this.getStatusSummary()));
  }

  getStatusSummary() {
    const hasKey = this.serverStatus.hasEnvKey || Boolean(this.config.apiKey);
    const active = Boolean(this.config.enabled && hasKey);
    return {
      active,
      enabled: this.config.enabled,
      hasKey,
      hasEnvKey: this.serverStatus.hasEnvKey,
      hasLocalKey: Boolean(this.config.apiKey),
      model: this.config.model,
      historyCount: this.history.length,
    };
  }

  isRealAiActive() {
    return this.getStatusSummary().active;
  }

  recordUserTurn(text) {
    this.history.push({ role: 'user', text: String(text || '').slice(0, 300) });
    if (this.history.length > 12) this.history.shift();
  }

  recordAgentTurn(agentName, text) {
    this.history.push({ role: 'agent', agentName, text: String(text || '').slice(0, 320) });
    if (this.history.length > 12) this.history.shift();
  }

  clearHistory() {
    this.history = [];
    this._notify();
  }

  buildEnterpriseContext() {
    const ov = enterpriseStore.getDirectorOverview();
    const d = ENTERPRISE_DEMO_DATA;
    return {
      sourceLabel: 'Demo Data / Mô phỏng',
      headcount: 40,
      floors: 4,
      departments: 10,
      orders: { total: ov.totalOrders, delivered: ov.deliveredOrders },
      finance: {
        cashCollectedMillionVND: ov.cashCollectedMillion,
        receivableDebtMillionVND: ov.receivableDebtMillion,
        operatingCostMillionVND: ov.operatingCostMillion,
        grossMarginPercent: d.finance.grossMarginPercent,
      },
      sales: {
        monthlyRevenueBillionVND: d.sales.revenueBillionVND,
        winRatePercent: d.sales.winRatePercent,
        pendingQuotes: d.sales.pendingQuotes,
      },
      crm: {
        openTickets: ov.openTickets,
        csatScore: d.crm.csatScore,
        retentionRatePercent: d.crm.retentionRatePercent,
      },
      marketing: {
        newLeads: d.marketing.newLeads,
        budgetMillionVND: d.marketing.budgetMillionVND,
        topChannel: d.marketing.topChannel,
      },
      hr: {
        payrollMillionVND: ov.totalPayrollMillion,
        attendanceRatePercent: d.hr.attendanceRatePercent,
        openPositions: d.hr.openPositions,
      },
      technical: {
        uptimePercent: d.technical.uptimePercent,
        avgLatencyMs: d.technical.avgLatencyMs,
        serverRacks: 6,
      },
    };
  }

  async checkServerStatus() {
    try {
      const res = await fetch(ENDPOINT, { method: 'GET' });
      const data = await res.json();
      if (res.ok && data?.ok) {
        this.serverStatus = {
          checked: true,
          hasEnvKey: Boolean(data.hasEnvKey),
          defaultModel: data.defaultModel || 'gemini-2.5-flash',
          reachable: true,
        };
        this._notify();
        return this.serverStatus;
      }
    } catch {
      // localhost static mode or offline
    }
    this.serverStatus = { ...this.serverStatus, checked: true, reachable: false };
    this._notify();
    return this.serverStatus;
  }

  async _post(payload) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        apiKey: payload.apiKey !== undefined ? payload.apiKey : this.config.apiKey,
        model: payload.model || this.config.model,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    return data;
  }

  async testConnection(apiKey = this.config.apiKey, model = this.config.model) {
    return this._post({ action: 'test', apiKey, model });
  }

  async routeIntent(message, selectedAgentId = 'nova-director') {
    const data = await this._post({
      action: 'route-intent',
      message,
      selectedAgentId,
      enterpriseContext: this.buildEnterpriseContext(),
      history: this.history,
    });
    return data.intent;
  }

  async thinkAsAgent(agentMeta, message, peerResults = []) {
    const data = await this._post({
      action: 'agent-think',
      agentId: agentMeta.id,
      agentName: agentMeta.name,
      agentRole: agentMeta.role,
      departmentName: agentMeta.departmentName,
      message,
      enterpriseContext: this.buildEnterpriseContext(),
      peerResults,
      history: this.history,
    });
    return data.reasoning;
  }
}

export const aiBrainService = new AiBrainService();
