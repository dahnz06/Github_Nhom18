import { AGENT_STATUS } from '../config/agents.js';
import { OFFICE_ZONES, getZoneCameraFocus } from '../config/zones.js';
import { toTowerPos } from '../config/floors.js';
import { parseCommandIntent, generateDomainReasoning } from './AgentReasoningEngine.js';
import { ENTERPRISE_WORKFLOWS } from './EnterpriseWorkflows.js';
import { AGENT_SKILLS, extractPromptMetrics } from './AgentSkills.js';
import { aiBrainService } from './AiBrainService.js';
import { enterpriseStore } from '../state/EnterpriseStore.js';

/**
 * Bộ định tuyến tác vụ & phối hợp đa Agent cho NOVA ENTERPRISE.
 * Hiển thị rõ thứ tự từng bước phối hợp giữa các phòng ban, cập nhật currentTask
 * và đồng bộ trạng thái 3D.
 */
export class TaskRouter {
  constructor({
    agentRenderer,
    officeScene,
    zoneBuilder,
    furnitureBuilder = null,
    onLog,
    onStateChange,
    onWorkflowComplete = null,
  }) {
    this.agentRenderer = agentRenderer;
    this.officeScene = officeScene;
    this.zoneBuilder = zoneBuilder;
    this.furnitureBuilder = furnitureBuilder;
    this.onLog = onLog;
    this.onStateChange = onStateChange;
    this.onWorkflowComplete = onWorkflowComplete;
    this.isRunning = false;
    this.patrolEnabled = true;
    this._patrolTimer = null;
    this._patrolStep = 0;
    this.sessionLogs = [];
    this._startPatrolLoop();
  }

  setPatrolEnabled(enabled) {
    this.patrolEnabled = enabled;
    if (!enabled && !this.isRunning) {
      this.agentRenderer.resetAllAgents();
      this.onStateChange();
    }
  }

  _startPatrolLoop() {
    const routines = [
      {
        agentId: 'nova-sales',
        task: 'Trao đổi khách hàng tại KV 10 (Tầng 1)',
        label: 'NOVA Sales đi thang máy xuống bàn Bistro KV 10 (Tầng 1) trao đổi nhanh.',
        destZoneId: 'kv10-lounge',
        destLocal: [10.8, 0, 9.0],
      },
      {
        agentId: 'nova-technical',
        task: 'Kiểm tra cụm 3 Server Rack KV 8 (Tầng 3)',
        label: 'NOVA Technical kiểm tra đèn tín hiệu cụm 3 tủ Server Rack tại KV 8 (Tầng 3).',
        destZoneId: 'kv8-technical',
        destLocal: [18.1, 0, -0.35],
      },
      {
        agentId: 'nova-hr',
        task: 'Đón nhân sự tại Sảnh Lễ Tân KV 1 (Tầng 1)',
        label: 'NOVA HR đi thang máy xuống Sảnh Lễ Tân (KV 1 · Tầng 1) đón nhân sự mới.',
        destZoneId: 'kv1-reception',
        destLocal: [-7.6, 0, 10.6],
      },
      {
        agentId: 'nova-crm',
        task: 'Đồng bộ phản hồi khách tại KV 3 (Tầng 2)',
        label: 'NOVA CRM ghé Phòng Kinh doanh (KV 3 · Tầng 2) cập nhật phản hồi khách hàng.',
        destZoneId: 'kv3-sales',
        destLocal: [-10.8, 0, 0.45],
      },
      {
        agentId: 'nova-finance',
        task: 'Báo cáo nhanh tại Phòng Giám đốc KV 2 (Tầng 4)',
        label: 'NOVA Finance đi thang máy lên Phòng Giám đốc (KV 2 · Tầng 4) trình duyệt ngân sách.',
        destZoneId: 'kv2-director',
        destLocal: [1.4, 0, -9.6],
      },
    ];

    const runPatrolTick = async () => {
      if (!this.patrolEnabled || this.isRunning) return;
      const item = routines[this._patrolStep % routines.length];
      this._patrolStep++;

      this._setStatus(item.agentId, AGENT_STATUS.COORDINATING, item.task);
      const destWorld = toTowerPos(item.destZoneId, item.destLocal);
      this.agentRenderer.walkPath(item.agentId, [destWorld]);
      this._emit('Hoạt động văn phòng', item.agentId.toUpperCase(), item.label, 'Di chuyển');

      await this._delay(6500);
      if (!this.patrolEnabled || this.isRunning) return;

      this.agentRenderer.returnAgentHome(item.agentId);
      await this._delay(5500);
      if (!this.isRunning) {
        this._setStatus(item.agentId, AGENT_STATUS.READY, 'Trực tại bàn làm việc');
      }
    };

    setTimeout(runPatrolTick, 2500);
    this._patrolTimer = setInterval(runPatrolTick, 13000);
  }

  _emit(sender, receiver, text, tag = '', thoughtSteps = null) {
    const entry = {
      time: new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      sender,
      receiver,
      text,
      tag,
      thoughtSteps,
    };
    this.sessionLogs.push(entry);
    if (this.sessionLogs.length > 60) this.sessionLogs.shift();
    this.onLog(entry);
  }

