import { enterpriseStore } from '../state/EnterpriseStore.js';
import { NOVA_STAFF } from '../config/staff.js';

function parseViNumber(rawNum, unit = '') {
  if (!rawNum) return null;
  let cleaned = String(rawNum).trim();
  if (/^\d{1,3}([.,]\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/[.,]/g, '');
  } else {
    cleaned = cleaned.replace(',', '.');
  }
  const val = parseFloat(cleaned);
  if (!Number.isFinite(val)) return null;
  const u = String(unit || '').toLowerCase();
  if (u === 'tỷ' || u === 'ty') return val * 1000;
  return val;
}

/**
 * Trích xuất các con số & điều kiện nghiệp vụ Tiếng Việt từ câu lệnh người dùng
 * (doanh thu, ngân sách, chi phí, công nợ, số lượng nhân sự, tỷ lệ lỗi, độ trễ...).
 */
export function extractPromptMetrics(promptText = '') {
  const text = String(promptText || '').trim();
  const lower = text.toLowerCase();

  const matchAnchoredAmount = (pattern) => {
    const m = lower.match(pattern);
    if (!m) return null;
    const raw = m[1];
    const unit = m[2] || '';
    let val = parseViNumber(raw, unit);
    if (val === null) return null;
    // Nếu người dùng viết "doanh thu 2.5" không kèm đơn vị trong ngữ cảnh có chữ tỷ
    if (!unit && /\btỷ\b|\bty\b/.test(lower) && val <= 50) {
      val *= 1000;
    }
    return val;
  };

  const matchInt = (pattern) => {
    const m = lower.match(pattern);
    if (!m) return null;
    const val = parseInt(String(m[1]).replace(/[.,]/g, ''), 10);
    return Number.isFinite(val) ? val : null;
  };

  const matchFloat = (pattern) => {
    const m = lower.match(pattern);
    if (!m) return null;
    const val = parseFloat(String(m[1]).replace(',', '.'));
    return Number.isFinite(val) ? val : null;
  };

  const revenueMillion = matchAnchoredAmount(
    /(?:doanh\s*thu|doanh\s*số|thu\s*về|thu\s*nhập|bán\s*được)\D{0,18}?(\d+(?:[.,]\d+)?)\s*(tỷ|ty|triệu|trieu|tr\b)?/
  );
  const budgetMillion = matchAnchoredAmount(
    /(?:ngân\s*sách|chi\s*phí|chi\s*tiêu|định\s*mức|dự\s*toán|vốn)\D{0,18}?(\d+(?:[.,]\d+)?)\s*(tỷ|ty|triệu|trieu|tr\b)?/
  );
  const debtMillion = matchAnchoredAmount(
    /(?:công\s*nợ|nợ\s*phải\s*thu|nợ)\D{0,16}?(\d+(?:[.,]\d+)?)\s*(tỷ|ty|triệu|trieu|tr\b)?/
  );
  const dealMillion = matchAnchoredAmount(
    /(?:deal|đơn\s*hàng|hợp\s*đồng|giá\s*trị)\D{0,18}?(\d+(?:[.,]\d+)?)\s*(tỷ|ty|triệu|trieu|tr\b)?/
  );
  const fallbackAmountMillion = matchAnchoredAmount(/(\d+(?:[.,]\d+)?)\s*(tỷ|ty|triệu|trieu|tr\b)/);

  const headcount =
    matchInt(/(\d+)\s*(?:nhân\s*sự|nhân\s*viên|người|nv\b|ứng\s*viên)/) ??
    matchInt(/(?:nhân\s*sự|quy\s*mô)\D{0,14}?(\d+)/);
  const newHires = matchInt(/(?:tuyển\s*(?:thêm|mới)?|onboarding)\D{0,12}?(\d+)/);
  const ordersCount = matchInt(/(\d+)\s*(?:đơn\s*hàng|đơn\b|deals?|báo\s*giá)/);
  const leadsCount = matchInt(/(\d+)\s*(?:leads?|khách\s*tiềm\s*năng)/);
  const ticketsCount = matchInt(/(\d+)\s*(?:tickets?|khiếu\s*nại|phản\s*hồi|ca\s*lỗi|sự\s*cố)/);

  const errorRatePct =
    matchFloat(/(?:tỷ\s*lệ\s*lỗi|lỗi|rời\s*bỏ|churn|thất\s*thoát)\D{0,14}?(\d+(?:[.,]\d+)?)\s*%/) ??
    matchFloat(/(\d+(?:[.,]\d+)?)\s*%\s*(?:lỗi|sự\s*cố|rời\s*bỏ|chậm)/);
  const percentVal = matchFloat(/(\d+(?:[.,]\d+)?)\s*%/);
  const latencyMs = matchFloat(/(\d+(?:[.,]\d+)?)\s*ms\b/);

  const hasUrgent = /(khẩn|gấp|nghiêm\s*trọng|nguy\s*cấp|trễ|sự\s*cố|lỗi|vượt\s*trần|khiếu\s*nại|rời\s*bỏ)/.test(lower);
  const hasScaleUp = /(tăng|mở\s*rộng|đẩy\s*mạnh|tốc\s*chiến|bứt\s*phá|viral)/.test(lower);
  const hasCutCost = /(tiết\s*kiệm|cắt\s*giảm|tối\s*ưu|siết|an\s*toàn|kiểm\s*soát)/.test(lower);

  const hasAnyParam =
    revenueMillion !== null ||
    budgetMillion !== null ||
    debtMillion !== null ||
    dealMillion !== null ||
    fallbackAmountMillion !== null ||
    headcount !== null ||
    newHires !== null ||
    ordersCount !== null ||
    leadsCount !== null ||
    ticketsCount !== null ||
    errorRatePct !== null ||
    percentVal !== null ||
    latencyMs !== null;

  return {
    text,
    hasInput: text.length > 0,
    hasAnyParam,
    revenueMillion,
    budgetMillion,
    debtMillion,
    dealMillion,
    fallbackAmountMillion,
    headcount,
    newHires,
    ordersCount,
    leadsCount,
    ticketsCount,
    errorRatePct,
    percentVal,
    latencyMs,
    hasUrgent,
    hasScaleUp,
    hasCutCost,
  };
}

