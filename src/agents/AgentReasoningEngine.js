import { ENTERPRISE_DEMO_DATA } from '../config/enterpriseDemoData.js';

/**
 * Bộ suy luận logic (Intent Parsing, Task Decomposition & Domain Reasoning)
 * cho 7 AI Agent của NOVA ENTERPRISE sử dụng bộ dữ liệu mẫu nhất quán.
 */

const DOMAIN_KEYWORDS = {
  'nova-marketing': [
    'marketing', 'chiến dịch', 'quảng cáo', 'truyền thông', 'nội dung', 'leads', 'thương hiệu', 'thị trường', 'thu hút',
  ],
  'nova-sales': [
    'doanh số', 'đơn hàng', 'bán hàng', 'chốt đơn', 'pipeline', 'sales', 'kinh doanh', 'tỷ lệ chốt', 'khách mua',
  ],
  'nova-crm': [
    'khách hàng', 'khiếu nại', 'cskh', 'chăm sóc', 'hỗ trợ', 'ticket', 'phản hồi', 'csat', 'giữ chân', 'crm', 'sau bán',
  ],
  'nova-finance': [
    'tài chính', 'kế toán', 'doanh thu', 'chi phí', 'lợi nhuận', 'ngân sách', 'dòng tiền', 'công nợ', 'biên lợi nhuận', 'finance',
  ],
  'nova-hr': [
    'nhân sự', 'chấm công', 'lương', 'quỹ lương', 'tuyển dụng', 'đào tạo', 'nghỉ việc', 'ca làm', 'hr', 'nhân viên',
  ],
  'nova-technical': [
    'kỹ thuật', 'hệ thống', 'lỗi', 'api', 'server', 'bảo mật', 'tích hợp', 'hạ tầng', 'phần mềm', 'technical', 'it',
  ],
};

export function parseCommandIntent(message, selectedAgentId = 'nova-director') {
  const lower = message.toLowerCase();
  const matchedAgents = [];

  for (const [agentId, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      matchedAgents.push(agentId);
    }
  }

  const asksDirector =
    selectedAgentId === 'nova-director' ||
    lower.includes('báo cáo tổng hợp') ||
    lower.includes('điều hành') ||
    lower.includes('toàn công ty') ||
    lower.includes('liên phòng');

  if (asksDirector) {
    const isFullReport =
      lower.includes('toàn bộ') ||
      lower.includes('tổng hợp') ||
      lower.includes('vận hành') ||
      matchedAgents.length === 0;

    const involved = isFullReport
      ? ['nova-marketing', 'nova-sales', 'nova-crm', 'nova-finance', 'nova-hr', 'nova-technical']
      : matchedAgents;

    return {
      primaryAgentId: 'nova-director',
      involvedAgents: involved,
      isCrossDepartment: true,
      intentSummary: `Điều phối liên phòng ban (${involved.length} bộ phận báo cáo về NOVA Director)`,
    };
  }

  const extra = matchedAgents.filter((id) => id !== selectedAgentId);
  return {
    primaryAgentId: selectedAgentId,
    involvedAgents: extra,
    isCrossDepartment: extra.length > 0,
    intentSummary: `Xử lý chuyên môn tại ${selectedAgentId.replace('nova-', '').toUpperCase()}${
      extra.length > 0 ? ` (tham chiếu thêm ${extra.length} phòng ban)` : ''
    }`,
  };
}

