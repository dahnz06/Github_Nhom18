/**
 * Bộ dữ liệu nghiệp vụ mẫu có cấu trúc thống nhất giữa 7 phòng ban của NOVA ENTERPRISE.
 * Phục vụ trình diễn môn "Hội nhập & Quản trị phần mềm doanh nghiệp".
 * Lưu ý: Toàn bộ số liệu là Dữ liệu mô phỏng nghiệp vụ (Demo Data).
 */
export const ENTERPRISE_DEMO_DATA = {
  sourceLabel: 'Dữ liệu mô phỏng nghiệp vụ (Demo Data) — Kỳ báo cáo tháng hiện tại',
  period: 'Tháng hiện tại (30 ngày vận hành)',
  sales: {
    totalOrders: 148,
    revenueBillionVND: 3.42,
    avgOrderMillionVND: 23.1,
    winRatePercent: 31.4,
    pendingQuotes: 22,
    b2bWinRatePercent: 36.0,
    onlineWinRatePercent: 26.0,
  },
  marketing: {
    newLeads: 420,
    budgetMillionVND: 180,
    cplVND: 428000,
    leadToOrderPercent: 35.2,
    topChannel: 'B2B Content & Search Ads',
  },
  crm: {
    totalTickets: 120,
    resolvedOnSla: 111,
    pendingSlaBreach: 9,
    csatScore: 4.6,
    retentionRatePercent: 68.0,
  },
  finance: {
    recognizedRevenueBillionVND: 3.42,
    operatingCostBillionVND: 2.18,
    grossProfitBillionVND: 1.24,
    grossMarginPercent: 36.2,
    costVariancePercent: 6.5,
  },
  hr: {
    headcount: 64,
    newHires: 3,
    resigned: 1,
    attendanceRatePercent: 97.8,
    payrollMillionVND: 890,
    openPositions: 2,
  },
  technical: {
    uptimePercent: 99.92,
    avgApiLatencyMs: 42,
    integratedModules: ['NOVA Sales', 'NOVA CRM', 'NOVA Finance', 'NOVA HR'],
    activeServers: 2,
  },
};