  /**
   * Kích hoạt Skill độc đáo riêng của từng AI Agent (kèm di chuyển & xoay hướng 3D).
   */
  async runAgentSkill(agentId, promptText = '') {
    if (this.isRunning) return;
    const skill = AGENT_SKILLS[agentId];
    const agent = this.agentRenderer.getAgentState(agentId);
    if (!skill || !agent) return;

    const cleanPrompt = String(promptText || '').trim();
    this.isRunning = true;
    try {
      this.agentRenderer.resetAllAgents();
      this.agentRenderer.selectAgent(agentId);
      this.agentRenderer.setAgentSkill(agentId, skill.name);
      this._setStatus(agentId, AGENT_STATUS.PROCESSING, `Kích hoạt Skill: ${skill.name}`);
      this._focusZone(skill.actionZoneId);

      if (cleanPrompt) {
        this._emit('Người dùng', `${agent.name} (${skill.name})`, cleanPrompt, 'Tham số Skill');
      }

      if (Array.isArray(skill.actionPath) && skill.actionPath.length > 0) {
        const destLocal = skill.actionPath[skill.actionPath.length - 1];
        const destWorld = toTowerPos(skill.actionZoneId, destLocal);
        const lookWorld = skill.actionLookAt ? toTowerPos(skill.actionZoneId, skill.actionLookAt) : null;
        this.agentRenderer.walkPath(agentId, [destWorld], lookWorld);
        await this._waitForArrival([agentId], 9000);
      }

      await this._delay(650);
      const res = skill.execute(cleanPrompt);
      this._emit(
        `${agent.name}`,
        'Người dùng',
        res.summaryText,
        `Skill · ${skill.name}`,
        res.thoughtSteps
      );
      this._setStatus(agentId, AGENT_STATUS.COMPLETED, `Hoàn tất Skill: ${skill.name}`);
    } finally {
      this.isRunning = false;
    }

    setTimeout(() => {
      if (this.isRunning) return;
      this.agentRenderer.setAgentSkill(agentId, null);
      this.agentRenderer.returnAgentHome(agentId);
      this._setStatus(agentId, AGENT_STATUS.READY, 'Trực tại bàn làm việc');
    }, 2800);
  }

  _runDynamicReasoning(agentId, message, peerResults = []) {
    const metrics = extractPromptMetrics(message);
    const hasCondition =
      metrics.hasAnyParam ||
      metrics.hasUrgent ||
      metrics.hasScaleUp ||
      metrics.hasCutCost ||
      message.toLowerCase().includes('skill');
    const skill = AGENT_SKILLS[agentId];

    if (peerResults.length === 0 && skill && hasCondition) {
      return { ...skill.execute(message), usedSkill: skill.name };
    }

    const base = generateDomainReasoning(agentId, message, peerResults);
    if (peerResults.length > 0 && agentId === 'nova-director' && skill && hasCondition) {
      const directorSkill = skill.execute(message);
      return {
        thoughtSteps: [...directorSkill.thoughtSteps.slice(0, 3), ...base.thoughtSteps.slice(2)],
        summaryText: `${base.summaryText}\n${directorSkill.summaryText.split('\n').slice(1, 3).join('\n')}`,
      };
    }
    return base;
  }

  /**
   * Xuất báo cáo tổng hợp Markdown phục vụ trình diễn & báo cáo môn học.
   */
  exportMarkdownReport() {
    const ov = enterpriseStore.getDirectorOverview();
    const s = enterpriseStore.state;
    const nowStr = new Date().toLocaleString('vi-VN');
    const lines = [
      '# BÁO CÁO ĐIỀU HÀNH DOANH NGHIỆP — NOVA ENTERPRISE 3D',
      `- **Thời điểm xuất:** ${nowStr}`,
      `- **Nguồn dữ liệu:** ${s.sourceLabel}`,
      '',
      '## 1. Chỉ số Tổng quan Doanh nghiệp',
      `- **Tổng đơn hàng:** ${ov.totalOrders} (${ov.deliveredOrders} đã bàn giao)`,
      `- **Tiền đã thu:** ${ov.cashCollectedMillion.toLocaleString('vi-VN')} triệu VNĐ`,
      `- **Công nợ phải thu:** ${ov.receivableDebtMillion.toLocaleString('vi-VN')} triệu VNĐ`,
      `- **Chi phí vận hành:** ${ov.operatingCostMillion.toLocaleString('vi-VN')} triệu VNĐ`,
      `- **Nhân sự hồ sơ:** ${ov.employeeCount} người (Quỹ lương ${ov.totalPayrollMillion} triệu VNĐ) · **Ticket mở:** ${ov.openTickets}`,
      '',
      '## 2. Nhật ký Điều phối & Kết quả AI Agent',
    ];
    for (const log of this.sessionLogs.slice(-15)) {
      lines.push(`### [${log.time}] ${log.sender} → ${log.receiver} (${log.tag || 'Tác vụ'})`);
      lines.push(log.text);
      if (Array.isArray(log.thoughtSteps) && log.thoughtSteps.length > 0) {
        lines.push('**Chuỗi suy luận:**');
        log.thoughtSteps.forEach((st) => lines.push(`- ${st}`));
      }
      lines.push('');
    }
    return lines.join('\n');
  }