export function generateDomainReasoning(agentId, prompt, peerResults = []) {
  const shortPrompt = prompt.length > 85 ? prompt.slice(0, 82) + '...' : prompt;
  const d = ENTERPRISE_DEMO_DATA;
  const srcTag = `[Nguồn: ${d.sourceLabel}]`;

  switch (agentId) {
    case 'nova-marketing':
      return {
        thoughtSteps: [
          `1. Xác định mục tiêu: Đánh giá phễu thu hút Leads & hiệu quả chiến dịch cho "${shortPrompt}".`,
          `2. Nạp dữ liệu chuẩn: ${srcTag} — ${d.marketing.newLeads} Leads mới, ngân sách ${d.marketing.budgetMillionVND} triệu VNĐ.`,
          `3. Đối chiếu quy tắc Marketing: Tính CPL = ${d.marketing.cplVND.toLocaleString('vi-VN')} VNĐ/Lead; tỷ lệ chuyển đổi sang đơn hàng Sales = ${d.marketing.leadToOrderPercent}%.`,
          `4. Đánh giá rủi ro: Phụ thuộc kênh trả phí, cần tăng tỷ trọng nội dung B2B tự nhiên.`,
          `5. Đề xuất: Đẩy mạnh kênh ${d.marketing.topChannel} và bàn giao Lead chất lượng cao cho NOVA Sales.`,
        ],
        summaryText:
          `**[Phòng Marketing — Thu hút & Nhận diện]** \`[Demo Data / Mô phỏng]\`\n` +
          `• **Leads & Ngân sách:** ${d.marketing.newLeads} Leads mới · Ngân sách ${d.marketing.budgetMillionVND} triệu VNĐ (CPL ${d.marketing.cplVND.toLocaleString('vi-VN')} đ).\n` +
          `• **Chuyển đổi sang Sales:** ${d.marketing.leadToOrderPercent}% (${d.sales.totalOrders} đơn hàng).\n` +
          `• **Đề xuất:** Tập trung kênh ${d.marketing.topChannel} để tối ưu chi phí thu hút khách.`,
      };

    case 'nova-sales':
      return {
        thoughtSteps: [
          `1. Xác định mục tiêu: Kiểm tra đơn hàng, doanh số bán hàng & pipeline cho "${shortPrompt}".`,
          `2. Nạp dữ liệu chuẩn: ${srcTag} — ${d.sales.totalOrders} đơn hàng, doanh số ${d.sales.revenueBillionVND} tỷ VNĐ.`,
          `3. Đối chiếu quy tắc Sales: Tỷ lệ chốt ${d.sales.winRatePercent}% (B2B ${d.sales.b2bWinRatePercent}%, Online ${d.sales.onlineWinRatePercent}%); giá trị đơn TB ${d.sales.avgOrderMillionVND} triệu VNĐ.`,
          `4. Đánh giá rủi ro: Còn ${d.sales.pendingQuotes} báo giá đang chờ duyệt có nguy cơ trễ kỳ.`,
          `5. Đề xuất: Chuyển số liệu doanh số ${d.sales.revenueBillionVND} tỷ VNĐ sang Finance đối soát và phối hợp CRM chốt khách cũ.`,
        ],
        summaryText:
          `**[Phòng Kinh doanh — Doanh số & Chuyển đổi]** \`[Demo Data / Mô phỏng]\`\n` +
          `• **Đơn hàng & Doanh số:** ${d.sales.totalOrders} đơn chốt · **${d.sales.revenueBillionVND} tỷ VNĐ** (TB ${d.sales.avgOrderMillionVND} tr/đơn).\n` +
          `• **Tỷ lệ chốt (Win Rate):** ${d.sales.winRatePercent}% · Còn ${d.sales.pendingQuotes} báo giá chờ xử lý.\n` +
          `• **Đề xuất:** Tập trung chốt nhóm báo giá B2B tồn đọng trong tuần cuối kỳ.`,
      };

    case 'nova-crm':
      return {
        thoughtSteps: [
          `1. Xác định mục tiêu: Đánh giá chỉ số hài lòng (CSAT) & giữ chân khách hàng cho "${shortPrompt}".`,
          `2. Nạp dữ liệu chuẩn: ${srcTag} — ${d.crm.totalTickets} ticket hỗ trợ, CSAT ${d.crm.csatScore}/5.0.`,
          `3. Đối chiếu quy tắc CRM: Đã xử lý đúng hạn SLA ${d.crm.resolvedOnSla}/${d.crm.totalTickets} ticket; còn ${d.crm.pendingSlaBreach} ticket trễ hạn.`,
          `4. Đánh giá rủi ro: ${d.crm.pendingSlaBreach} ticket chậm SLA có thể ảnh hưởng tỷ lệ giữ chân (${d.crm.retentionRatePercent}%).`,
          `5. Đề xuất: Tự động hóa nhắc việc CSKH sau 48h và chuyển ticket lỗi phần mềm sang Technical.`,
        ],
        summaryText:
          `**[Phòng Khách hàng (CRM) — Trải nghiệm & Giữ chân]** \`[Demo Data / Mô phỏng]\`\n` +
          `• **CSAT & Giữ chân:** Điểm hài lòng **${d.crm.csatScore}/5.0** · Tỷ lệ quay lại ${d.crm.retentionRatePercent}%.\n` +
          `• **Ticket hỗ trợ:** ${d.crm.resolvedOnSla}/${d.crm.totalTickets} đúng SLA · Còn **${d.crm.pendingSlaBreach} ticket** cần ưu tiên.\n` +
          `• **Đề xuất:** Phối hợp Technical xử lý dứt điểm nhóm ticket tồn trong 24h.`,
      };

    case 'nova-finance':
      return {
        thoughtSteps: [
          `1. Xác định mục tiêu: Đối soát doanh thu, chi phí vận hành & biên lợi nhuận cho "${shortPrompt}".`,
          `2. Nạp dữ liệu chuẩn: ${srcTag} — Doanh thu đối soát với Sales = ${d.finance.recognizedRevenueBillionVND} tỷ VNĐ.`,
          `3. Đối chiếu quy tắc Tài chính: Chi phí vận hành ${d.finance.operatingCostBillionVND} tỷ (gồm quỹ lương HR ${d.hr.payrollMillionVND} tr & Marketing ${d.marketing.budgetMillionVND} tr) → Lợi nhuận gộp ${d.finance.grossProfitBillionVND} tỷ (${d.finance.grossMarginPercent}%).`,
          `4. Đánh giá rủi ro: Chi phí vận hành tăng +${d.finance.costVariancePercent}% so với định mức kế hoạch.`,
          `5. Đề xuất: Giữ biên lợi nhuận mục tiêu >35% và kiểm soát chặt chi phí ngoài kế hoạch.`,
        ],
        summaryText:
          `**[Phòng Tài chính – Kế toán — Kiểm soát & Lợi nhuận]** \`[Demo Data / Mô phỏng]\`\n` +
          `• **Đối soát thu – chi:** Thu ${d.finance.recognizedRevenueBillionVND} tỷ VNĐ · Chi ${d.finance.operatingCostBillionVND} tỷ VNĐ.\n` +
          `• **Lợi nhuận gộp:** **${d.finance.grossProfitBillionVND} tỷ VNĐ** (biên **${d.finance.grossMarginPercent}%**).\n` +
          `• **Cảnh báo:** Chi phí biến động +${d.finance.costVariancePercent}%; cần giám sát định mức ngân sách.`,
      };

    case 'nova-hr':
      return {
        thoughtSteps: [
          `1. Xác định mục tiêu: Đánh giá quy mô nhân sự, chuyên cần & quỹ lương cho "${shortPrompt}".`,
          `2. Nạp dữ liệu chuẩn: ${srcTag} — ${d.hr.headcount} nhân sự, quỹ lương ${d.hr.payrollMillionVND} triệu VNĐ.`,
          `3. Đối chiếu quy tắc HR: Biến động +${d.hr.newHires} mới / -${d.hr.resigned} nghỉ; chuyên cần ${d.hr.attendanceRatePercent}%; quỹ lương chiếm ~26,0% doanh thu.`,
          `4. Đánh giá rủi ro: Đang trống ${d.hr.openPositions} vị trí chuyên môn cần tuyển gấp.`,
          `5. Đề xuất: Phối hợp Finance duyệt ngân sách tuyển dụng ${d.hr.openPositions} vị trí mới.`,
        ],
        summaryText:
          `**[Phòng Nhân sự — Nguồn lực & Vận hành]** \`[Demo Data / Mô phỏng]\`\n` +
          `• **Nhân sự & Chuyên cần:** ${d.hr.headcount} người (+${d.hr.newHires} mới, -${d.hr.resigned} nghỉ) · Chuyên cần **${d.hr.attendanceRatePercent}%**.\n` +
          `• **Quỹ lương tháng:** ${d.hr.payrollMillionVND} triệu VNĐ · Còn ${d.hr.openPositions} vị trí đang tuyển.\n` +
          `• **Đề xuất:** Ưu tiên bổ sung nhân sự cho khối Kinh doanh & Kỹ thuật.`,
      };

    case 'nova-technical':
      return {
        thoughtSteps: [
          `1. Xác định mục tiêu: Đánh giá ổn định hạ tầng, tích hợp dữ liệu & rủi ro kỹ thuật cho "${shortPrompt}".`,
          `2. Nạp dữ liệu chuẩn: ${srcTag} — Uptime ${d.technical.uptimePercent}%, độ trễ API ${d.technical.avgApiLatencyMs}ms.`,
          `3. Đối chiếu quy tắc Kỹ thuật: ${d.technical.activeServers} cụm Server hoạt động ổn định; kết nối ${d.technical.integratedModules.length} phân hệ (${d.technical.integratedModules.join(', ')}).`,
          `4. Đánh giá rủi ro: Hệ thống hiện dùng tập dữ liệu Demo offline, cần API Gateway + RBAC khi nối ERP thật.`,
          `5. Đề xuất: Duy trì giám sát tự động và hỗ trợ CRM xử lý nhóm ticket kỹ thuật.`,
        ],
        summaryText:
          `**[Phòng Kỹ thuật — Hạ tầng & Tích hợp]** \`[Demo Data / Mô phỏng]\`\n` +
          `• **Hiệu năng hệ thống:** Uptime **${d.technical.uptimePercent}%** · Độ trễ API ${d.technical.avgApiLatencyMs}ms (${d.technical.activeServers} Server Rack).\n` +
          `• **Tích hợp liên phòng:** Đã chuẩn hóa luồng dữ liệu ${d.technical.integratedModules.join(' · ')}.\n` +
          `• **Đề xuất:** Bổ sung lớp xác thực RBAC khi kết nối cơ sở dữ liệu doanh nghiệp thực tế.`,
      };

    case 'nova-director':
    default: {
      const peerLines =
        peerResults.length > 0
          ? peerResults.map((r) => `• **${r.agentName}:** ${r.shortLine}`).join('\n')
          : `• **Tổng quan toàn doanh nghiệp:** Doanh số ${d.sales.revenueBillionVND} tỷ · Lợi nhuận gộp ${d.finance.grossProfitBillionVND} tỷ · ${d.hr.headcount} nhân sự · Uptime ${d.technical.uptimePercent}%.`;

      return {
        thoughtSteps: [
          `1. Xác định mục tiêu điều hành: Tổng hợp chéo và ra quyết định cho "${shortPrompt}".`,
          `2. Kiểm tra tính nhất quán dữ liệu: Đã đối chiếu ${peerResults.length || 6} phòng ban trên cùng nguồn ${srcTag}.`,
          `3. Cân đối mục tiêu: Doanh số ${d.sales.revenueBillionVND} tỷ ↔ Lợi nhuận ${d.finance.grossProfitBillionVND} tỷ (${d.finance.grossMarginPercent}%) ↔ Quỹ lương ${d.hr.payrollMillionVND} tr.`,
          `4. Nhận diện điểm nghẽn: ${d.sales.pendingQuotes} báo giá Sales chờ chốt + ${d.crm.pendingSlaBreach} ticket CRM trễ SLA + chi phí tăng +${d.finance.costVariancePercent}%.`,
          `5. Quyết định điều hành: Giao KPI phối hợp tuần tới và theo dõi tại Phòng họp KV 9.`,
        ],
        summaryText:
          `**[NOVA Director — Báo cáo Tổng hợp Điều hành]** \`[Demo Data / Mô phỏng]\`\n` +
          `${peerLines}\n` +
          `→ **Kết luận điều hành:** Doanh nghiệp vận hành đồng bộ (biên lợi nhuận ${d.finance.grossMarginPercent}%, uptime ${d.technical.uptimePercent}%); ưu tiên xử lý ${d.sales.pendingQuotes} báo giá Sales và ${d.crm.pendingSlaBreach} ticket CRM.`,
      };
    }
  }
}
