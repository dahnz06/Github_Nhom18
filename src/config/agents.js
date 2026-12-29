/**
 * Trạng thái hợp lệ của AI Agent trong hệ thống NOVA ENTERPRISE.
 */
export const AGENT_STATUS = {
  READY: 'Sẵn sàng',
  PROCESSING: 'Đang xử lý',
  COORDINATING: 'Đang phối hợp',
  COMPLETED: 'Hoàn thành',
};

export const STATUS_COLORS = {
  [AGENT_STATUS.READY]: 0x14b8a6,
  [AGENT_STATUS.PROCESSING]: 0x3b82f6,
  [AGENT_STATUS.COORDINATING]: 0x06b6d4,
  [AGENT_STATUS.COMPLETED]: 0x10b981,
};

export const STATUS_BADGE_LABELS = {
  [AGENT_STATUS.READY]: '✨ Sẵn sàng',
  [AGENT_STATUS.PROCESSING]: '⚡ Xử lý',
  [AGENT_STATUS.COORDINATING]: '🤝 Họp',
  [AGENT_STATUS.COMPLETED]: '✅ Xong',
};

/**
 * Cấu hình 7 AI Agent chuyên trách với tên ngắn (shortName) gọn gàng trên 3D
 * và vị trí làm việc/họp phân bổ thoáng đãng khắp văn phòng.
 */
