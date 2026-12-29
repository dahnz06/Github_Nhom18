/**
 * Kho trạng thái & dữ liệu nghiệp vụ thực thi (Live Session Store) của NOVA ENTERPRISE.
 * Lưu bền vững trong localStorage để mọi thao tác của 7 AI Agent (tạo đơn, thanh toán,
 * xuất kho, kiểm định Tech, ticket CRM, chiến dịch Marketing, nhân sự HR) cập nhật số liệu thật
 * trong phiên trình diễn. Mọi dữ liệu khởi tạo gắn nhãn Demo Data.
 */
const STORAGE_KEY = 'nova_enterprise_store_v2';

export const ENTERPRISE_ROLES = {
  director: {
    id: 'director',
    label: '👑 Giám đốc: Bùi Đức Anh (Toàn quyền)',
    shortLabel: '👑 Giám đốc',
    permissions: ['create_order', 'edit_finance', 'manage_crm', 'manage_marketing', 'manage_hr', 'export_data', 'reset_data'],
  },
  sales: {
    id: 'sales',
    label: '💼 Trưởng phòng Kinh doanh',
    shortLabel: '💼 Kinh doanh',
    permissions: ['create_order', 'manage_crm', 'export_data'],
  },
  finance: {
    id: 'finance',
    label: '📊 Kế toán trưởng',
    shortLabel: '📊 Kế toán',
    permissions: ['edit_finance', 'export_data'],
  },
  viewer: {
    id: 'viewer',
    label: '👁️ Khách xem (Chỉ xem)',
    shortLabel: '👁️ Khách xem',
    permissions: [],
  },
};