  _setStatus(agentId, status, currentTask = null) {
    this.agentRenderer.setAgentStatus(agentId, status);
    if (currentTask !== null) {
      this.agentRenderer.setAgentTask(agentId, currentTask);
    }
    this.onStateChange();
  }

  _delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  _shortSummaryLine(result) {
    const firstBullet = result.summaryText
      .split('\n')
      .find((line) => line.trim().startsWith('•'));
    return firstBullet ? firstBullet.replace(/^•\s*/, '') : 'Đã hoàn tất phân tích chuyên môn.';
  }

  async runMonthlyReportScenario() {
    return this.runWorkflow('wf1-monthly-report');
  }

  /**
   * Nhận diện lệnh tự do trùng với 1 trong 4 Workflow chuẩn.
   */
  _matchWorkflowFromText(message) {
    const t = message.toLowerCase();
    if (t.includes('đặt mua') || t.includes('đặt hàng') || t.includes('giao hàng') || t.includes('xuất kho')) {
      return 'wf0-order-fulfillment';
    }
    if (t.includes('onboarding') || t.includes('nhân sự mới') || t.includes('tuyển dụng & onboarding')) {
      return 'wf2-onboarding';
    }
    if (t.includes('flash sale') || t.includes('khuyến mãi đột xuất') || t.includes('chiến dịch gấp')) {
      return 'wf6-flash-sale';
    }
    if (t.includes('hạ tầng') || t.includes('bảo mật') || t.includes('ddos') || t.includes('nghẽn cổ chai')) {
      return 'wf5-infra-crisis';
    }
    if (t.includes('biến động nhân sự') || t.includes('tái phân bổ') || t.includes('điều chuyển')) {
      return 'wf7-hr-reallocation';
    }
    if (t.includes('sự cố') || t.includes('incident')) return 'wf4-incident-response';
    if (t.includes('chiến dịch tăng trưởng') || t.includes('giữ chân khách')) return 'wf3-growth-campaign';
    return null;
  }

  async _waitForArrival(agentIds, timeoutMs = 9000) {
    const start = performance.now();
    while (performance.now() - start < timeoutMs) {
      if (!agentIds.some((id) => this.agentRenderer.isAgentMoving(id))) return;
      await this._delay(150);
    }
  }

  _focusZone(zoneId) {
    const zone = OFFICE_ZONES.find((z) => z.id === zoneId);
    if (!zone) return;
    const focus = getZoneCameraFocus(zone);
    this.officeScene.setActiveFloor(focus.floor, false);
    this.officeScene.focusCamera(focus.position, focus.target);
    this.zoneBuilder.highlightZone(zone.id);
  }