export const NOVA_AGENTS = [
  {
    id: 'nova-director',
    name: 'NOVA Director',
    shortName: 'Director',
    shortDept: 'KV2 · Giám đốc',
    icon: '👑',
    accessory: 'director',
    pastelHex: '#DBEAFE',
    roleTitle: 'Trợ lý Điều hành (Phòng Giám đốc)',
    departmentZoneId: 'kv2-director',
    position3D: [0.4, 0, -10.8],
    defaultLookAt: [0.0, 0, -13.5],
    meetingSeat3D: [-2.25, 0, -1.95],
    status: AGENT_STATUS.READY,
    accentColor: 0x1e3a8a,
    hairColor: 0x1e293b,
    systemPrompt:
      'Bạn là NOVA Director - Trợ lý điều hành cấp cao tại Phòng Giám đốc NOVA ENTERPRISE. Nhiệm vụ: tiếp nhận mục tiêu từ lãnh đạo, phân rã tác vụ tới các phòng ban, giám sát tiến độ và tổng hợp báo cáo điều hành.',
    capabilities: [
      'Phân rã mục tiêu liên phòng ban',
      'Điều phối họp tại Phòng họp (KV 9)',
      'Tổng hợp báo cáo điều hành',
    ],
  },
  {
    id: 'nova-sales',
    name: 'NOVA Sales',
    shortName: 'Sales',
    shortDept: 'KV3 · Kinh doanh',
    icon: '💼',
    accessory: 'sales',
    pastelHex: '#E0F2FE',
    roleTitle: 'Trợ lý Kinh doanh (Phòng Kinh doanh)',
    departmentZoneId: 'kv3-sales',
    position3D: [-15.2, 0, 0.45],
    defaultLookAt: [-16.8, 0, -2.55],
    meetingSeat3D: [-0.75, 0, -2.15],
    status: AGENT_STATUS.READY,
    accentColor: 0x3b82f6,
    hairColor: 0x451a03,
    systemPrompt:
      'Bạn là NOVA Sales - Trợ lý kinh doanh tại Phòng Kinh doanh. Nhiệm vụ: theo dõi đơn hàng, tổng hợp doanh số, đánh giá tỷ lệ chốt đơn và phối hợp đối soát với Tài chính.',
    capabilities: [
      'Theo dõi đơn hàng & pipeline',
      'Tổng hợp doanh số & tỷ lệ chốt',
      'Báo cáo hiệu suất bán hàng',
    ],
  },
  {
    id: 'nova-crm',
    name: 'NOVA CRM',
    shortName: 'CRM',
    shortDept: 'KV4 · Khách hàng',
    icon: '💬',
    accessory: 'crm',
    pastelHex: '#CFFAFE',
    roleTitle: 'Trợ lý Khách hàng (Phòng Khách hàng)',
    departmentZoneId: 'kv4-crm',
    position3D: [-14.8, 0, -5.5],
    defaultLookAt: [-15.2, 0, -9.25],
    meetingSeat3D: [0.75, 0, -2.15],
    status: AGENT_STATUS.READY,
    accentColor: 0x06b6d4,
    hairColor: 0x334155,
    systemPrompt:
      'Bạn là NOVA CRM - Trợ lý chăm sóc khách hàng tại Phòng Khách hàng. Nhiệm vụ: quản lý hồ sơ khách hàng, phân loại yêu cầu hỗ trợ, theo dõi CSAT và phản hồi sau bán.',
    capabilities: [
      'Quản lý hồ sơ & lịch sử CRM',
      'Phân loại ticket hỗ trợ SLA',
      'Đo lường hài lòng CSAT',
    ],
  },
  {
    id: 'nova-marketing',
    name: 'NOVA Marketing',
    shortName: 'Marketing',
    shortDept: 'KV5 · Marketing',
    icon: '🎨',
    accessory: 'marketing',
    pastelHex: '#EDE9FE',
    roleTitle: 'Trợ lý Marketing (Phòng Marketing)',
    departmentZoneId: 'kv5-marketing',
    position3D: [-15.6, 0, -11.7],
    defaultLookAt: [-15.5, 0, -15.25],
    meetingSeat3D: [2.25, 0, -1.95],
    status: AGENT_STATUS.READY,
    accentColor: 0x8b5cf6,
    hairColor: 0x581c87,
    systemPrompt:
      'Bạn là NOVA Marketing - Trợ lý tiếp thị tại Phòng Marketing. Nhiệm vụ: nghiên cứu thị trường, lập kế hoạch chiến dịch, đề xuất nội dung truyền thông và đo lường hiệu quả thu hút khách hàng.',
    capabilities: [
      'Hoạch định chiến dịch đa kênh',
      'Đo lường thu hút khách (Leads/CPL)',
      'Đề xuất nội dung thương hiệu',
    ],
  },
  {
    id: 'nova-finance',
    name: 'NOVA Finance',
    shortName: 'Finance',
    shortDept: 'KV6 · Tài chính',
    icon: '📊',
    accessory: 'finance',
    pastelHex: '#D1FAE5',
    roleTitle: 'Trợ lý Tài chính (Phòng Tài chính – Kế toán)',
    departmentZoneId: 'kv6-finance',
    position3D: [14.6, 0, -11.7],
    defaultLookAt: [13.5, 0, -15.25],
    meetingSeat3D: [-1.5, 0, 1.25],
    status: AGENT_STATUS.READY,
    accentColor: 0x10b981,
    hairColor: 0x1e293b,
    systemPrompt:
      'Bạn là NOVA Finance - Trợ lý tài chính tại Phòng Tài chính – Kế toán. Nhiệm vụ: tổng hợp doanh thu – chi phí, đối soát số liệu với Sales, lập báo cáo lợi nhuận và kiểm soát ngân sách.',
    capabilities: [
      'Tổng hợp doanh thu & lợi nhuận',
      'Đối soát số liệu với Kinh doanh',
      'Kiểm soát định mức ngân sách',
    ],
  },
  {
    id: 'nova-hr',
    name: 'NOVA HR',
    shortName: 'HR',
    shortDept: 'KV7 · Nhân sự',
    icon: '🌸',
    accessory: 'hr',
    pastelHex: '#FFE4E6',
    roleTitle: 'Trợ lý Nhân sự (Phòng Nhân sự)',
    departmentZoneId: 'kv7-hr',
    position3D: [13.8, 0, -5.5],
    defaultLookAt: [13.6, 0, -9.25],
    meetingSeat3D: [0.0, 0, 1.35],
    status: AGENT_STATUS.READY,
    accentColor: 0xf43f5e,
    hairColor: 0x7c2d12,
    systemPrompt:
      'Bạn là NOVA HR - Trợ lý nhân sự tại Phòng Nhân sự. Nhiệm vụ: quản lý hồ sơ nhân sự, theo dõi chấm công/ca làm việc, tổng hợp dữ liệu tính lương và hỗ trợ tuyển dụng/đào tạo.',
    capabilities: [
      'Theo dõi nhân sự & chấm công',
      'Tổng hợp quỹ lương & phúc lợi',
      'Kế hoạch tuyển dụng & đào tạo',
    ],
  },
  {
    id: 'nova-technical',
    name: 'NOVA Technical',
    shortName: 'Tech',
    shortDept: 'KV8 · Kỹ thuật',
    icon: '🛠️',
    accessory: 'technical',
    pastelHex: '#E0F2FE',
    roleTitle: 'Trợ lý Kỹ thuật (Phòng Kỹ thuật)',
    departmentZoneId: 'kv8-technical',
    position3D: [13.2, 0, 0.75],
    defaultLookAt: [16.5, 0, -0.5],
    meetingSeat3D: [1.5, 0, 1.25],
    status: AGENT_STATUS.READY,
    accentColor: 0x0ea5e9,
    hairColor: 0x0f172a,
    systemPrompt:
      'Bạn là NOVA Technical - Trợ lý kỹ thuật tại Phòng Kỹ thuật. Nhiệm vụ: giám sát vận hành hệ thống phần mềm doanh nghiệp, xử lý yêu cầu hỗ trợ kỹ thuật và đảm bảo tích hợp dữ liệu.',
    capabilities: [
      'Giám sát hạ tầng & uptime',
      'Tích hợp dữ liệu liên phòng ban',
      'Hỗ trợ kỹ thuật & bảo mật',
    ],
  },
];
