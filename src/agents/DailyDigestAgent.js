import { AGENT_STATUS } from '../config/agents.js';
import { NOVA_STAFF } from '../config/staff.js';
import { enterpriseStore } from '../state/EnterpriseStore.js';

export const NOVA_DAILY_DIGEST_META = {
  id: 'nova-daily-digest',
  name: 'NOVA Daily Digest',
  shortName: 'Daily Digest',
  roleTitle: 'AI Tổng Hợp Công Việc Trong Ngày',
  skillName: '📰 Tổng Hợp Cuối Ngày & Phát Sóng Zalo',
};

function getVietnamDateStrings() {
  const now = new Date();
  try {
    const dateStr = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(now);
    const timeStr = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(now);
    return { dateStr, timeStr };
  } catch {
    return {
      dateStr: now.toLocaleDateString('vi-VN'),
      timeStr: now.toLocaleTimeString('vi-VN'),
    };
  }
}

function getLatestAgentNote(agent, fallbackText) {
  if (Array.isArray(agent?.taskHistory) && agent.taskHistory.length > 0) {
    return `${agent.taskHistory[0].text} (${agent.taskHistory[0].time})`;
  }
  if (
    agent?.currentTask &&
    agent.currentTask !== 'Trực điều phối hệ thống' &&
    agent.currentTask !== 'Trực tại bàn làm việc'
  ) {
    return agent.currentTask;
  }
  return fallbackText;
}

/**
 * Thu thập nhật ký phiên, trạng thái 7 AI Agent và số liệu EnterpriseStore
 * để tạo bản tổng hợp cuối ngày gọn gàng cho giao diện web & tin nhắn Zalo điện thoại.
 */