  /**
   * Chạy tuần tự 1 Workflow liên phòng ban: Step 1 -> Step N, điều khiển Agent di chuyển
   * tới đúng khu vực 3D, cập nhật trạng thái và ghi nhật ký kèm chuỗi suy luận.
   */
  /**
   * Luồng xử lý đơn hàng 6 bước chuẩn (PHẦN 9):
   * 1. Sales tiếp nhận đơn -> 2. CRM kiểm tra khách hàng -> 3. Finance xác nhận thanh toán
   * -> 4. Kho xác nhận hàng -> 5. Tech kiểm tra kỹ thuật -> 6. Sales hoàn thành bàn giao & Director cập nhật KPI.
   */
  async runOrderFulfillmentWorkflow(payload = {}) {
    if (this.isRunning) return;
    this.isRunning = true;
    const participants = ['nova-sales', 'nova-crm', 'nova-finance', 'nova-technical', 'nova-director'];

    try {
      this.agentRenderer.resetAllAgents();
      this.onStateChange();
      await this._waitForArrival(participants, 6000);

      // Step 1/6: Sales tiếp nhận đơn hàng (KV 3)
      const order = enterpriseStore.createOrder({
        customerName: payload.customerName || 'Công ty TNHH NovaTech Partner',
        productId: payload.productId || 'SP-01',
        qty: payload.qty || 1,
      });

      this._emit(
        'KV 3 · Kinh doanh (Vũ Thành Đạt + NOVA Sales)',
        'KV 4 · CRM',
        `**[Bước 1/6 · Tiếp nhận đơn \`${order.id}\`]**\n• **Phụ trách:** Vũ Thành Đạt (\`NV-05\`) · **AI Hỗ trợ:** NOVA Sales\n• **Nội dung:** Khách hàng **${order.customerName}** đặt **${order.productName} (x${order.qty})** — Tổng **${order.totalMillion} tr VNĐ** (\`${order.paymentStatus}\`).`,
        'Step 1/6 · Sales',
        [
          `1. Nhận yêu cầu đặt mua từ ${order.customerName}.`,
          `2. Khởi tạo mã đơn ${order.id} (${order.totalMillion} tr VNĐ) trong hệ thống.`,
          '3. Chuyển hồ sơ khách sang CRM kiểm tra lịch sử & công nợ sang Finance.',
        ]
      );
      this.agentRenderer.selectAgent('nova-sales');
      this._setStatus('nova-sales', AGENT_STATUS.PROCESSING, `Bước 1/6: Tiếp nhận ${order.id}`);
      this._focusZone('kv3-sales');
      this.agentRenderer.showDataBeam('nova-sales', 'nova-crm', 0x06b6d4);
      await this._delay(1050);

      // Step 2/6: CRM kiểm tra thông tin & lịch sử khách hàng (KV 4)
      this.agentRenderer.selectAgent('nova-crm');
      this._setStatus('nova-crm', AGENT_STATUS.PROCESSING, `Bước 2/6: Kiểm tra hồ sơ ${order.customerName}`);
      this._focusZone('kv4-crm');
      this.agentRenderer.walkPath(
        'nova-crm',
        [toTowerPos('kv4-crm', [-14.8, 0, -5.5])],
        toTowerPos('kv4-crm', [-15.2, 0, -9.25])
      );
      await this._waitForArrival(['nova-crm'], 5000);
      this.agentRenderer.showDataBeam('nova-crm', 'nova-finance', 0x3b82f6);
      await this._delay(750);

      this._emit(
        'KV 4 · CRM (Đặng Thảo Vy + NOVA CRM)',
        'KV 6 · Tài chính',
        `**[Bước 2/6 · Xác minh Khách hàng \`${order.id}\`]**\n• **Phụ trách:** Đặng Thảo Vy (\`NV-08\`) · **AI Hỗ trợ:** NOVA CRM\n• **Nội dung:** Đã đối chiếu hồ sơ **${order.customerName}** — Trạng thái: \`Hợp lệ · Không có khiếu nại tồn\`.`,
        'Step 2/6 · CRM',
        [
          `1. Truy xuất lịch sử CSAT & ticket của ${order.customerName}.`,
          '2. Xác nhận thông tin liên hệ, địa chỉ bàn giao và điều khoản hợp đồng chuẩn.',
          '3. Chuyển tín hiệu sang Finance để xác nhận thanh toán.',
        ]
      );
      this._setStatus('nova-crm', AGENT_STATUS.COMPLETED, `Xác minh xong ${order.id}`);

      // Step 3/6: Finance xác nhận thanh toán (KV 6)
      this.agentRenderer.selectAgent('nova-finance');
      this._setStatus('nova-finance', AGENT_STATUS.PROCESSING, `Bước 3/6: Thu tiền ${order.id}`);
      this._focusZone('kv6-finance');
      this.agentRenderer.walkPath(
        'nova-finance',
        [toTowerPos('kv6-finance', [14.6, 0, -11.7])],
        toTowerPos('kv6-finance', [13.5, 0, -15.25])
      );
      await this._waitForArrival(['nova-finance'], 5000);
      enterpriseStore.confirmPayment(order.id);
      const ovAfterPay = enterpriseStore.getDirectorOverview();
      this.agentRenderer.showDataBeam('nova-finance', 'nova-sales', 0x10b981);
      await this._delay(750);

      this._emit(
        'KV 6 · Tài chính (Lý Thanh Nhàn + NOVA Finance)',
        'Kho & Vận hành (KV 3)',
        `**[Bước 3/6 · Xác nhận Thanh toán \`${order.id}\`]**\n• **Phụ trách:** Lý Thanh Nhàn (\`NV-15\`) · **AI Hỗ trợ:** NOVA Finance\n• **Nội dung:** Đã thu **+${order.totalMillion} tr VNĐ** → \`${order.paymentStatus}\`. Tiền đã thu hiện tại: **${ovAfterPay.cashCollectedMillion.toLocaleString('vi-VN')} tr** · Công nợ: **${ovAfterPay.receivableDebtMillion} tr**.`,
        'Step 3/6 · Finance',
        [
          `1. Đối chiếu chứng từ chuyển khoản cho ${order.id}.`,
          `2. Cập nhật paymentStatus = "Đã thanh toán", giảm công nợ ${order.totalMillion} tr.`,
          '3. Cấp lệnh xuất kho cho bộ phận Kho (KV 3).',
        ]
      );
      this._setStatus('nova-finance', AGENT_STATUS.COMPLETED, `Đã thu tiền ${order.id}`);

      // Step 4/6: Bộ phận phụ trách kho xác nhận hàng tại Kệ Kho KV 3
      this.agentRenderer.selectAgent('nova-sales');
      this._setStatus('nova-sales', AGENT_STATUS.PROCESSING, `Bước 4/6: Kho xuất hàng ${order.id}`);
      this._focusZone('kv3-sales');
      this.agentRenderer.walkPath(
        'nova-sales',
        [toTowerPos('kv3-sales', [-19.1, 0, -1.3])],
        toTowerPos('kv3-sales', [-20.0, 0, -2.1])
      );
      await this._waitForArrival(['nova-sales'], 6000);
      const whRes = enterpriseStore.confirmWarehouse(order.id);
      this.agentRenderer.showDataBeam('nova-sales', 'nova-technical', 0x06b6d4);
      await this._delay(750);

      this._emit(
        'KV 3 · Kho & Vận hành (Đỗ Ngọc Ánh + NOVA Sales)',
        'KV 8 · Kỹ thuật',
        `**[Bước 4/6 · Xác nhận Tồn kho & Xuất hàng \`${order.id}\`]**\n• **Phụ trách:** Đỗ Ngọc Ánh (\`NV-07\`) · **AI Hỗ trợ:** NOVA Sales\n• **Nội dung:** Xuất **${order.qty}** bộ **${order.productName}** tại Kệ Kho KV 3 (Tồn còn: **${whRes?.remainingStock}**) → \`${order.warehouseStatus}\`.`,
        'Step 4/6 · Kho hàng',
        [
          `1. Kiểm đếm tồn kho sản phẩm ${order.productId}.`,
          `2. Trừ ${order.qty} đơn vị tồn kho và cập nhật warehouseStatus = "Đã xuất kho".`,
          '3. Bàn giao sang Phòng Kỹ thuật (KV 8) kiểm định trước khi giao khách.',
        ]
      );

      // Step 5/6: Tech kiểm tra kỹ thuật tại Server Rack KV 8
      this.agentRenderer.selectAgent('nova-technical');
      this._setStatus('nova-technical', AGENT_STATUS.PROCESSING, `Bước 5/6: Kiểm tra kỹ thuật ${order.id}`);
      this._focusZone('kv8-technical');
      this.agentRenderer.walkPath(
        'nova-technical',
        [toTowerPos('kv8-technical', [18.1, 0, -0.35])],
        toTowerPos('kv8-technical', [19.9, 0, -0.35])
      );
      await this._waitForArrival(['nova-technical'], 6000);
      enterpriseStore.confirmTechInspection(order.id);
      this.agentRenderer.showDataBeam('nova-technical', 'nova-sales', 0x0ea5e9);
      await this._delay(750);

      this._emit(
        'KV 8 · Kỹ thuật (Lê Hoàng Nam + NOVA Technical)',
        'KV 3 · Kinh doanh',
        `**[Bước 5/6 · Kiểm định Kỹ thuật \`${order.id}\`]**\n• **Phụ trách:** Lê Hoàng Nam (\`NV-19\`) · **AI Hỗ trợ:** NOVA Technical\n• **Nội dung:** Kiểm tra cấu hình & kích hoạt license trên cụm Server KV 8 → \`${order.techCheckStatus}\`.`,
        'Step 5/6 · Tech QA',
        [
          `1. Test cấu hình & kết nối API cho đơn ${order.id} tại Server Rack KV 8.`,
          '2. Ghi nhật ký kiểm định vào bảng techLogs của hệ thống.',
          '3. Xác nhận đạt chuẩn để Sales bàn giao cho khách hàng.',
        ]
      );
      this._setStatus('nova-technical', AGENT_STATUS.COMPLETED, `Đạt chuẩn ${order.id}`);

      // Step 6/6: Sales hoàn thành bàn giao & Director cập nhật KPI
      this.agentRenderer.selectAgent('nova-sales');
      this._setStatus('nova-sales', AGENT_STATUS.PROCESSING, `Bước 6/6: Bàn giao ${order.id}`);
      this._focusZone('kv3-sales');
      this.agentRenderer.walkPath('nova-sales', [toTowerPos('kv3-sales', [-15.2, 0, 0.45])]);
      await this._waitForArrival(['nova-sales'], 6000);
      enterpriseStore.completeOrderDelivery(order.id);
      const ovFinal = enterpriseStore.getDirectorOverview();
      this.agentRenderer.showDataBeam('nova-sales', 'nova-director', 0x1e3a8a);
      this._setStatus('nova-sales', AGENT_STATUS.COMPLETED, `Đã bàn giao ${order.id}`);

      this.agentRenderer.selectAgent('nova-director');
      this._setStatus('nova-director', AGENT_STATUS.COMPLETED, `Cập nhật KPI đơn ${order.id}`);
      await this._delay(600);
      this.agentRenderer.clearDataBeams();

      this._emit(
        'KV 3 → KV 2 (Vũ Thành Đạt + NOVA Director)',
        'Người dùng',
        `**[Bước 6/6 · Hoàn thành Bàn giao \`${order.id}\`]** \`[Dữ liệu phiên làm việc]\`\n• **Trạng thái cuối:** \`${order.deliveryStatus}\` cho **${order.customerName}**.\n• **Chỉ số toàn doanh nghiệp:** **${ovFinal.totalOrders} đơn** (${ovFinal.deliveredOrders} đã bàn giao) · Đã thu **${ovFinal.cashCollectedMillion.toLocaleString('vi-VN')} tr VNĐ**.`,
        'Step 6/6 · Hoàn tất'
      );
      this.onWorkflowComplete?.({
        reportTitle: `Hoàn thành Xử lý Đơn hàng ${order.id}`,
        agentName: 'NOVA Director & Sales',
        workflowName: 'Workflow 0: Xử lý Đơn hàng 6 bước',
      });
    } finally {
      this.isRunning = false;
    }

    setTimeout(() => {
      if (this.isRunning) return;
      this.agentRenderer.resetAllAgents();
      this.agentRenderer.selectAgent(null);
      this.onStateChange();
    }, 2600);
  }