function createInitialState() {
  return {
    sourceLabel: 'Dữ liệu mô phỏng nghiệp vụ (Demo Data) — Phiên làm việc tương tác',
    customers: [
      { id: 'KH-01', name: 'Công ty CP Minh Phát', tier: 'VIP', contact: 'Anh Hoàng · 0903 112 456' },
      { id: 'KH-02', name: 'Tập đoàn An Bình', tier: 'Enterprise', contact: 'Chị Lan · 0918 224 789' },
      { id: 'KH-03', name: 'Công ty TNHH NovaTech Partner', tier: 'Standard', contact: 'Anh Tuấn · 0982 556 321' },
    ],
    products: [
      { id: 'SP-01', name: 'Gói Chiến dịch Truyền thông Tổng thể (IMC)', priceMillion: 120, stock: 18 },
      { id: 'SP-02', name: 'Gói Sản xuất TVC 4K & Bộ Key Visual Thương hiệu', priceMillion: 85, stock: 12 },
      { id: 'SP-03', name: 'Gói Booking KOLs & Phủ sóng Social/PR', priceMillion: 45, stock: 25 },
    ],
    orders: [
      {
        id: 'ORD-2026-101',
        customerName: 'Công ty CP Minh Phát',
        productId: 'SP-01',
        productName: 'Gói Chiến dịch Truyền thông Tổng thể (IMC)',
        qty: 1,
        totalMillion: 120,
        paymentStatus: 'Đã thanh toán',
        warehouseStatus: 'Đã xuất kho',
        techCheckStatus: 'Đạt chuẩn kỹ thuật',
        deliveryStatus: 'Đã bàn giao',
        createdAt: '08:15',
      },
      {
        id: 'ORD-2026-102',
        customerName: 'Tập đoàn An Bình',
        productId: 'SP-02',
        productName: 'Gói Sản xuất TVC 4K & Bộ Key Visual Thương hiệu',
        qty: 1,
        totalMillion: 85,
        paymentStatus: 'Chờ thanh toán',
        warehouseStatus: 'Chờ xác nhận kho',
        techCheckStatus: 'Chờ kiểm tra',
        deliveryStatus: 'Đang xử lý',
        createdAt: '09:05',
      },
    ],
    finance: {
      cashCollectedMillion: 3420,
      receivableDebtMillion: 85,
      operatingCostMillion: 2180,
      transactions: [
        { id: 'FIN-01', type: 'Thu', ref: 'ORD-2026-101', amountMillion: 120, note: 'Thu tiền gói NOVA ERP' },
        { id: 'FIN-02', type: 'Công nợ', ref: 'ORD-2026-102', amountMillion: 85, note: 'Chờ thanh toán Edge Server AI' },
        { id: 'FIN-03', type: 'Chi', ref: 'OPEX-T12', amountMillion: 2180, note: 'Chi phí vận hành & quỹ lương tháng' },
      ],
    },
    crmTickets: [
      { id: 'TK-201', customer: 'Công ty CP Minh Phát', issue: 'Hướng dẫn phân quyền module Tài chính', status: 'Đã xử lý', priority: 'Trung bình' },
      { id: 'TK-202', customer: 'Tập đoàn An Bình', issue: 'Kiểm tra đồng bộ API đơn hàng', status: 'Đang xử lý', priority: 'Cao (P1)' },
    ],
    campaigns: [
      { id: 'MKT-01', name: 'NOVA B2B Loyalty & Growth', channel: 'LinkedIn & Search', budgetMillion: 65, leads: 150, status: 'Đang chạy' },
      { id: 'MKT-02', name: 'Ra mắt Trợ lý AI Đa phòng ban', channel: 'Content & Webinar', budgetMillion: 115, leads: 270, status: 'Hoàn thành' },
    ],
    employees: [
      { id: 'NV-001', name: 'Nguyễn Minh Quân', dept: 'Kinh doanh', salaryMillion: 22, attendance: 'Có mặt' },
      { id: 'NV-002', name: 'Trần Thu Hà', dept: 'Tài chính', salaryMillion: 20, attendance: 'Có mặt' },
      { id: 'NV-003', name: 'Lê Hoàng Nam', dept: 'Kỹ thuật', salaryMillion: 25, attendance: 'Có mặt' },
      { id: 'NV-004', name: 'Phạm Bảo Ngọc', dept: 'Nhân sự', salaryMillion: 18, attendance: 'Có mặt' },
      { id: 'NV-005', name: 'Võ Gia Huy', dept: 'Marketing', salaryMillion: 19, attendance: 'Có mặt' },
      { id: 'NV-006', name: 'Đặng Thảo Vy', dept: 'Khách hàng (CRM)', salaryMillion: 17, attendance: 'Có mặt' },
    ],
    techLogs: [
      { id: 'SYS-01', module: 'API Gateway & Order Sync', status: 'Ổn định (42ms)', checkedAt: '08:30' },
      { id: 'SYS-02', module: 'Server Rack #1 & #2 (KV 8)', status: 'Uptime 99,92%', checkedAt: '09:00' },
    ],
    currentRole: 'director',
    auditLogs: [
      {
        id: 'AUD-01',
        time: '08:00',
        role: '👑 Giám đốc',
        action: 'Khởi tạo phiên',
        detail: 'Kích hoạt hệ thống quản trị NOVA ENTERPRISE 3D (RBAC + Demo Data)',
        status: 'Hợp lệ',
      },
    ],
  };
}