export function collectDailyDigest({ agentRenderer, taskRouter }) {
  const { dateStr, timeStr } = getVietnamDateStrings();
  const agents = agentRenderer ? agentRenderer.getAllAgentStates() : [];
  const byId = new Map(agents.map((a) => [a.id, a]));
  const ov = enterpriseStore.getDirectorOverview();
  const s = enterpriseStore.state;
  const sessionLogs = (taskRouter?.sessionLogs || []).filter(
    (l) => l.tag !== 'Di chuyển' && l.tag !== 'Zalo' && l.tag !== 'Daily Digest'
  );

  // Thống kê tác vụ trong ngày
  const agentHistoryCount = agents.reduce((sum, a) => sum + (a.taskHistory?.length || 0), 0);
  const totalTasks = Math.max(sessionLogs.length, agentHistoryCount, ov.totalOrders + s.crmTickets.length);
  const activeCount = agents.filter(
    (a) => a.status === AGENT_STATUS.PROCESSING || a.status === AGENT_STATUS.COORDINATING
  ).length;
  const pendingOrders = s.orders.filter((o) => o.deliveryStatus !== 'Đã bàn giao').length;
  const uninspectedOrders = s.orders.filter((o) => o.techCheckStatus !== 'Đạt chuẩn kỹ thuật').length;
  const completedCount = Math.max(0, totalTasks - activeCount - pendingOrders - ov.openTickets);

  const f = s.finance;
  const profitMillion = f.cashCollectedMillion - f.operatingCostMillion;
  const costRatio = f.cashCollectedMillion > 0 ? (f.operatingCostMillion / f.cashCollectedMillion) * 100 : 0;
  const onboardingCount = s.employees.filter((e) => e.attendance === 'Onboarding').length;

  const deptHighlights = [
    {
      label: 'Director',
      line: getLatestAgentNote(
        byId.get('nova-director'),
        `Điều hành ${NOVA_STAFF.length} nhân sự · ${ov.deliveredOrders}/${ov.totalOrders} đơn bàn giao`
      ),
    },
    {
      label: 'Sales',
      line: getLatestAgentNote(
        byId.get('nova-sales'),
        `${ov.totalOrders} đơn hàng (${pendingOrders} đang xử lý)`
      ),
    },
    {
      label: 'CRM',
      line: getLatestAgentNote(
        byId.get('nova-crm'),
        `${ov.openTickets} ticket đang mở / ${s.crmTickets.length} tổng ticket`
      ),
    },
    {
      label: 'Marketing',
      line: getLatestAgentNote(
        byId.get('nova-marketing'),
        `${s.campaigns.length} chiến dịch đang chạy · ${ov.totalLeads} Leads`
      ),
    },
    {
      label: 'Finance',
      line: getLatestAgentNote(
        byId.get('nova-finance'),
        `Thu ${f.cashCollectedMillion.toLocaleString('vi-VN')} tr · Chi ${f.operatingCostMillion.toLocaleString('vi-VN')} tr (Lãi ${profitMillion.toLocaleString('vi-VN')} tr)`
      ),
    },
    {
      label: 'HR',
      line: getLatestAgentNote(
        byId.get('nova-hr'),
        `${NOVA_STAFF.length} nhân sự trực đủ 10 KV · ${onboardingCount} đang Onboarding`
      ),
    },
    {
      label: 'Technical',
      line: getLatestAgentNote(
        byId.get('nova-technical'),
        `Server KV 8 ổn định · ${uninspectedOrders} đơn chờ kiểm định QA`
      ),
    },
  ];

  // Cảnh báo & việc ưu tiên ngày mai
  const priorities = [];
  if (pendingOrders > 0) {
    priorities.push(`Hoàn tất quy trình bàn giao ${pendingOrders} đơn hàng đang chờ.`);
  }
  if (ov.openTickets > 0) {
    priorities.push(`Đóng dứt điểm ${ov.openTickets} ticket CRM để giữ SLA khách hàng.`);
  }
  if (f.receivableDebtMillion > 100 || costRatio >= 68) {
    priorities.push(
      `Theo dõi công nợ (${f.receivableDebtMillion.toLocaleString('vi-VN')} tr) & tỷ lệ Chi/Thu (${costRatio.toFixed(1)}%).`
    );
  }
  if (uninspectedOrders > 0) {
    priorities.push(`Kỹ thuật KV 8 kiểm định ${uninspectedOrders} đơn trước khi xuất bàn giao.`);
  }
  if (priorities.length === 0) {
    priorities.push('Hệ thống và các phòng ban vận hành ổn định, tiếp tục KPI tuần tới.');
  }

  const reportTitle = `BÁO CÁO TỔNG HỢP CÔNG VIỆC NGÀY ${dateStr}`;

  const zaloContent = [
    `[NOVA ENTERPRISE] ${reportTitle}`,
    `1. TỔNG QUAN TIẾN ĐỘ (${timeStr}):`,
    `- Tác vụ ghi nhận: ${totalTasks} | Hoàn thành: ${completedCount} | Đang xử lý: ${activeCount + pendingOrders}`,
    `- Đơn hàng: ${ov.deliveredOrders}/${ov.totalOrders} đã bàn giao | Ticket mở: ${ov.openTickets}`,
    '',
    '2. ĐIỂM NHẤN 7 PHÒNG BAN:',
    ...deptHighlights.map((d) => `- ${d.label}: ${d.line}`),
    '',
    '3. ƯU TIÊN NGÀY MAI & CẢNH BÁO:',
    ...priorities.map((p) => `- ${p}`),
  ].join('\n');

  const previewMarkdown =
    `**[NOVA ENTERPRISE] ${reportTitle}** \`[Demo Data / Mô phỏng]\`\n` +
    `• **Tổng quan tiến độ:** **${totalTasks}** tác vụ · **${completedCount}** hoàn thành · **${activeCount + pendingOrders}** đang xử lý/tồn đọng.\n` +
    deptHighlights.map((d) => `• **${d.label}:** ${d.line}`).join('\n') +
    `\n• **Ưu tiên ngày mai:** ${priorities.join(' ')}`;

  const thoughtSteps = [
    `1. Quét nhật ký hoạt động ngày ${dateStr} của 7 AI Agent (${sessionLogs.length} bản ghi phiên).`,
    `2. Tổng hợp tiến độ: ${totalTasks} tác vụ (${completedCount} hoàn thành, ${activeCount + pendingOrders} đang xử lý/chờ giao).`,
    '3. Rút gọn điểm nhấn 1 dòng/phòng ban cho Director, Sales, CRM, Marketing, Finance, HR, Technical.',
    `4. Phát hiện ${priorities.length} đầu việc ưu tiên/cảnh báo cho ngày làm việc tiếp theo.`,
    '5. Chuẩn hóa bản tin ngắn gọn dễ đọc trên điện thoại Zalo và gắn nhãn [Demo Data / Mô phỏng].',
  ];

  return {
    dateStr,
    timeStr,
    reportTitle,
    zaloContent,
    previewMarkdown,
    thoughtSteps,
    stats: { totalTasks, completedCount, activeCount, pendingOrders },
  };
}
