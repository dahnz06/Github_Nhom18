import { enterpriseStore, ENTERPRISE_ROLES } from '../state/EnterpriseStore.js';
import { NOVA_STAFF } from '../config/staff.js';
import { AiVideoStudio } from './AiVideoStudio.js';

/**
 * Bảng Nghiệp Vụ Thực Thi của 7 Phòng Ban NOVA ENTERPRISE (Modal Glassmorphism).
 * Cho phép xem dữ liệu thật trong phiên (Đơn hàng, Công nợ, Kho, Kỹ thuật, CRM, Marketing, HR, Director)
 * và thao tác trực tiếp tạo đơn / duyệt thanh toán / xử lý ticket / chạy luồng Đặt hàng → Giao hàng.
 */
export class DepartmentPanel {
  constructor({ taskRouter, onSelectStaff }) {
    this.taskRouter = taskRouter;
    this.onSelectStaff = onSelectStaff;
    this.modalEl = document.getElementById('dept-modal');
    this.tabsEl = document.getElementById('dept-modal-tabs');
    this.bodyEl = document.getElementById('dept-modal-body');
    this.closeBtn = document.getElementById('dept-modal-close');
    this.activeAgentId = 'nova-director';
    this.videoStudio = new AiVideoStudio();

    this.deptTabs = [
      { agentId: 'ai-video-studio', label: '🎬 Xưởng Video AI' },
      { agentId: 'nova-director', label: '👑 Director · Tổng quan' },
      { agentId: 'nova-sales', label: '💼 Sales · Đơn hàng' },
      { agentId: 'nova-finance', label: '📊 Finance · Thu/Công nợ' },
      { agentId: 'nova-crm', label: '💬 CRM · CSKH' },
      { agentId: 'nova-marketing', label: '🎨 Marketing · Chiến dịch' },
      { agentId: 'nova-hr', label: '🌸 HR · Nhân sự/Lương' },
      { agentId: 'nova-technical', label: '🛠️ Tech · Hệ thống' },
      { agentId: 'staff-directory', label: '👥 Danh bạ 40 Nhân sự' },
      { agentId: 'analytics-dashboard', label: '📈 Biểu đồ KPI' },
      { agentId: 'rbac-audit', label: '🛡️ Phân quyền & Kiểm toán' },
    ];

    this._bindEvents();
    enterpriseStore.subscribe(() => {
      if (this.modalEl && !this.modalEl.classList.contains('hidden')) {
        this.render();
      }
    });
  }