class EnterpriseStore {
  constructor() {
    this.state = this._load();
    this._listeners = new Set();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.orders)) return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return createInitialState();
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage write error
    }
    this._listeners.forEach((fn) => fn(this.state));
  }

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  resetDemoData() {
    const role = this.state.currentRole || 'director';
    this.state = createInitialState();
    this.state.currentRole = role;
    this.logAudit('Khôi phục dữ liệu', 'Đặt lại toàn bộ dữ liệu mẫu Demo Data', 'Hợp lệ');
  }

  getCurrentRole() {
    const rid = this.state.currentRole || 'director';
    return ENTERPRISE_ROLES[rid] || ENTERPRISE_ROLES.director;
  }

  setCurrentRole(roleId) {
    if (!ENTERPRISE_ROLES[roleId]) return;
    this.state.currentRole = roleId;
    this.logAudit('Đổi vai trò RBAC', `Chuyển sang vai trò ${ENTERPRISE_ROLES[roleId].label}`, 'Hợp lệ');
  }

  canPerform(permissionKey) {
    const role = this.getCurrentRole();
    return role.permissions.includes(permissionKey);
  }

  logAudit(action, detail, status = 'Hợp lệ') {
    if (!Array.isArray(this.state.auditLogs)) this.state.auditLogs = [];
    const role = this.getCurrentRole();
    this.state.auditLogs.unshift({
      id: `AUD-${String(this.state.auditLogs.length + 1).padStart(2, '0')}`,
      time: this._nowTime(),
      role: role.shortLabel,
      action,
      detail,
      status,
    });
    if (this.state.auditLogs.length > 40) this.state.auditLogs.length = 40;
    this._save();
  }

  exportExcelCsv() {
    const s = this.state;
    const ov = this.getDirectorOverview();
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['BÁO CÁO QUẢN TRỊ DOANH NGHIỆP — NOVA ENTERPRISE 3D (DEMO DATA)'],
      ['Thời gian xuất', new Date().toLocaleString('vi-VN'), 'Vai trò xuất', this.getCurrentRole().label],
      [],
      ['1. TỔNG QUAN TÀI CHÍNH & VẬN HÀNH'],
      ['Chỉ tiêu', 'Giá trị', 'Đơn vị'],
      ['Tiền đã thu', ov.cashCollectedMillion, 'Triệu VNĐ'],
      ['Công nợ phải thu', ov.receivableDebtMillion, 'Triệu VNĐ'],
      ['Chi phí vận hành', ov.operatingCostMillion, 'Triệu VNĐ'],
      ['Lợi nhuận gộp ước tính', ov.cashCollectedMillion - ov.operatingCostMillion, 'Triệu VNĐ'],
      ['Tổng đơn hàng', ov.totalOrders, 'Đơn'],
      ['Đơn đã bàn giao', ov.deliveredOrders, 'Đơn'],
      ['Ticket CSKH đang mở', ov.openTickets, 'Ticket'],
      [],
      ['2. DANH SÁCH ĐƠN HÀNG'],
      ['Mã Đơn', 'Khách hàng', 'Sản phẩm', 'Số lượng', 'Tổng tiền (tr)', 'Thanh toán', 'Kho', 'Kỹ thuật', 'Giao hàng', 'Giờ tạo'],
      ...s.orders.map((o) => [o.id, o.customerName, o.productName, o.qty, o.totalMillion, o.paymentStatus, o.warehouseStatus, o.techCheckStatus, o.deliveryStatus, o.createdAt]),
      [],
      ['3. NHẬT KÝ KIỂM TOÁN (AUDIT LOG)'],
      ['Mã', 'Thời gian', 'Vai trò', 'Hành động', 'Chi tiết', 'Trạng thái'],
      ...(s.auditLogs || []).slice(0, 20).map((a) => [a.id, a.time, a.role, a.action, a.detail, a.status]),
    ];
    return '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
  }

  updateFinanceMetrics({ cashCollectedMillion, operatingCostMillion, receivableDebtMillion }) {
    if (cashCollectedMillion !== undefined) {
      this.state.finance.cashCollectedMillion = Math.max(0, Number(cashCollectedMillion) || 0);
    }
    if (operatingCostMillion !== undefined) {
      this.state.finance.operatingCostMillion = Math.max(0, Number(operatingCostMillion) || 0);
    }
    if (receivableDebtMillion !== undefined) {
      this.state.finance.receivableDebtMillion = Math.max(0, Number(receivableDebtMillion) || 0);
    }
    this._save();
  }

  _nowTime() {
    return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  /** Bước 1: Sales tạo đơn hàng thật từ yêu cầu khách hàng */
  createOrder({ customerName, productId, qty = 1 }) {
    const product = this.state.products.find((p) => p.id === productId) || this.state.products[0];
    const safeQty = Math.max(1, Number(qty) || 1);
    const totalMillion = product.priceMillion * safeQty;
    const nextNum = 101 + this.state.orders.length;
    const order = {
      id: `ORD-2026-${nextNum}`,
      customerName: customerName || this.state.customers[0].name,
      productId: product.id,
      productName: product.name,
      qty: safeQty,
      totalMillion,
      paymentStatus: 'Chờ thanh toán',
      warehouseStatus: 'Chờ xác nhận kho',
      techCheckStatus: 'Chờ kiểm tra',
      deliveryStatus: 'Mới tạo',
      createdAt: this._nowTime(),
    };
    this.state.orders.unshift(order);
    this.state.finance.receivableDebtMillion += totalMillion;
    this.state.finance.transactions.unshift({
      id: `FIN-${10 + this.state.finance.transactions.length}`,
      type: 'Công nợ',
      ref: order.id,
      amountMillion: totalMillion,
      note: `Phát sinh công nợ đơn ${order.id} (${order.customerName})`,
    });
    this.logAudit('Tạo đơn hàng', `Đơn ${order.id} · ${order.customerName} (${totalMillion} tr)`, 'Hợp lệ');
    return order;
  }

  /** Bước 2: Finance xác nhận thanh toán cho đơn hàng */
  confirmPayment(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    if (order.paymentStatus !== 'Đã thanh toán') {
      order.paymentStatus = 'Đã thanh toán';
      this.state.finance.receivableDebtMillion = Math.max(
        0,
        this.state.finance.receivableDebtMillion - order.totalMillion
      );
      this.state.finance.cashCollectedMillion += order.totalMillion;
      this.state.finance.transactions.unshift({
        id: `FIN-${10 + this.state.finance.transactions.length}`,
        type: 'Thu',
        ref: order.id,
        amountMillion: order.totalMillion,
        note: `Finance xác nhận đã thu tiền ${order.id}`,
      });
      this.logAudit('Xác nhận thanh toán', `Đã thu +${order.totalMillion} tr cho đơn ${order.id}`, 'Hợp lệ');
    }
    return order;
  }

  /** Bước 3: Kho xác nhận tồn kho & xuất hàng */
  confirmWarehouse(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    const product = this.state.products.find((p) => p.id === order.productId);
    if (product && order.warehouseStatus !== 'Đã xuất kho') {
      product.stock = Math.max(0, product.stock - order.qty);
    }
    order.warehouseStatus = 'Đã xuất kho';
    order.deliveryStatus = 'Đang kiểm định';
    this._save();
    return { order, remainingStock: product ? product.stock : 0 };
  }

  /** Bước 4: Tech kiểm tra kỹ thuật & kích hoạt hệ thống cho đơn hàng */
  confirmTechInspection(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.techCheckStatus = 'Đạt chuẩn kỹ thuật';
    this.state.techLogs.unshift({
      id: `SYS-${10 + this.state.techLogs.length}`,
      module: `Kiểm định đơn ${order.id} (${order.productName})`,
      status: 'Đạt chuẩn · Sẵn sàng bàn giao',
      checkedAt: this._nowTime(),
    });
    this._save();
    return order;
  }

  /** Bước 5: Sales bàn giao hoàn tất cho khách */
  completeOrderDelivery(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.deliveryStatus = 'Đã bàn giao';
    this._save();
    return order;
  }

  /** CRM: Tạo hoặc xử lý ticket khách hàng */
  addCrmTicket({ customer, issue, priority = 'Cao' }) {
    const ticket = {
      id: `TK-${201 + this.state.crmTickets.length}`,
      customer: customer || this.state.customers[0].name,
      issue: issue || 'Yêu cầu hỗ trợ sau bán hàng',
      status: 'Đang xử lý',
      priority,
    };
    this.state.crmTickets.unshift(ticket);
    this._save();
    return ticket;
  }

  resolveCrmTicket(ticketId) {
    const tk = this.state.crmTickets.find((t) => t.id === ticketId);
    if (!tk) return null;
    tk.status = 'Đã xử lý';
    this._save();
    return tk;
  }

  /** Marketing: Thêm chiến dịch mới */
  addCampaign({ name, channel, budgetMillion, leads }) {
    const camp = {
      id: `MKT-0${this.state.campaigns.length + 1}`,
      name: name || 'Chiến dịch Tháng Mới',
      channel: channel || 'Social & B2B Search',
      budgetMillion: Number(budgetMillion) || 50,
      leads: Number(leads) || 120,
      status: 'Đang chạy',
    };
    this.state.campaigns.unshift(camp);
    this.state.finance.operatingCostMillion += camp.budgetMillion;
    this._save();
    return camp;
  }

  /** HR: Tiếp nhận nhân sự mới hoặc cập nhật chấm công */
  addEmployee({ name, dept, salaryMillion }) {
    const emp = {
      id: `NV-0${this.state.employees.length + 10}`,
      name: name || 'Nhân sự Onboarding Mới',
      dept: dept || 'Kinh doanh',
      salaryMillion: Number(salaryMillion) || 18,
      attendance: 'Onboarding',
    };
    this.state.employees.unshift(emp);
    this._save();
    return emp;
  }

  getDirectorOverview() {
    const totalOrders = this.state.orders.length;
    const deliveredOrders = this.state.orders.filter((o) => o.deliveryStatus === 'Đã bàn giao').length;
    const openTickets = this.state.crmTickets.filter((t) => t.status !== 'Đã xử lý').length;
    const totalPayroll = this.state.employees.reduce((s, e) => s + e.salaryMillion, 0);
    const totalLeads = this.state.campaigns.reduce((s, c) => s + c.leads, 0);
    return {
      totalOrders,
      deliveredOrders,
      cashCollectedMillion: this.state.finance.cashCollectedMillion,
      receivableDebtMillion: this.state.finance.receivableDebtMillion,
      operatingCostMillion: this.state.finance.operatingCostMillion,
      openTickets,
      employeeCount: this.state.employees.length,
      totalPayrollMillion: totalPayroll,
      totalLeads,
    };
  }

  _ensureHealth() {
    if (!this.state.health) {
      this.state.health = {
        revenueBoostMillion: 0,
        slaOffset: 0,
        aiEfficiencyPct: 92,
        systemStabilityPct: 99.9,
        alertLabel: null,
      };
    }
    return this.state.health;
  }

  applyHealthDelta({
    revenueBoostMillion = 0,
    slaOffset = 0,
    aiEfficiencyDelta = 0,
    systemStabilityPct = null,
    alertLabel = undefined,
  } = {}) {
    const h = this._ensureHealth();
    h.revenueBoostMillion = Math.max(0, h.revenueBoostMillion + revenueBoostMillion);
    h.slaOffset = Math.max(-25, Math.min(8, h.slaOffset + slaOffset));
    h.aiEfficiencyPct = Math.max(70, Math.min(99, Math.round(h.aiEfficiencyPct + aiEfficiencyDelta)));
    if (systemStabilityPct !== null) {
      h.systemStabilityPct = Math.max(60, Math.min(99.95, Number(systemStabilityPct)));
    }
    if (alertLabel !== undefined) {
      h.alertLabel = alertLabel;
    }
    this._save();
  }

  getEnterpriseHealth(agents = []) {
    const h = this._ensureHealth();
    const ov = this.getDirectorOverview();
    const pendingVal = this.state.orders
      .filter((o) => o.deliveryStatus !== 'Đã bàn giao')
      .reduce((s, o) => s + (o.totalMillion || 0), 0);
    const estimatedRevenueMillion = ov.cashCollectedMillion + Math.round(pendingVal * 0.7) + h.revenueBoostMillion;

    const totalTk = Math.max(1, this.state.crmTickets.length);
    const resolvedTk = this.state.crmTickets.filter((t) => t.status === 'Đã xử lý').length;
    const baseSla = 90 + (resolvedTk / totalTk) * 8;
    const slaPct = Math.max(65, Math.min(99.8, Number((baseSla + h.slaOffset).toFixed(1))));

    const activeAgents = agents.filter((a) => a.status === 'Đang xử lý' || a.status === 'Đang phối hợp').length;
    const aiEffPct = Math.min(99, h.aiEfficiencyPct + (activeAgents > 0 ? 2 : 0));

    return {
      estimatedRevenueMillion,
      slaPct,
      aiEffPct,
      systemStabilityPct: Number(h.systemStabilityPct.toFixed(1)),
      alertLabel: h.alertLabel,
    };
  }
}

export const enterpriseStore = new EnterpriseStore();