/**
 * Bộ 7 Skill Riêng Có Chữ Ký & Cơ Chế Đặc Trưng cho 7 AI Agent của NOVA ENTERPRISE.
 * Kết hợp dữ liệu phiên từ EnterpriseStore + phân tích động tham số/điều kiện từ lệnh người dùng,
 * luôn gắn nhãn rõ [Demo Data / Mô phỏng].
 */
export const AGENT_SKILLS = {
  'nova-director': {
    id: 'skill-strategy-chessboard',
    name: '♟️ Bàn Cờ Chiến Lược & Cân Bằng Cán Cân',
    mechanism:
      'Phân tích 3 kịch bản (An toàn / Tốc chiến / Cân bằng) theo doanh thu, ngân sách, nhân sự và độ khẩn cấp từ lệnh người dùng.',
    actionPath: [[0.4, 0, -6.4], [0, 0, -4.2], [-2.25, 0, -1.95]],
    actionLookAt: [0, 0, -0.45],
    actionZoneId: 'kv9-meeting',
    execute(promptText = '') {
      const ov = enterpriseStore.getDirectorOverview();
      const s = enterpriseStore.state;
      const m = extractPromptMetrics(promptText);

      const revenue = m.revenueMillion ?? m.fallbackAmountMillion ?? ov.cashCollectedMillion;
      const cost = m.budgetMillion ?? ov.operatingCostMillion;
      const debt = m.debtMillion ?? ov.receivableDebtMillion;
      const staffTotal = m.headcount ?? NOVA_STAFF.length;
      const profit = revenue - cost;
      const marginPct = revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : '0.0';
      const costRatio = revenue > 0 ? (cost / revenue) * 100 : 100;
      const hasConflict = debt > 100 || ov.openTickets > 1 || costRatio >= 75 || m.hasUrgent;
      const inputNote = m.hasAnyParam ? ' · `[Tham số từ lệnh người dùng]`' : '';

      const recommended = m.hasCutCost || Number(marginPct) < 18
        ? 'Phương án 1 – 🛡️ An toàn'
        : m.hasScaleUp && Number(marginPct) >= 25
          ? 'Phương án 2 – 🚀 Tốc chiến'
          : 'Phương án 3 – ⚖️ Cân bằng';

      return {
        thoughtSteps: [
          `1. Quét bàn cờ điều hành${m.hasInput ? ` cho yêu cầu "${m.text.slice(0, 65)}"` : ''}: Thu ${revenue.toLocaleString('vi-VN')} tr · Chi ${cost.toLocaleString('vi-VN')} tr → Lãi ${profit.toLocaleString('vi-VN')} tr (biên ${marginPct}%).`,
          `2. Kiểm tra nguồn lực & điểm nghẽn: Nhân sự ${staffTotal} người · Công nợ ${debt.toLocaleString('vi-VN')} tr · Ticket CRM mở ${ov.openTickets}.`,
          `3. Cân bằng đánh đổi: Biên lợi nhuận ${marginPct}% (${costRatio.toFixed(1)}% chi/thu) quyết định dư địa tăng trưởng vs kiểm soát rủi ro.`,
          `4. Phát hiện xung đột: ${hasConflict ? 'CÓ áp lực chi phí/công nợ hoặc độ khẩn cao → Điều phối họp tại KV 9.' : 'Các chỉ số ở vùng cân bằng tốt.'}`,
          `5. Khuyến nghị nước đi tối ưu: ${recommended} [Demo Data / Mô phỏng].`,
        ],
        summaryText:
          `**[Skill: ♟️ Bàn Cờ Chiến Lược & Cân Bằng Cán Cân]** \`[Demo Data / Mô phỏng]\`${inputNote}\n` +
          `• **Thế trận tính toán:** Thu **${revenue.toLocaleString('vi-VN')} tr** · Chi **${cost.toLocaleString('vi-VN')} tr** · Lãi **${profit.toLocaleString('vi-VN')} tr** (Biên **${marginPct}%**) · Nhân sự **${staffTotal} người**.\n` +
          `• **Phương án 1 – 🛡️ An toàn:** Giữ trần chi phí <= ${(revenue * 0.65).toFixed(0)} tr, thu hồi công nợ (${debt.toLocaleString('vi-VN')} tr) và đóng ${ov.openTickets} ticket CRM.\n` +
          `• **Phương án 2 – 🚀 Tốc chiến:** Đẩy mạnh chốt ${m.ordersCount ?? s.orders.filter((o) => o.deliveryStatus !== 'Đã bàn giao').length} đơn ưu tiên, tái đầu tư ${(revenue * 0.15).toFixed(0)} tr cho tăng trưởng.\n` +
          `• **Phương án 3 – ⚖️ Cân bằng:** Triệu tập **KV 9** đồng bộ Sales–Finance–Tech giữ biên >= 25%.\n` +
          `→ **Khuyến nghị Director:** Chọn **${recommended}**.`,
      };
    },
  },

  'nova-sales': {
    id: 'skill-deal-thermometer',
    name: '🌡️ Máy Đo Nhiệt Độ Chốt Deal',
    mechanism:
      'Chấm điểm chốt đơn (❄️ Lạnh / 🌤️ Ấm / 🔥 Nóng / ⚡ Chốt ngay) dựa trên giá trị deal, số lượng đơn và điều kiện khách hàng nhập vào.',
    actionPath: [[-15.2, 0, 0.45], [-16.2, 0, -1.5]],
    actionLookAt: [-16.8, 0, -2.55],
    actionZoneId: 'kv3-sales',
    execute(promptText = '') {
      const s = enterpriseStore.state;
      const m = extractPromptMetrics(promptText);
      const pendingOrders = s.orders.filter((o) => o.deliveryStatus !== 'Đã bàn giao');
      const topOrder = pendingOrders[0] || s.orders[0];

      const dealCount = m.ordersCount ?? pendingOrders.length;
      const dealValue = m.dealMillion ?? m.revenueMillion ?? m.fallbackAmountMillion ?? topOrder.totalMillion;
      const closeProb = m.percentVal ?? (m.hasUrgent || dealValue >= 300 ? 86 : topOrder.paymentStatus === 'Đã thanh toán' ? 95 : 74);

      let tempLabel = '🌤️ ẤM (58°C)';
      if (closeProb >= 90 || topOrder.paymentStatus === 'Đã thanh toán') tempLabel = '⚡ CHỐT NGAY (95°C)';
      else if (closeProb >= 72 || dealCount >= 2) tempLabel = '🔥 NÓNG (82°C)';
      else if (closeProb < 45) tempLabel = '❄️ LẠNH (32°C)';

      const expectedRev = ((dealValue * closeProb) / 100).toFixed(1);
      const inputNote = m.hasAnyParam ? ' · `[Tính theo giá trị lệnh]`' : '';

      return {
        thoughtSteps: [
          `1. Quét pipeline: ${dealCount} đơn trọng tâm · Quy mô deal mục tiêu ${dealValue.toLocaleString('vi-VN')} tr VNĐ.`,
          `2. Đo xác suất chốt theo điều kiện lệnh: ${closeProb}% → Nhiệt độ ${tempLabel}.`,
          `3. Ước tính doanh thu kỳ vọng có trọng số: ${dealValue.toLocaleString('vi-VN')} × ${closeProb}% = ${expectedRev} tr VNĐ.`,
          `4. Rào cản chính: ${m.hasUrgent ? 'Yêu cầu tiến độ gấp từ khách hàng' : `Thanh toán (${topOrder.paymentStatus}) & Kho (${topOrder.warehouseStatus})`}.`,
          '5. Đề xuất bước chốt deal cụ thể [Demo Data / Mô phỏng].',
        ],
        summaryText:
          `**[Skill: 🌡️ Máy Đo Nhiệt Độ Chốt Deal]** \`[Demo Data / Mô phỏng]\`${inputNote}\n` +
          `• **Nhiệt kế chốt đơn:** **${tempLabel}** (Xác suất **${closeProb}%** · **${dealCount}** đơn mục tiêu).\n` +
          `• **Giá trị phân tích:** **${dealValue.toLocaleString('vi-VN')} tr VNĐ** → Doanh thu kỳ vọng **${expectedRev} tr VNĐ**.\n` +
          `• **Đối chiếu phiên (\`${topOrder.id}\`):** ${topOrder.customerName} · Thanh toán \`${topOrder.paymentStatus}\`.\n` +
          `• **Hành động chốt ngay:** ${closeProb >= 75 ? 'Khóa lịch ký trong 24h, phối hợp Finance xác nhận thanh toán & Kho KV 3 giữ tồn.' : 'Gửi demo giải pháp + tách gói thanh toán 2 đợt để nâng nhiệt độ deal.'}`,
      };
    },
  },

  'nova-crm': {
    id: 'skill-retention-doctor',
    name: '🩺 Bác Sĩ Tâm Lý Giữ Chân Khách Hàng',
    mechanism:
      'Chẩn đoán rủi ro rời bỏ theo số ticket, tỷ lệ khiếu nại và mức độ khẩn cấp từ lệnh để kê phác đồ CSKH tương ứng.',
    actionPath: [[-14.8, 0, -5.5], [-15.2, 0, -8.1]],
    actionLookAt: [-15.2, 0, -9.25],
    actionZoneId: 'kv4-crm',
    execute(promptText = '') {
      const s = enterpriseStore.state;
      const m = extractPromptMetrics(promptText);
      const openTickets = s.crmTickets.filter((t) => t.status !== 'Đã xử lý');
      const targetTk = openTickets[0] || s.crmTickets[0];

      const ticketLoad = m.ticketsCount ?? openTickets.length;
      const churnRiskPct = m.errorRatePct ?? m.percentVal ?? Math.min(85, 12 + ticketLoad * 14 + (m.hasUrgent ? 22 : 0));
      const riskLevel =
        churnRiskPct >= 50
          ? `🔴 BÁO ĐỘNG CAO (Rủi ro rời bỏ ${churnRiskPct}%)`
          : churnRiskPct >= 28 || ticketLoad >= 2
            ? `⚠️ NHẠY CẢM (Rủi ro ${churnRiskPct}%)`
            : `💚 ỔN ĐỊNH (Rủi ro thấp ${churnRiskPct}%)`;

      const slaMinutes = churnRiskPct >= 50 ? 10 : 30;
      const inputNote = m.hasAnyParam ? ' · `[Tính theo tình huống lệnh]`' : '';

      return {
        thoughtSteps: [
          `1. Khám hồ sơ CSKH: ${ticketLoad} ca phản hồi đang mở · Trạng thái ${m.hasUrgent ? 'KHẨN CẤP' : 'thông thường'}.`,
          `2. Định lượng chỉ số rủi ro rời bỏ: ${churnRiskPct}% (mốc cảnh báo >= 28%, báo động >= 50%).`,
          `3. Đối chiếu hồ sơ ${targetTk.id} (${targetTk.customer}): "${targetTk.issue}".`,
          `4. Kê phác đồ phản hồi trong ${slaMinutes} phút + kéo NOVA Technical kiểm tra nếu liên quan hệ thống.`,
          '5. Kết xuất thông điệp chăm sóc giữ chân [Demo Data / Mô phỏng].',
        ],
        summaryText:
          `**[Skill: 🩺 Bác Sĩ Tâm Lý Giữ Chân Khách Hàng]** \`[Demo Data / Mô phỏng]\`${inputNote}\n` +
          `• **Chẩn đoán mạch khách hàng:** **${riskLevel}** · **${ticketLoad} ca** cần xử lý.\n` +
          `• **Phác đồ phản hồi (SLA ${slaMinutes} phút):** Liên hệ trực tiếp trước ${slaMinutes}p, minh bạch nguyên nhân & tặng gói kiểm tra định kỳ.\n` +
          `• **Hồ sơ tham chiếu \`${targetTk.id}\`:** **${targetTk.customer}** — *"${targetTk.issue}"*.\n` +
          `• **Câu thoại gợi ý:** *"NOVA đã kích hoạt luồng xử lý ưu tiên trong ${slaMinutes} phút cho ${ticketLoad} yêu cầu của anh/chị và sẽ gửi báo cáo khắc phục ngay ạ."*`,
      };
    },
  },

  'nova-marketing': {
    id: 'skill-viral-lab',
    name: '💡 Xưởng Ý Tưởng Viral & Góc Nhìn Lạ',
    mechanism:
      'Tính CPL mục tiêu theo ngân sách & số Leads người dùng nhập, đồng thời tạo 3 góc tiếp cận truyền thông phù hợp.',
    actionPath: [[-15.6, 0, -11.7], [-11.2, 0, -13.2]],
    actionLookAt: [-17.8, 0, -15.25],
    actionZoneId: 'kv5-marketing',
    execute(promptText = '') {
      const s = enterpriseStore.state;
      const m = extractPromptMetrics(promptText);
      const baseLeads = s.campaigns.reduce((sum, c) => sum + c.leads, 0);
      const activeCamp = s.campaigns[0];

      const budget = m.budgetMillion ?? m.fallbackAmountMillion ?? 65;
      const targetLeads = m.leadsCount ?? (m.budgetMillion ? Math.round((budget * 1000000) / 145000) : baseLeads);
      const cplVnd = targetLeads > 0 ? Math.round((budget * 1000000) / targetLeads) : 0;
      const estDeals = Math.max(1, Math.round(targetLeads * 0.14));
      const inputNote = m.hasAnyParam ? ' · `[Tính theo ngân sách/Leads lệnh]`' : '';

      return {
        thoughtSteps: [
          `1. Nạp tham số chiến dịch: Ngân sách ${budget.toLocaleString('vi-VN')} tr VNĐ · Mục tiêu ${targetLeads} Leads.`,
          `2. Tính chi phí trên mỗi Lead (CPL) = ${cplVnd.toLocaleString('vi-VN')} VNĐ/Lead (ước đạt ~${estDeals} đơn chốt @ 14%).`,
          `3. Tham chiếu chiến dịch "${activeCamp.name}" (${activeCamp.channel}).`,
          '4. Chia tỷ trọng nội dung: 40% Kể chuyện · 35% Case Study số liệu · 25% Tình huống thực tế.',
          '5. Xuất 3 góc truyền thông bám đúng ngân sách [Demo Data / Mô phỏng].',
        ],
        summaryText:
          `**[Skill: 💡 Xưởng Ý Tưởng Viral & Góc Nhìn Lạ]** \`[Demo Data / Mô phỏng]\`${inputNote}\n` +
          `• **Bài toán hiệu suất:** Ngân sách **${budget.toLocaleString('vi-VN')} tr** → Mục tiêu **${targetLeads} Leads** (CPL **${cplVnd.toLocaleString('vi-VN')} đ** · Ước tính **~${estDeals} đơn**).\n` +
          `• **Góc 1 – 📖 Kể chuyện (${Math.round(budget * 0.4)} tr):** *"Một ngày tại tòa tháp 4 tầng gồm ${NOVA_STAFF.length} nhân sự + 7 AI Agent NOVA chốt đơn trong 6 bước"*.\n` +
          `• **Góc 2 – 📊 Số liệu Insight (${Math.round(budget * 0.35)} tr):** *"Tối ưu CPL còn ${cplVnd.toLocaleString('vi-VN')} đ & tự động đối soát Sales–Finance"*.\n` +
          `• **Góc 3 – 🎬 Tình huống (${Math.round(budget * 0.25)} tr):** *"Giải cứu đơn hàng khẩn giữa CRM – Tech – Sales trong 14 phút"*.`,
      };
    },
  },

  'nova-finance': {
    id: 'skill-budget-radar',
    name: '🚨 Máy Soi Ngân Sách & Còi Báo Động Chi Tiêu',
    mechanism:
      'Tính trực tiếp Thu – Chi – Lợi nhuận – Tỷ lệ Chi/Thu & bật đèn cảnh báo (🟢 / 🟡 / 🔴) theo con số người dùng nhập.',
    actionPath: [[14.6, 0, -11.7], [13.5, 0, -14.1]],
    actionLookAt: [13.5, 0, -15.25],
    actionZoneId: 'kv6-finance',
    execute(promptText = '') {
      const f = enterpriseStore.state.finance;
      const m = extractPromptMetrics(promptText);

      const revenue = m.revenueMillion ?? f.cashCollectedMillion;
      const cost = m.budgetMillion ?? (m.revenueMillion === null ? m.fallbackAmountMillion : null) ?? f.operatingCostMillion;
      const debt = m.debtMillion ?? f.receivableDebtMillion;
      const costRatio = revenue > 0 ? (cost / revenue) * 100 : 100;
      const profit = revenue - cost;
      const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

      let alarm = '🟢 AN TOÀN (Biên lợi nhuận khỏe)';
      if (costRatio >= 85 || profit < 0) alarm = '🔴 CÒI BÁO ĐỘNG ĐỎ (Vượt trần chi phí / Thâm hụt!)';
      else if (costRatio >= 68 || debt > 120) alarm = '🟡 CẢNH BÁO VÀNG (Chi phí sát trần hoặc công nợ cao)';

      const saveTarget = Math.max(0, Math.round(cost - revenue * 0.65));
      const inputNote = m.hasAnyParam ? ' · `[Tính theo số liệu lệnh]`' : '';

      return {
        thoughtSteps: [
          `1. Nạp sổ cái tính toán: Thu ${revenue.toLocaleString('vi-VN')} tr · Chi ${cost.toLocaleString('vi-VN')} tr · Công nợ ${debt.toLocaleString('vi-VN')} tr.`,
          `2. Tính Lợi nhuận gộp = ${profit.toLocaleString('vi-VN')} tr VNĐ (Biên ${margin.toFixed(1)}%).`,
          `3. Tính Tỷ lệ Chi/Thu = ${costRatio.toFixed(1)}% (ngưỡng vàng >= 68%, ngưỡng đỏ >= 85%).`,
          `4. Kết quả còi báo động: ${alarm}.`,
          `5. Đề xuất mức cắt giảm/thu hồi công nợ để đưa biên về >= 35% [Demo Data / Mô phỏng].`,
        ],
        summaryText:
          `**[Skill: 🚨 Máy Soi Ngân Sách & Còi Báo Động Chi Tiêu]** \`[Demo Data / Mô phỏng]\`${inputNote}\n` +
          `• **Còi báo động tài chính:** **${alarm}**\n` +
          `• **Bảng tính nhanh:** Thu **${revenue.toLocaleString('vi-VN')} tr** · Chi **${cost.toLocaleString('vi-VN')} tr** (**${costRatio.toFixed(1)}%**) · Lợi nhuận **${profit.toLocaleString('vi-VN')} tr** (Biên **${margin.toFixed(1)}%**).\n` +
          `• **Công nợ phải thu:** ${debt.toLocaleString('vi-VN')} tr VNĐ.\n` +
          `• **Khuyến nghị tối ưu:** ${saveTarget > 0 ? `Cần tối ưu giảm chi khoảng **${saveTarget.toLocaleString('vi-VN')} tr VNĐ** (về mức 65% doanh thu) và thu hồi ${debt.toLocaleString('vi-VN')} tr công nợ.` : `Duy trì kỷ luật ngân sách hiện tại và tiếp tục thu hồi ${debt.toLocaleString('vi-VN')} tr công nợ.`}`,
      };
    },
  },

  'nova-hr': {
    id: 'skill-team-health-radar',
    name: '💓 Radar Sức Khỏe Đội Ngũ & Onboarding',
    mechanism:
      'Tính quỹ lương bình quân, hệ số tải trên đầu người và điểm sức khỏe đội ngũ khi quy mô nhân sự hoặc số tuyển mới thay đổi.',
    actionPath: [[13.8, 0, -5.5], [13.6, 0, -8.1]],
    actionLookAt: [13.6, 0, -9.25],
    actionZoneId: 'kv7-hr',
    execute(promptText = '') {
      const s = enterpriseStore.state;
      const m = extractPromptMetrics(promptText);
      const baseAvgSalary = s.employees.reduce((sum, e) => sum + e.salaryMillion, 0) / Math.max(1, s.employees.length);

      const staffCount = m.headcount ?? NOVA_STAFF.length;
      const newHires = m.newHires ?? s.employees.filter((e) => e.attendance === 'Onboarding').length;
      const estPayroll = Math.round(staffCount * baseAvgSalary);
      const pendingWorkload =
        (m.ordersCount ?? s.orders.filter((o) => o.deliveryStatus !== 'Đã bàn giao').length) +
        (m.ticketsCount ?? s.crmTickets.filter((t) => t.status !== 'Đã xử lý').length);
      const loadPerPerson = (pendingWorkload / Math.max(1, staffCount)).toFixed(2);
      const healthScore = Math.max(60, Math.min(98, Math.round(95 - newHires * 2 - pendingWorkload * 1.2 + (staffCount >= 28 ? 2 : -5))));
      const inputNote = m.hasAnyParam ? ' · `[Tính theo quy mô nhân sự lệnh]`' : '';

      return {
        thoughtSteps: [
          `1. Quét quy mô nhân sự: ${staffCount} người (trong đó ${newHires} nhân sự Onboarding).`,
          `2. Ước tính quỹ lương chuẩn hóa (@ ~${baseAvgSalary.toFixed(1)} tr/người): ${estPayroll.toLocaleString('vi-VN')} tr VNĐ/tháng.`,
          `3. Đánh giá mật độ tải việc: ${pendingWorkload} tác vụ mở (~${loadPerPerson} việc/người).`,
          `4. Chấm điểm sức khỏe đội ngũ: ${healthScore}/100 điểm.`,
          '5. Đề xuất kế hoạch phân ca & ghép buddy Onboarding [Demo Data / Mô phỏng].',
        ],
        summaryText:
          `**[Skill: 💓 Radar Sức Khỏe Đội Ngũ & Onboarding]** \`[Demo Data / Mô phỏng]\`${inputNote}\n` +
          `• **Điểm sức khỏe đội ngũ:** **${healthScore}/100** · Quy mô **${staffCount} nhân sự** (${newHires} người đang Onboarding).\n` +
          `• **Quỹ lương dự toán:** **${estPayroll.toLocaleString('vi-VN')} tr VNĐ/tháng** (TB ${baseAvgSalary.toFixed(1)} tr/người) · Tải việc: ${pendingWorkload} tác vụ (${loadPerPerson}/người).\n` +
          `• **Hành động HR:** ${newHires > 0 ? `Bố trí ${newHires} mentor 1-1 tại KV 7 & phân bổ lộ trình 14 ngày` : 'Duy trì nhịp làm việc ổn định'} · Bổ sung trực chéo khối có tải cao.`,
      };
    },
  },

  'nova-technical': {
    id: 'skill-auto-scanner',
    name: '🔍 Trạm Quét Lỗi & Tự Động Hóa',
    mechanism:
      'Đánh giá mức độ nghiêm trọng từ tỷ lệ lỗi (%), độ trễ (ms) hoặc số sự cố người dùng nhập để xuất checklist khắc phục.',
    actionPath: [[13.2, 0, 0.75], [18.1, 0, -0.35]],
    actionLookAt: [19.9, 0, -0.35],
    actionZoneId: 'kv8-technical',
    execute(promptText = '') {
      const s = enterpriseStore.state;
      const m = extractPromptMetrics(promptText);
      const latestLog = s.techLogs[0];
      const uninspected = m.ordersCount ?? s.orders.filter((o) => o.techCheckStatus !== 'Đạt chuẩn kỹ thuật').length;

      const errRate = m.errorRatePct ?? (m.hasUrgent ? 4.5 : 0.4);
      const latency = m.latencyMs ?? (m.hasUrgent ? 240 : 42);
      const severity =
        errRate >= 3 || latency >= 180
          ? `🔴 NGUY CƠ CAO (Lỗi ${errRate}% · Latency ${latency}ms)`
          : errRate >= 1 || latency >= 100
            ? `🟡 CẦN TỐI ƯU (Lỗi ${errRate}% · Latency ${latency}ms)`
            : `🟢 HỆ THỐNG ỔN ĐỊNH (Lỗi ${errRate}% · Latency ${latency}ms)`;
      const inputNote = m.hasAnyParam ? ' · `[Chẩn đoán theo thông số lệnh]`' : '';

      return {
        thoughtSteps: [
          `1. Quét hạ tầng 3 Server Rack KV 8 & ${s.techLogs.length} log gần nhất [Demo Data / Mô phỏng].`,
          `2. Đọc chỉ số vận hành: Tỷ lệ lỗi = ${errRate}% · Độ trễ API = ${latency}ms · Đơn chờ QA = ${uninspected}.`,
          `3. Phân loại mức độ: ${severity}.`,
          '4. Khoanh vùng điểm nghẽn (API Gateway / Webhook Kho KV 3 → KV 8 / Timeout DB).',
          '5. Kết xuất checklist xử lý & tự động hóa 4 bước.',
        ],
        summaryText:
          `**[Skill: 🔍 Trạm Quét Lỗi & Tự Động Hóa]** \`[Demo Data / Mô phỏng]\`${inputNote}\n` +
          `• **Trạng thái chẩn đoán:** **${severity}** · Đơn chờ Tech QA: **${uninspected}** (Log mới nhất: \`${latestLog?.status || 'Ổn định'}\`).\n` +
          `• **Checklist thực thi:** [${errRate < 1 ? '✓' : ' '}] Kiểm tra Error Log Rack #1–#3 · [${latency < 120 ? '✓' : ' '}] Tối ưu Query/Cache (<120ms) · [ ] Bật Webhook Auto-QA KV 3 → KV 8 · [ ] Bật cảnh báo tự động khi lỗi >1%.`,
      };
    },
  },
};