  async runWorkflow(workflowId) {
    if (workflowId === 'wf0-order-fulfillment') {
      return this.runOrderFulfillmentWorkflow();
    }
    if (this.isRunning) return;
    const wf = ENTERPRISE_WORKFLOWS.find((w) => w.id === workflowId);
    if (!wf) return;
    this.isRunning = true;

    // Lịch sử waypoint từng Agent để đi ngược về bàn an toàn theo đúng lộ trình đã đi
    const walkHistory = new Map();
    const gathered = new Set();

    try {
      this.agentRenderer.resetAllAgents();
      this.onStateChange();
      await this._waitForArrival(this.agentRenderer.getAllAgentStates().map((a) => a.id), 7000);

      const total = wf.steps.length;
      if (wf.isUrgent) {
        if (wf.alertZoneId) this.zoneBuilder.setZoneAlert(wf.alertZoneId, true);
        if (wf.serverAlert) this.furnitureBuilder?.setServerAlert(true);
        if (wf.healthDeltaStart) enterpriseStore.applyHealthDelta(wf.healthDeltaStart);
      }

      this._emit(
        wf.isUrgent ? '🚨 [KHẨN CẤP] NOVA ChatOps' : '📋 NOVA Workflow',
        wf.participants.map((id) => this.agentRenderer.getAgentState(id)?.shortName || id).join(' → '),
        `**${wf.title}**\n${wf.subtitle}\nTổng số bước: **${total}** · Toàn bộ số liệu: \`[Demo Data / Mô phỏng]\``,
        wf.isUrgent ? 'KHẨN CẤP' : 'Khởi động Workflow'
      );

      wf.participants.forEach((id) => this._setStatus(id, AGENT_STATUS.COORDINATING, `Chờ lượt trong ${wf.shortLabel}`));
      await this._delay(600);

      for (const step of wf.steps) {
        const agent = this.agentRenderer.getAgentState(step.agentId);
        if (!agent) continue;

        this.agentRenderer.selectAgent(step.agentId);
        if (wf.isUrgent) this.agentRenderer.setAgentAlert(step.agentId, true);
        this._setStatus(step.agentId, AGENT_STATUS.PROCESSING, step.taskLabel);
        this._focusZone(step.zoneId);

        if (step.moveToMeeting && wf.gatherAtMeetingRoom) {
          wf.participants.forEach((id) => {
            this.agentRenderer.moveAgentToMeeting(id, true);
            gathered.add(id);
          });
          await this._waitForArrival(wf.participants, 9000);
        } else if (Array.isArray(step.walkPath) && step.walkPath.length > 0) {
          const destLocal = step.walkPath[step.walkPath.length - 1];
          const destWorld = toTowerPos(step.zoneId, destLocal);
          const lookWorld = step.lookAt ? toTowerPos(step.zoneId, step.lookAt) : null;
          this.agentRenderer.walkPath(step.agentId, [destWorld], lookWorld);
          walkHistory.set(step.agentId, true);
          await this._waitForArrival([step.agentId], 12000);
        }

        if (step.beamTo) this.agentRenderer.showDataBeam(step.agentId, step.beamTo, 0x14b8a6);
        await this._delay(900);

        this._emit(
          agent.name,
          step.receiver,
          step.outputText,
          `${wf.shortLabel} · Step ${step.stepIndex}/${total}`,
          step.thoughtSteps
        );

        this._setStatus(step.agentId, AGENT_STATUS.COMPLETED, `Step ${step.stepIndex}/${total}: Đã hoàn thành`);
        if (wf.isUrgent) this.agentRenderer.setAgentAlert(step.agentId, false);
        await this._delay(500);
      }

      this.agentRenderer.clearDataBeams();
      this.agentRenderer.clearAllAlerts();
      this.zoneBuilder.setZoneAlert(null, false);
      this.furnitureBuilder?.setServerAlert(false);
      if (wf.healthDeltaEnd) {
        enterpriseStore.applyHealthDelta(wf.healthDeltaEnd);
      } else {
        enterpriseStore.applyHealthDelta({ aiEfficiencyDelta: 1 });
      }
      wf.participants.forEach((id) => this._setStatus(id, AGENT_STATUS.COMPLETED, `Hoàn tất ${wf.shortLabel}`));
      this._emit(
        wf.isUrgent ? '✅ [KHẨN CẤP] Hoàn tất xử lý' : '✅ NOVA Workflow',
        'Người dùng',
        `Hoàn tất **${wf.title}** (${total}/${total} bước). Các Agent sẽ trở về vị trí chuyên môn.`,
        wf.isUrgent ? 'KHẨN CẤP · Kết thúc' : 'Kết thúc'
      );
      this.onWorkflowComplete?.({
        reportTitle: wf.isUrgent ? `[KHẨN CẤP] ${wf.title}` : wf.title,
        agentName: wf.isUrgent ? 'NOVA ChatOps & Director' : 'NOVA Director',
        workflowName: wf.isUrgent ? `[KHẨN CẤP] ${wf.shortLabel}` : wf.shortLabel,
        isUrgent: Boolean(wf.isUrgent),
      });
    } finally {
      this.agentRenderer.clearAllAlerts();
      this.zoneBuilder.setZoneAlert(null, false);
      this.furnitureBuilder?.setServerAlert(false);
      this.isRunning = false;
    }

    // Đưa Agent về bàn sau 2.5 giây theo đúng lộ trình đã đi (đảo ngược)
    setTimeout(() => {
      if (this.isRunning) return;
      for (const id of wf.participants) {
        const agent = this.agentRenderer.getAgentState(id);
        if (!agent) continue;
        if (gathered.has(id)) {
          this.agentRenderer.moveAgentToMeeting(id, false);
        } else if (walkHistory.has(id)) {
          this.agentRenderer.returnAgentHome(id);
        }
        this._setStatus(id, AGENT_STATUS.READY, 'Trực tại bàn làm việc');
      }
      this.agentRenderer.selectAgent(null);
    }, 2500);
  }