  _bindEvents() {
    this.closeBtn?.addEventListener('click', () => this.close());
    this.modalEl?.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });
  }

  open(agentId = 'nova-director') {
    this.activeAgentId = agentId;
    this.modalEl?.classList.remove('hidden');
    this.render();
  }

  _requirePerm(permKey, actionLabel) {
    if (enterpriseStore.canPerform(permKey)) return true;
    const role = enterpriseStore.getCurrentRole();
    enterpriseStore.logAudit(actionLabel, `Vai trò ${role.shortLabel} không có quyền "${permKey}"`, 'Bị chặn RBAC');
    alert(`🛡️ Phân quyền RBAC: Vai trò "${role.label}" không được phép thực hiện "${actionLabel}". Hãy chuyển sang vai trò Giám đốc hoặc phòng ban phụ trách trong tab "🛡️ Phân quyền & Kiểm toán".`);
    return false;
  }

  _downloadExcelCsv() {
    if (!this._requirePerm('export_data', 'Xuất file Excel (.csv)')) return;
    const csv = enterpriseStore.exportExcelCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NOVA_Enterprise_Data_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    enterpriseStore.logAudit('Xuất Excel (.csv)', 'Tải xuống bảng dữ liệu Tài chính, Đơn hàng & Audit Log', 'Hợp lệ');
  }

  _printExecutivePdf() {
    if (!this._requirePerm('export_data', 'In Báo cáo PDF')) return;
    const ov = enterpriseStore.getDirectorOverview();
    const s = enterpriseStore.state;
    const profit = ov.cashCollectedMillion - ov.operatingCostMillion;
    const w = window.open('', '_blank', 'width=900,height=720');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"/><title>Báo cáo NOVA ENTERPRISE 3D</title>
      <style>body{font-family:Segoe UI,Arial,sans-serif;padding:28px;color:#0f172a}h1{color:#1e3a8a;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #cbd5e1;padding:8px;font-size:12px;text-align:left}th{background:#f1f5f9}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:16px 0}.box{border:1px solid #cbd5e1;border-radius:10px;padding:10px;background:#f8fafc}</style></head><body>
      <h1>NOVA ENTERPRISE 3D — BÁO CÁO QUẢN TRỊ DOANH NGHIỆP</h1>
      <p>Thời điểm xuất: <b>${new Date().toLocaleString('vi-VN')}</b> · Vai trò: <b>${enterpriseStore.getCurrentRole().label}</b> · <i>[Demo Data / Mô phỏng]</i></p>
      <div class="grid">
        <div class="box"><div>Tiền đã thu</div><h3>${ov.cashCollectedMillion.toLocaleString('vi-VN')} tr VNĐ</h3></div>
        <div class="box"><div>Chi phí vận hành</div><h3>${ov.operatingCostMillion.toLocaleString('vi-VN')} tr VNĐ</h3></div>
        <div class="box"><div>Lợi nhuận gộp</div><h3>${profit.toLocaleString('vi-VN')} tr VNĐ</h3></div>
        <div class="box"><div>Đơn hàng</div><h3>${ov.deliveredOrders}/${ov.totalOrders} đã giao</h3></div>
      </div>
      <h3>Danh sách Đơn hàng</h3>
      <table><thead><tr><th>Mã</th><th>Khách hàng</th><th>Sản phẩm</th><th>Tổng (tr)</th><th>Thanh toán</th><th>Giao hàng</th></tr></thead><tbody>
        ${s.orders.map((o) => `<tr><td>${o.id}</td><td>${o.customerName}</td><td>${o.productName} (x${o.qty})</td><td>${o.totalMillion}</td><td>${o.paymentStatus}</td><td>${o.deliveryStatus}</td></tr>`).join('')}
      </tbody></table>
      <h3>Nhật ký Kiểm toán (Audit Log)</h3>
      <table><thead><tr><th>Mã</th><th>Giờ</th><th>Vai trò</th><th>Hành động</th><th>Chi tiết</th><th>Kết quả</th></tr></thead><tbody>
        ${(s.auditLogs || []).slice(0, 12).map((a) => `<tr><td>${a.id}</td><td>${a.time}</td><td>${a.role}</td><td>${a.action}</td><td>${a.detail}</td><td>${a.status}</td></tr>`).join('')}
      </tbody></table>
      <script>window.onload=()=>window.print();</script></body></html>`);
    w.document.close();
    enterpriseStore.logAudit('In Báo cáo PDF', 'Mở bản in báo cáo quản trị tổng hợp', 'Hợp lệ');
  }

  close() {
    this.modalEl?.classList.add('hidden');
  }

  render() {
    if (!this.tabsEl || !this.bodyEl) return;

    this.tabsEl.innerHTML = this.deptTabs
      .map(
        (t) =>
          `<button class="hud-btn ${t.agentId === this.activeAgentId ? 'active' : ''}" data-dept-tab="${t.agentId}">${t.label}</button>`
      )
      .join('');

    this.tabsEl.querySelectorAll('[data-dept-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeAgentId = btn.getAttribute('data-dept-tab');
        this.render();
      });
    });

    const s = enterpriseStore.state;
    const ov = enterpriseStore.getDirectorOverview();

    switch (this.activeAgentId) {
      case 'ai-video-studio':
        this.videoStudio.renderInto(this.bodyEl);
        break;

      case 'nova-director':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Công ty Truyền thông NOVA MEDIA (Lĩnh vực: Truyền thông Đa phương tiện, Sản xuất Nội dung Số &amp; PR Agency)</strong><br/>Ban Giám đốc: <strong>Giám đốc: Bùi Đức Anh</strong> · <strong>Phó Giám đốc: Hoàng Việt Anh</strong> | <strong>Sản phẩm sau cùng:</strong> (1) Chiến dịch IMC đa kênh · (2) Bộ TVC 4K &amp; Key Visual · (3) Báo cáo ROI Truyền thông<br/>Nguồn: <strong>${s.sourceLabel}</strong></div>
          <div class="kpi-grid">
            <div class="kpi-card"><span>Tổng đơn hàng</span><strong>${ov.totalOrders} đơn</strong><small>${ov.deliveredOrders} đã bàn giao</small></div>
            <div class="kpi-card"><span>Tiền đã thu</span><strong>${ov.cashCollectedMillion.toLocaleString('vi-VN')} tr</strong><small>Công nợ: ${ov.receivableDebtMillion} tr</small></div>
            <div class="kpi-card"><span>Chi phí vận hành</span><strong>${ov.operatingCostMillion.toLocaleString('vi-VN')} tr</strong><small>Quỹ lương: ${ov.totalPayrollMillion} tr</small></div>
            <div class="kpi-card"><span>Nhân sự &amp; CSKH</span><strong>${ov.employeeCount} người</strong><small>${ov.openTickets} ticket đang mở</small></div>
          </div>
          <div class="dept-actions-bar">
            <button id="dept-run-order-wf" class="hud-btn active">🛒 Chạy luồng Đặt hàng → Giao hàng</button>
            <button id="dept-export-csv" class="hud-btn">📊 Xuất Excel (.csv)</button>
            <button id="dept-print-pdf" class="hud-btn">🖨️ In Báo cáo PDF</button>
            <button id="dept-reset-store" class="hud-btn">↺ Khôi phục dữ liệu mẫu</button>
          </div>
          <h4 class="dept-subtitle">Theo dõi tiến độ Đơn hàng toàn doanh nghiệp</h4>
          ${this._renderOrdersTable(s.orders)}
        `;
        document.getElementById('dept-run-order-wf')?.addEventListener('click', () => {
          if (!this._requirePerm('create_order', 'Chạy luồng Đặt hàng → Giao hàng')) return;
          this.close();
          this.taskRouter.runOrderFulfillmentWorkflow();
        });
        document.getElementById('dept-export-csv')?.addEventListener('click', () => this._downloadExcelCsv());
        document.getElementById('dept-print-pdf')?.addEventListener('click', () => this._printExecutivePdf());
        document.getElementById('dept-reset-store')?.addEventListener('click', () => {
          if (!this._requirePerm('reset_data', 'Khôi phục dữ liệu mẫu')) return;
          enterpriseStore.resetDemoData();
        });
        break;

      case 'nova-sales':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Account &amp; Kinh doanh Truyền thông (KV 3):</strong> Tư vấn gói IMC &amp; Booking KOLs → Chốt hợp đồng nhãn hàng → Kết quả: <strong>${ov.totalOrders} hợp đồng chiến dịch (${ov.cashCollectedMillion.toLocaleString('vi-VN')} tr đã thu)</strong>.</div>
          <div class="dept-form-row">
            <select id="new-order-customer" class="task-select">
              ${s.customers.map((c) => `<option value="${c.name}">${c.name}</option>`).join('')}
            </select>
            <select id="new-order-product" class="task-select" style="flex:1">
              ${s.products.map((p) => `<option value="${p.id}">${p.name} (${p.priceMillion} tr · Tồn: ${p.stock})</option>`).join('')}
            </select>
            <input id="new-order-qty" class="task-input" type="number" min="1" max="5" value="1" style="width:65px" />
            <button id="btn-create-and-run-order" class="hud-btn active">🛒 Đặt mua &amp; Chạy luồng 5 bước</button>
          </div>
          <h4 class="dept-subtitle">Danh sách Đơn hàng &amp; Tồn kho sản phẩm</h4>
          ${this._renderOrdersTable(s.orders)}
          <div class="dept-mini-grid">
            ${s.products
              .map((p) => `<div class="mini-item"><strong>${p.id}</strong> · ${p.name}: <b>Tồn ${p.stock}</b> (${p.priceMillion} tr)</div>`)
              .join('')}
          </div>
        `;
        document.getElementById('btn-create-and-run-order')?.addEventListener('click', () => {
          if (!this._requirePerm('create_order', 'Tạo đơn hàng mới')) return;
          const customerName = document.getElementById('new-order-customer')?.value;
          const productId = document.getElementById('new-order-product')?.value;
          const qty = document.getElementById('new-order-qty')?.value;
          this.close();
          this.taskRouter.runOrderFulfillmentWorkflow({ customerName, productId, qty });
        });
        break;

      case 'nova-finance':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Tài chính – Kế toán Truyền thông (KV 6):</strong> Thu tiền hợp đồng, quyết toán chi phí quay TVC &amp; booking Media → Kết quả: <strong>Lợi nhuận gộp ${(ov.cashCollectedMillion - ov.operatingCostMillion).toLocaleString('vi-VN')} tr VNĐ</strong>, kiểm soát chặt ngân sách chiến dịch.</div>
          <div class="kpi-grid">
            <div class="kpi-card"><span>Tiền đã thu</span><strong>${s.finance.cashCollectedMillion.toLocaleString('vi-VN')} tr VNĐ</strong></div>
            <div class="kpi-card"><span>Công nợ phải thu</span><strong>${s.finance.receivableDebtMillion.toLocaleString('vi-VN')} tr VNĐ</strong></div>
            <div class="kpi-card"><span>Chi phí vận hành</span><strong>${s.finance.operatingCostMillion.toLocaleString('vi-VN')} tr VNĐ</strong></div>
          </div>
          <div class="dept-form-row">
            <label style="font-size:11px">Thu (tr): <input id="fin-edit-cash" class="task-input" type="number" value="${s.finance.cashCollectedMillion}" style="width:90px" /></label>
            <label style="font-size:11px">Chi (tr): <input id="fin-edit-cost" class="task-input" type="number" value="${s.finance.operatingCostMillion}" style="width:90px" /></label>
            <label style="font-size:11px">Công nợ (tr): <input id="fin-edit-debt" class="task-input" type="number" value="${s.finance.receivableDebtMillion}" style="width:90px" /></label>
            <button id="btn-save-fin" class="hud-btn active">💾 Cập nhật &amp; Soi Ngân sách</button>
          </div>
          <h4 class="dept-subtitle">Sổ Thu – Chi &amp; Công nợ</h4>
          <table class="dept-table">
            <thead><tr><th>Mã</th><th>Loại</th><th>Chứng từ</th><th>Số tiền</th><th>Ghi chú</th></tr></thead>
            <tbody>
              ${s.finance.transactions
                .slice(0, 8)
                .map(
                  (tx) =>
                    `<tr><td>${tx.id}</td><td><span class="pill-tag">${tx.type}</span></td><td>${tx.ref}</td><td>${tx.amountMillion} tr</td><td>${tx.note}</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;
        document.getElementById('btn-save-fin')?.addEventListener('click', () => {
          if (!this._requirePerm('edit_finance', 'Cập nhật số liệu Tài chính')) return;
          enterpriseStore.updateFinanceMetrics({
            cashCollectedMillion: document.getElementById('fin-edit-cash')?.value,
            operatingCostMillion: document.getElementById('fin-edit-cost')?.value,
            receivableDebtMillion: document.getElementById('fin-edit-debt')?.value,
          });
          this.close();
          this.taskRouter.runAgentSkill('nova-finance');
        });
        break;

      case 'nova-crm':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Account Care &amp; Chăm sóc Nhãn hàng (KV 4):</strong> Điều phối duyệt kịch bản/bài PR, xử lý phản hồi đối tác đúng SLA → Kết quả: <strong>CSAT 4.6/5 · Tỷ lệ gia hạn chiến dịch đạt 68%</strong>.</div>
          <div class="dept-form-row">
            <select id="crm-customer" class="task-select">
              ${s.customers.map((c) => `<option value="${c.name}">${c.name}</option>`).join('')}
            </select>
            <input id="crm-issue" class="task-input" type="text" placeholder="Nhập yêu cầu hỗ trợ / phản hồi khách hàng..." />
            <button id="btn-add-ticket" class="hud-btn active">+ Tạo Ticket</button>
          </div>
          <table class="dept-table">
            <thead><tr><th>Mã</th><th>Khách hàng</th><th>Nội dung</th><th>Ưu tiên</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${s.crmTickets
                .map(
                  (t) =>
                    `<tr><td>${t.id}</td><td>${t.customer}</td><td>${t.issue}</td><td>${t.priority}</td><td><span class="pill-tag">${t.status}</span></td><td>${
                      t.status !== 'Đã xử lý'
                        ? `<button class="hud-btn" data-resolve-ticket="${t.id}">Hoàn tất</button>`
                        : '✓'
                    }</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;
        document.getElementById('btn-add-ticket')?.addEventListener('click', () => {
          const customer = document.getElementById('crm-customer')?.value;
          const issue = document.getElementById('crm-issue')?.value.trim();
          if (issue) enterpriseStore.addCrmTicket({ customer, issue });
        });
        this.bodyEl.querySelectorAll('[data-resolve-ticket]').forEach((b) => {
          b.addEventListener('click', () => enterpriseStore.resolveCrmTicket(b.getAttribute('data-resolve-ticket')));
        });
        break;

      case 'nova-marketing':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Sáng tạo Nội dung &amp; Quảng cáo (KV 5 — Trái tim Agency):</strong> Lên kịch bản viral, thiết kế Key Visual, quay Studio &amp; chạy Ads → Kết quả: <strong>Thu hút 420+ Leads &amp; hàng triệu lượt tiếp cận</strong> cho nhãn hàng.</div>
          <div class="dept-form-row">
            <input id="mkt-name" class="task-input" type="text" placeholder="Tên chiến dịch mới..." />
            <input id="mkt-budget" class="task-input" type="number" value="40" style="width:90px" title="Ngân sách (triệu VNĐ)" />
            <button id="btn-add-camp" class="hud-btn active">+ Kích hoạt chiến dịch</button>
          </div>
          <table class="dept-table">
            <thead><tr><th>Mã</th><th>Chiến dịch</th><th>Kênh</th><th>Ngân sách</th><th>Leads</th><th>Trạng thái</th></tr></thead>
            <tbody>
              ${s.campaigns
                .map(
                  (c) =>
                    `<tr><td>${c.id}</td><td>${c.name}</td><td>${c.channel}</td><td>${c.budgetMillion} tr</td><td>${c.leads}</td><td><span class="pill-tag">${c.status}</span></td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;
        document.getElementById('btn-add-camp')?.addEventListener('click', () => {
          const name = document.getElementById('mkt-name')?.value.trim();
          const budget = document.getElementById('mkt-budget')?.value;
          if (name) enterpriseStore.addCampaign({ name, budgetMillion: budget, leads: 110 });
        });
        break;

      case 'nova-hr':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Nhân sự &amp; Quản lý Ekip (KV 7):</strong> Tuyển dụng Content, Designer, Editor, điều phối lịch quay &amp; tính lương/hoa hồng → Kết quả: <strong>40 nhân sự sáng tạo – vận hành ổn định (chuyên cần 97,8%)</strong>.</div>
          <div class="dept-form-row">
            <input id="hr-emp-name" class="task-input" type="text" placeholder="Họ tên nhân sự mới..." />
            <select id="hr-emp-dept" class="task-select">
              <option>Kinh doanh</option><option>Kỹ thuật</option><option>Marketing</option><option>Khách hàng (CRM)</option>
            </select>
            <button id="btn-add-emp" class="hud-btn active">+ Tiếp nhận Onboarding</button>
          </div>
          <table class="dept-table">
            <thead><tr><th>Mã NV</th><th>Họ tên</th><th>Phòng ban</th><th>Lương cơ bản</th><th>Chấm công</th></tr></thead>
            <tbody>
              ${s.employees
                .map(
                  (e) =>
                    `<tr><td>${e.id}</td><td>${e.name}</td><td>${e.dept}</td><td>${e.salaryMillion} tr</td><td><span class="pill-tag">${e.attendance}</span></td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;
        document.getElementById('btn-add-emp')?.addEventListener('click', () => {
          const name = document.getElementById('hr-emp-name')?.value.trim();
          const dept = document.getElementById('hr-emp-dept')?.value;
          if (name) enterpriseStore.addEmployee({ name, dept, salaryMillion: 18 });
        });
        break;

      case 'nova-technical':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Kỹ thuật Hậu kỳ &amp; Media Tech (KV 8):</strong> Dựng phim 4K, kỹ xảo VFX, vận hành máy chủ lưu trữ Media NAS &amp; hệ thống đo ROI → Kết quả: <strong>Xuất bản TVC chuẩn 4K · Uptime hệ thống 99,92%</strong>, bàn giao sản phẩm cuối cho nhãn hàng.</div>
          <table class="dept-table">
            <thead><tr><th>Mã Log</th><th>Hạng mục / Đơn hàng kiểm định</th><th>Trạng thái</th><th>Thời gian</th></tr></thead>
            <tbody>
              ${s.techLogs
                .slice(0, 8)
                .map((l) => `<tr><td>${l.id}</td><td>${l.module}</td><td><span class="pill-tag">${l.status}</span></td><td>${l.checkedAt}</td></tr>`)
                .join('')}
            </tbody>
          </table>
        `;
        break;

      case 'staff-directory':
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>Danh bạ ${NOVA_STAFF.length} Nhân sự NOVA ENTERPRISE:</strong> Nhấn <b>Xem 3D</b> để di chuyển camera tới vị trí nhân viên và mở hồ sơ chi tiết.</div>
          <table class="dept-table">
            <thead><tr><th>Mã NV</th><th>Họ và tên</th><th>Chức vụ</th><th>Phòng ban</th><th>Trạng thái</th><th>Công việc hiện tại</th><th>3D</th></tr></thead>
            <tbody>
              ${NOVA_STAFF.map(
                (p) =>
                  `<tr><td><strong>${p.id}</strong></td><td>${p.name}</td><td>${p.role}</td><td>${p.deptName}</td><td><span class="pill-tag">${p.status}</span></td><td>${p.currentTask}</td><td><button class="hud-btn" data-focus-staff="${p.id}">Xem 3D</button></td></tr>`
              ).join('')}
            </tbody>
          </table>
        `;
        this.bodyEl.querySelectorAll('[data-focus-staff]').forEach((b) => {
          b.addEventListener('click', () => {
            const sid = b.getAttribute('data-focus-staff');
            this.close();
            this.onSelectStaff?.(sid);
          });
        });
        break;

      case 'analytics-dashboard': {
        const profit = Math.max(0, ov.cashCollectedMillion - ov.operatingCostMillion);
        const maxFin = Math.max(1, ov.cashCollectedMillion, ov.operatingCostMillion, profit, ov.receivableDebtMillion);
        const marginPct = ov.cashCollectedMillion > 0 ? ((profit / ov.cashCollectedMillion) * 100).toFixed(1) : '0.0';
        const deliveryPct = ov.totalOrders > 0 ? Math.round((ov.deliveredOrders / ov.totalOrders) * 100) : 0;
        const finBars = [
          { label: 'Tiền đã thu', val: ov.cashCollectedMillion, color: '#0284c7' },
          { label: 'Chi phí vận hành', val: ov.operatingCostMillion, color: '#f59e0b' },
          { label: 'Lợi nhuận gộp', val: profit, color: '#10b981' },
          { label: 'Công nợ phải thu', val: ov.receivableDebtMillion, color: '#f43f5e' },
        ];
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>📈 Biểu đồ Điều hành Trực quan (Executive Analytics)</strong> · <code>[Demo Data / Mô phỏng]</code> · Tự động đồng bộ theo mọi Workflow &amp; Đơn hàng.</div>
          <div class="dept-actions-bar">
            <button id="ana-export-csv" class="hud-btn active">📊 Tải File Excel (.csv)</button>
            <button id="ana-print-pdf" class="hud-btn">🖨️ In Báo cáo PDF</button>
          </div>
          <div class="analytics-grid">
            <div class="analytics-card">
              <h4 class="dept-subtitle" style="margin-top:0">Cơ cấu Tài chính (Triệu VNĐ · Biên LN ${marginPct}%)</h4>
              <div class="bar-chart">
                ${finBars
                  .map(
                    (b) => `
                    <div class="bar-row">
                      <span class="bar-label">${b.label}</span>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.round((b.val / maxFin) * 100))}%; background:${b.color}"></div></div>
                      <strong class="bar-val">${b.val.toLocaleString('vi-VN')} tr</strong>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="analytics-card">
              <h4 class="dept-subtitle" style="margin-top:0">Tồn kho Sản phẩm &amp; Tỷ lệ Bàn giao (${deliveryPct}%)</h4>
              <div class="bar-chart">
                ${s.products
                  .map(
                    (p) => `
                    <div class="bar-row">
                      <span class="bar-label">${p.id} (${p.priceMillion}tr)</span>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, p.stock * 4)}%; background:#6366f1"></div></div>
                      <strong class="bar-val">Tồn ${p.stock}</strong>
                    </div>`
                  )
                  .join('')}
                <div class="bar-row">
                  <span class="bar-label">Tiến độ giao đơn</span>
                  <div class="bar-track"><div class="bar-fill" style="width:${deliveryPct}%; background:#14b8a6"></div></div>
                  <strong class="bar-val">${ov.deliveredOrders}/${ov.totalOrders}</strong>
                </div>
              </div>
            </div>
          </div>
        `;
        document.getElementById('ana-export-csv')?.addEventListener('click', () => this._downloadExcelCsv());
        document.getElementById('ana-print-pdf')?.addEventListener('click', () => this._printExecutivePdf());
        break;
      }

      case 'rbac-audit': {
        const curRole = enterpriseStore.getCurrentRole();
        const permsList = [
          ['create_order', 'Tạo đơn hàng & Chạy luồng giao hàng'],
          ['edit_finance', 'Cập nhật Thu/Chi & Xác nhận thanh toán'],
          ['manage_crm', 'Quản lý Ticket CSKH'],
          ['manage_hr', 'Thêm hồ sơ nhân sự mới'],
          ['export_data', 'Xuất Excel (.csv) & In PDF'],
          ['reset_data', 'Khôi phục dữ liệu mẫu hệ thống'],
        ];
        this.bodyEl.innerHTML = `
          <div class="dept-note"><strong>🛡️ Phân quyền Vai trò Doanh nghiệp (RBAC) &amp; Nhật ký Kiểm toán:</strong> Đang đăng nhập với vai trò <b>${curRole.label}</b>.</div>
          <div class="dept-actions-bar">
            ${Object.values(ENTERPRISE_ROLES)
              .map(
                (r) =>
                  `<button class="hud-btn ${r.id === curRole.id ? 'active' : ''}" data-switch-role="${r.id}">${r.label}</button>`
              )
              .join('')}
          </div>
          <div class="dept-mini-grid">
            ${permsList
              .map(([k, lbl]) => {
                const ok = curRole.permissions.includes(k);
                return `<div class="mini-item">${ok ? '✅' : '🔒'} <span>${lbl}</span></div>`;
              })
              .join('')}
          </div>
          <h4 class="dept-subtitle">Nhật ký Kiểm toán Phiên làm việc (Audit Log — ${(s.auditLogs || []).length} bản ghi)</h4>
          <table class="dept-table">
            <thead><tr><th>Mã</th><th>Giờ</th><th>Vai trò</th><th>Hành động</th><th>Chi tiết</th><th>Trạng thái</th></tr></thead>
            <tbody>
              ${(s.auditLogs || [])
                .slice(0, 15)
                .map(
                  (a) =>
                    `<tr><td><strong>${a.id}</strong></td><td>${a.time}</td><td>${a.role}</td><td>${a.action}</td><td>${a.detail}</td><td><span class="pill-tag">${a.status}</span></td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;
        this.bodyEl.querySelectorAll('[data-switch-role]').forEach((b) => {
          b.addEventListener('click', () => {
            enterpriseStore.setCurrentRole(b.getAttribute('data-switch-role'));
          });
        });
        break;
      }
    }
  }

  _renderOrdersTable(orders) {
    return `
      <table class="dept-table">
        <thead><tr><th>Mã Đơn</th><th>Khách hàng</th><th>Sản phẩm</th><th>Tổng tiền</th><th>Thanh toán</th><th>Kho</th><th>Tech QA</th><th>Giao hàng</th></tr></thead>
        <tbody>
          ${orders
            .slice(0, 6)
            .map(
              (o) =>
                `<tr><td><strong>${o.id}</strong></td><td>${o.customerName}</td><td>${o.productName} (x${o.qty})</td><td>${o.totalMillion} tr</td><td>${o.paymentStatus}</td><td>${o.warehouseStatus}</td><td>${o.techCheckStatus}</td><td><span class="pill-tag">${o.deliveryStatus}</span></td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }
}