  async _runAgentReasoning(agentObj, message, peerResults = [], useRealAi = false) {
    if (useRealAi) {
      try {
        const llmRes = await aiBrainService.thinkAsAgent(
          {
            id: agentObj.id,
            name: agentObj.name,
            role: agentObj.role || 'Chuyên viên AI',
            departmentName: agentObj.departmentName || agentObj.name,
          },
          message,
          peerResults
        );
        return { ...llmRes, isRealAi: true };
      } catch (err) {
        this._emit(
          '⚠️ AI Brain (Fallback)',
          agentObj.name,
          `Không thể gọi Gemini API (${err.message}). Tự động chuyển về bộ suy luận cục bộ để không gián đoạn phiên làm việc.`,
          'Fallback cục bộ'
        );
      }
    }
    const local = this._runDynamicReasoning(agentObj.id, message, peerResults);
    return { ...local, isRealAi: false };
  }

  async sendDirectTask(targetAgentId, message) {
    if (this.isRunning) return;
    const useRealAi = aiBrainService.isRealAiActive();

    // Chỉ tự khớp workflow cứng khi KHÔNG bật AI thật, hoặc khi câu lệnh ngắn khớp trực tiếp thao tác mẫu
    if (!useRealAi) {
      const matchedWf = this._matchWorkflowFromText(message);
      if (matchedWf) {
        this._emit('Người dùng', 'NOVA Workflow', message, 'Lệnh đầu vào');
        return this.runWorkflow(matchedWf);
      }
    }
    this.isRunning = true;

    try {
      let intent = null;
      let intentPoweredByLlm = false;
      if (useRealAi) {
        this._emit(
          '🧠 NOVA AI Router',
          'Gemini API',
          `Đang phân tích ngữ cảnh & lập kế hoạch điều phối bằng **${aiBrainService.getConfig().model}**...`,
          'Gemini AI'
        );
        try {
          intent = await aiBrainService.routeIntent(message, targetAgentId);
          intentPoweredByLlm = true;
        } catch (err) {
          this._emit(
            '⚠️ AI Router (Fallback)',
            'Hệ thống cục bộ',
            `Lỗi phân tích ý định từ Gemini (${err.message}). Chuyển sang bộ định tuyến cục bộ.`,
            'Fallback'
          );
        }
      }
      if (!intent) {
        intent = parseCommandIntent(message, targetAgentId);
      }

      aiBrainService.recordUserTurn(message);

      const primaryAgent = this.agentRenderer.getAgentState(intent.primaryAgentId);
      if (!primaryAgent) return;

      this.agentRenderer.resetAllAgents();
      this.onStateChange();

      this._emit('Người dùng', primaryAgent.name, message, intentPoweredByLlm ? 'Lệnh · Gemini AI' : 'Lệnh đầu vào');
      this.agentRenderer.selectAgent(primaryAgent.id);
      this._setStatus(primaryAgent.id, AGENT_STATUS.PROCESSING, `Phân tích lệnh: ${intent.intentSummary}`);

      await this._delay(450);

      if (intent.isCrossDepartment && intent.involvedAgents.length > 0) {
        const totalSteps = intent.involvedAgents.length + 1;
        const subNames = intent.involvedAgents
          .map((id) => this.agentRenderer.getAgentState(id)?.name || id)
          .join(' → ');

        this._emit(
          primaryAgent.name,
          'Các phòng ban liên quan',
          `**Kế hoạch phối hợp (${totalSteps} bước${intentPoweredByLlm ? ' · Gemini AI' : ''}):** ${subNames} → ${primaryAgent.name} tổng hợp.\nĐang triệu tập họp điều phối tại **Phòng Họp (KV 9)**.`,
          intentPoweredByLlm ? '🧠 Gemini · Phân rã' : 'Phân rã tác vụ'
        );

        const meetingZone = OFFICE_ZONES.find((z) => z.id === 'kv9-meeting');
        if (meetingZone) {
          const focus = getZoneCameraFocus(meetingZone);
          this.officeScene.setActiveFloor(focus.floor, false);
          this.officeScene.focusCamera(focus.position, focus.target);
          this.zoneBuilder.highlightZone(meetingZone.id);
        }

        const participants = Array.from(new Set([primaryAgent.id, ...intent.involvedAgents]));
        participants.forEach((id) => {
          this._setStatus(id, AGENT_STATUS.COORDINATING, 'Di chuyển họp điều phối tại KV 9');
          this.agentRenderer.moveAgentToMeeting(id, true);
        });
        await this._delay(2100);

        const peerResults = [];
        for (let i = 0; i < intent.involvedAgents.length; i++) {
          const subId = intent.involvedAgents[i];
          const subAgent = this.agentRenderer.getAgentState(subId);
          if (!subAgent) continue;

          const stepLabel = `Bước ${i + 1}/${totalSteps}`;
          this.agentRenderer.selectAgent(subId);
          this.agentRenderer.showDataBeam(subId, primaryAgent.id, 0x14b8a6);
          this._setStatus(
            subId,
            AGENT_STATUS.PROCESSING,
            `${stepLabel}: ${useRealAi ? 'Suy luận bằng Gemini AI...' : 'Suy luận & tổng hợp số liệu'}`
          );

          const reasoning = await this._runAgentReasoning(subAgent, message, [], useRealAi);
          if (!reasoning.isRealAi) await this._delay(650);

          this._emit(
            subAgent.name,
            primaryAgent.name,
            reasoning.summaryText,
            `${reasoning.isRealAi ? '🧠 Gemini · ' : ''}${stepLabel} · ${subAgent.shortName || subAgent.name.replace('NOVA ', '')}`,
            reasoning.thoughtSteps
          );
          const shortLine = this._shortSummaryLine(reasoning);
          peerResults.push({
            agentId: subId,
            agentName: subAgent.name,
            shortLine,
          });
          aiBrainService.recordAgentTurn(subAgent.name, shortLine);

          this._setStatus(subId, AGENT_STATUS.COMPLETED, `${stepLabel}: Đã báo cáo xong`);
        }

        // Bước cuối: Director tổng hợp toàn bộ rồi giải tán gọn về từng phòng ban
        this.agentRenderer.clearDataBeams();
        const finalStepLabel = `Bước ${totalSteps}/${totalSteps}`;
        this.agentRenderer.selectAgent(primaryAgent.id);
        this._setStatus(
          primaryAgent.id,
          AGENT_STATUS.PROCESSING,
          `${finalStepLabel}: ${useRealAi ? 'Gemini AI tổng hợp điều hành...' : 'Tổng hợp báo cáo điều hành'}`
        );

        const finalReasoning = await this._runAgentReasoning(primaryAgent, message, peerResults, useRealAi);
        if (!finalReasoning.isRealAi) await this._delay(700);

        this._emit(
          primaryAgent.name,
          'Người dùng',
          finalReasoning.summaryText,
          `${finalReasoning.isRealAi ? '🧠 Gemini · ' : ''}${finalStepLabel} · Tổng hợp`,
          finalReasoning.thoughtSteps
        );
        aiBrainService.recordAgentTurn(primaryAgent.name, finalReasoning.summaryText);
        this._setStatus(primaryAgent.id, AGENT_STATUS.COMPLETED, 'Hoàn tất tổng hợp điều hành');
        enterpriseStore.applyHealthDelta({ aiEfficiencyDelta: 1 });

        // Giải tán các Agent trở lại phòng chuyên môn sau 2.8 giây để không tụ đám đông ở bàn họp
        setTimeout(() => {
          if (!this.isRunning) {
            participants.forEach((id) => this.agentRenderer.moveAgentToMeeting(id, false));
            this.agentRenderer.selectAgent(null);
          }
        }, 2800);
      } else {
        const zone = OFFICE_ZONES.find((z) => z.id === primaryAgent.departmentZoneId);
        const worldPos = this.agentRenderer.getAgentWorldPosition(primaryAgent.id) || primaryAgent.homePos3D;
        if (zone) {
          this.officeScene.setActiveFloor(zone.floor || 1, false);
          this.officeScene.focusCamera(
            [worldPos[0] + 6, worldPos[1] + 9.2, worldPos[2] + 8],
            [worldPos[0], worldPos[1] + 1.0, worldPos[2]]
          );
          this.zoneBuilder.highlightZone(zone.id);
        }

        this._setStatus(
          primaryAgent.id,
          AGENT_STATUS.PROCESSING,
          useRealAi ? `🧠 Gemini AI đang xử lý: ${message}` : `Đang xử lý: ${message}`
        );
        const reasoning = await this._runAgentReasoning(primaryAgent, message, [], useRealAi);
        if (reasoning.usedSkill) {
          this.agentRenderer.setAgentSkill(primaryAgent.id, reasoning.usedSkill);
        }
        if (!reasoning.isRealAi) await this._delay(750);

        this._emit(
          primaryAgent.name,
          'Người dùng',
          reasoning.summaryText,
          reasoning.isRealAi
            ? `🧠 Gemini · ${primaryAgent.name.replace('NOVA ', '')}`
            : reasoning.usedSkill
              ? `Skill · ${reasoning.usedSkill}`
              : `Chuyên môn ${primaryAgent.name.replace('NOVA ', '')}`,
          reasoning.thoughtSteps
        );
        aiBrainService.recordAgentTurn(primaryAgent.name, reasoning.summaryText);
        this._setStatus(primaryAgent.id, AGENT_STATUS.COMPLETED, `Đã hoàn tất: ${message}`);
        enterpriseStore.applyHealthDelta({ aiEfficiencyDelta: 1 });
        if (reasoning.usedSkill) {
          setTimeout(() => {
            if (!this.isRunning) this.agentRenderer.setAgentSkill(primaryAgent.id, null);
          }, 2200);
        }
      }
    } finally {
      this.isRunning = false;
    }
  }

  resetWorkflow() {
    this.agentRenderer.resetAllAgents();
    this.agentRenderer.selectAgent(null);
    this.officeScene.setCameraPreset('isometric');
    this.zoneBuilder.highlightZone(null);
    this.onStateChange();
    this._emit('Hệ thống NOVA', 'Tất cả Agent', 'Đã đưa 7 AI Agent về bàn làm việc với trạng thái Sẵn sàng.', 'Đặt lại');
  }
}
