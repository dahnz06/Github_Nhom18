import { ENTERPRISE_DEMO_DATA } from '../config/enterpriseDemoData.js';

const d = ENTERPRISE_DEMO_DATA;

/**
 * Định nghĩa 4 Workflow phối hợp liên phòng ban chuẩn của NOVA ENTERPRISE.
 * Mỗi bước (Step 1 -> Step N) bao gồm:
 * - Agent thực thi, Agent nhận kết quả, khu vực 3D mục tiêu & lộ trình di chuyển (waypoints)
 * - Chuỗi suy luận logic 5 bước (thoughtSteps) đúng chuyên môn phòng ban
 * - Báo cáo đầu ra có cấu trúc, gắn nhãn rõ [Demo Data / Mô phỏng]
 */
export const ENTERPRISE_WORKFLOWS = [
  {
    id: 'wf0-order-fulfillment',
    shortLabel: '0. Xử lý Đơn hàng (6 bước)',
    title: 'Workflow Thực thi 6 bước: Sales → CRM → Finance → Kho → Tech → Sales',
    subtitle: 'Sales nhận đơn → CRM xác minh → Finance thu tiền → Kho xuất hàng → Tech kiểm tra → Sales bàn giao',
    isLiveOrderFlow: true,
    participants: ['nova-sales', 'nova-crm', 'nova-finance', 'nova-technical', 'nova-director'],
    steps: [],
  },
  {
    id: 'wf1-monthly-report',
    shortLabel: '1. Báo cáo Tháng',
    title: 'Workflow 1: Báo cáo Vận hành & Tài chính Tháng',
    subtitle: 'Director → Sales + Finance + HR → Họp tại KV 9 → Tổng hợp',
    gatherAtMeetingRoom: true,
    participants: ['nova-director', 'nova-sales', 'nova-finance', 'nova-hr'],
    steps: [
      {
        stepIndex: 1,
        agentId: 'nova-director',
        receiver: 'NOVA Sales · NOVA Finance · NOVA HR',
        zoneId: 'kv9-meeting',
        moveToMeeting: true,
        taskLabel: 'Step 1/5: Phân rã mục tiêu & triệu tập họp KV 9',
        thoughtSteps: [
          'Step 1.1 – Xác định mục tiêu: Lập báo cáo tổng hợp Vận hành, Kinh doanh, Tài chính & Nhân sự kỳ tháng.',
          'Step 1.2 – Kiểm tra nguồn dữ liệu: Kích hoạt chuẩn đối soát chéo [Demo Data / Mô phỏng] cho 3 phòng ban trọng tâm.',
          'Step 1.3 – Phân rã đầu việc: Giao Sales báo cáo đơn hàng/doanh số; Finance đối soát thu-chi/lợi nhuận; HR báo cáo biến động nhân sự/quỹ lương.',
          'Step 1.4 – Điều phối không gian 3D: Triệu tập các Trưởng bộ phận di chuyển theo hành lang về Phòng Họp (KV 9).',
          'Step 1.5 – Thiết lập tiêu chí nghiệm thu: Số liệu doanh thu Sales phải khớp 100% với sổ hạch toán Finance.',
        ],
        outputText:
          '**[Step 1/5 · NOVA Director — Phát lệnh & Triệu tập họp KV 9]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã phân rã yêu cầu báo cáo tháng cho **NOVA Sales**, **NOVA Finance** và **NOVA HR**.\n' +
          '• Các Agent đang di chuyển về **Phòng Họp Trung Tâm (KV 9)** để báo cáo và đối soát trực tiếp.',
      },
      {
        stepIndex: 2,
        agentId: 'nova-sales',
        receiver: 'NOVA Director',
        beamTo: 'nova-director',
        zoneId: 'kv9-meeting',
        taskLabel: 'Step 2/5: Báo cáo đơn hàng & doanh số bán hàng',
        thoughtSteps: [
          'Step 2.1 – Xác định phạm vi Sales: Tổng hợp toàn bộ đơn hàng chốt và pipeline báo giá trong 30 ngày.',
          `Step 2.2 – Nạp dữ liệu mô phỏng: Ghi nhận ${d.sales.totalOrders} đơn hàng thành công [Demo Data / Mô phỏng].`,
          `Step 2.3 – Tính toán hiệu suất: Tổng doanh số = ${d.sales.revenueBillionVND} tỷ VNĐ (đơn TB ${d.sales.avgOrderMillionVND} tr); Win Rate đạt ${d.sales.winRatePercent}%.`,
          `Step 2.4 – Đánh giá rủi ro: Còn ${d.sales.pendingQuotes} báo giá B2B đang chờ khách hàng phê duyệt cuối kỳ.`,
          'Step 2.5 – Bàn giao đối soát: Chuyển số liệu doanh số 3,42 tỷ VNĐ sang NOVA Finance để khớp sổ kế toán.',
        ],
        outputText:
          '**[Step 2/5 · NOVA Sales — Kết quả Kinh doanh]** `[Demo Data / Mô phỏng]`\n' +
          `• **Đơn hàng & Doanh số:** ${d.sales.totalOrders} đơn chốt · **${d.sales.revenueBillionVND} tỷ VNĐ** (Win Rate ${d.sales.winRatePercent}%).\n` +
          `• **Pipeline tồn:** ${d.sales.pendingQuotes} báo giá đang theo dõi chốt đơn tuần tới.`,
      },
      {
        stepIndex: 3,
        agentId: 'nova-finance',
        receiver: 'NOVA Director',
        beamTo: 'nova-director',
        zoneId: 'kv9-meeting',
        taskLabel: 'Step 3/5: Đối soát doanh thu, chi phí & biên lợi nhuận',
        thoughtSteps: [
          'Step 3.1 – Xác định phạm vi Finance: Đối soát doanh thu thực tế với Sales và kiểm tra tổng chi phí vận hành.',
          `Step 3.2 – Khớp dữ liệu mô phỏng: Doanh thu ghi nhận ${d.finance.recognizedRevenueBillionVND} tỷ VNĐ (khớp 100% với Sales) [Demo Data / Mô phỏng].`,
          `Step 3.3 – Hạch toán chi phí: Tổng chi phí ${d.finance.operatingCostBillionVND} tỷ VNĐ → Lợi nhuận gộp đạt ${d.finance.grossProfitBillionVND} tỷ VNĐ (biên ${d.finance.grossMarginPercent}%).`,
          `Step 3.4 – Cảnh báo ngân sách: Chi phí vận hành biến động +${d.finance.costVariancePercent}% so với định mức đầu tháng.`,
          'Step 3.5 – Chuyển đối chiếu HR: Kiểm tra tỷ trọng quỹ lương nhân sự trong cơ cấu chi phí vận hành.',
        ],
        outputText:
          '**[Step 3/5 · NOVA Finance — Đối soát Tài chính]** `[Demo Data / Mô phỏng]`\n' +
          `• **Thu – Chi – Lợi nhuận:** Thu ${d.finance.recognizedRevenueBillionVND} tỷ · Chi ${d.finance.operatingCostBillionVND} tỷ · **Lợi nhuận gộp ${d.finance.grossProfitBillionVND} tỷ VNĐ** (biên ${d.finance.grossMarginPercent}%).\n` +
          `• **Kiểm soát định mức:** Chi phí tăng nhẹ +${d.finance.costVariancePercent}%, vẫn giữ biên lợi nhuận an toàn >35%.`,
      },
      {
        stepIndex: 4,
        agentId: 'nova-hr',
        receiver: 'NOVA Director',
        beamTo: 'nova-director',
        zoneId: 'kv9-meeting',
        taskLabel: 'Step 4/5: Báo cáo nhân sự, chuyên cần & quỹ lương',
        thoughtSteps: [
          'Step 4.1 – Xác định phạm vi HR: Tổng hợp biến động nhân sự, tỷ lệ chấm công và tổng quỹ lương tháng.',
          `Step 4.2 – Nạp dữ liệu mô phỏng: Tổng biên chế ${d.hr.headcount} nhân sự (+${d.hr.newHires} mới, -${d.hr.resigned} nghỉ) [Demo Data / Mô phỏng].`,
          `Step 4.3 – Phân tích vận hành: Tỷ lệ chuyên cần đạt ${d.hr.attendanceRatePercent}%; tổng quỹ lương ${d.hr.payrollMillionVND} triệu VNĐ (~26% doanh thu).`,
          `Step 4.4 – Nhận diện thiếu hụt: Đang cần tuyển bổ sung ${d.hr.openPositions} vị trí chuyên môn cho Sales & Technical.`,
          'Step 4.5 – Trình Director: Đề xuất phê duyệt kế hoạch Onboarding nhân sự mới tuần kế tiếp.',
        ],
        outputText:
          '**[Step 4/5 · NOVA HR — Báo cáo Nguồn nhân lực]** `[Demo Data / Mô phỏng]`\n' +
          `• **Quy mô & Chuyên cần:** ${d.hr.headcount} nhân sự (+${d.hr.newHires} mới) · Chuyên cần **${d.hr.attendanceRatePercent}%**.\n` +
          `• **Quỹ lương:** ${d.hr.payrollMillionVND} triệu VNĐ · Đề xuất tuyển mới ${d.hr.openPositions} vị trí.`,
      },
      {
        stepIndex: 5,
        agentId: 'nova-director',
        receiver: 'Người dùng (Ban Giám đốc)',
        zoneId: 'kv9-meeting',
        taskLabel: 'Step 5/5: Tổng hợp báo cáo & kết luận điều hành',
        thoughtSteps: [
          'Step 5.1 – Tổng hợp chéo 3 báo cáo: Sales (3,42 tỷ) ↔ Finance (Lợi nhuận 1,24 tỷ / biên 36,2%) ↔ HR (64 nhân sự / lương 890 tr).',
          'Step 5.2 – Kiểm tra tính trung thực: Xác nhận toàn bộ chỉ số gắn nhãn [Demo Data / Mô phỏng] và khớp số học liên phòng.',
          'Step 5.3 – Đánh giá sức khỏe doanh nghiệp: Biên lợi nhuận & chuyên cần đạt chuẩn tốt; cần kiểm soát mức tăng chi phí +6,5%.',
          'Step 5.4 – Ra quyết định: Ưu tiên chốt 22 báo giá tồn của Sales và triển khai tuyển dụng 2 vị trí còn thiếu.',
          'Step 5.5 – Kết thúc phiên họp: Ban hành báo cáo tổng hợp và đưa các Agent trở về vị trí trực chuyên môn.',
        ],
        outputText:
          '**[Step 5/5 · NOVA Director — BÁO CÁO TỔNG HỢP THÁNG]** `[Demo Data / Mô phỏng]`\n' +
          `• **Kinh doanh & Tài chính:** 148 đơn hàng · Doanh thu **3,42 tỷ VNĐ** · Lợi nhuận gộp **1,24 tỷ VNĐ** (biên 36,2%).\n` +
          `• **Nhân sự & Vận hành:** 64 nhân sự · Chuyên cần 97,8% · Quỹ lương 890 triệu VNĐ.\n` +
          '→ **Chỉ đạo điều hành:** Duy trì biên lợi nhuận >35%, giao Sales chốt dứt điểm 22 báo giá mở và HR kích hoạt quy trình Onboarding.',
      },
    ],
  },
  {
    id: 'wf2-onboarding',
    shortLabel: '2. Onboarding Nhân sự',
    title: 'Workflow 2: Tuyển dụng & Onboarding Nhân sự Mới',
    subtitle: 'HR đón tại KV 1 → Technical cấp TK KV 8 → Sales giao KPI KV 3 → Finance cập nhật lương KV 6',
    gatherAtMeetingRoom: false,
    participants: ['nova-hr', 'nova-technical', 'nova-sales', 'nova-finance'],
    steps: [
      {
        stepIndex: 1,
        agentId: 'nova-hr',
        receiver: 'NOVA Technical',
        beamTo: 'nova-technical',
        zoneId: 'kv1-reception',
        walkPath: [[6.25, 0, -5.5], [6.25, 0, 5.1], [-6.0, 0, 5.1], [-7.6, 0, 10.6]],
        lookAt: [-10.8, 0, 9.45],
        taskLabel: 'Step 1/4: Đón nhân sự mới tại Sảnh Lễ Tân (KV 1)',
        thoughtSteps: [
          'Step 1.1 – Xác định nhiệm vụ HR: Tiếp đón & hoàn tất hồ sơ hội nhập cho 02 Chuyên viên Kinh doanh mới.',
          'Step 1.2 – Di chuyển 3D: Đi từ Phòng Nhân sự (KV 7) dọc hành lang ra Sảnh Lễ Tân (KV 1).',
          'Step 1.3 – Kiểm tra hồ sơ [Demo Data / Mô phỏng]: Xác nhận mã nhân viên NV-065, NV-066 và đăng ký vân tay chấm công.',
          'Step 1.4 – Đối chiếu quy trình: Nhân sự mới cần tài khoản SSO, email @nova.vn và quyền truy cập CRM/Sales trước khi nhận bàn.',
          'Step 1.5 – Chuyển tiếp: Gửi phiếu yêu cầu khởi tạo tài khoản & thiết bị sang NOVA Technical (KV 8).',
        ],
        outputText:
          '**[Step 1/4 · NOVA HR tại KV 1 (Sảnh Lễ Tân)]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã đón tiếp và kích hoạt hồ sơ Onboarding cho **02 Chuyên viên Sales mới** (mã `NV-065`, `NV-066`).\n' +
          '• Đã chuyển yêu cầu cấp phát tài khoản hệ thống & máy trạm sang **NOVA Technical (KV 8)**.',
      },
      {
        stepIndex: 2,
        agentId: 'nova-technical',
        receiver: 'NOVA Sales',
        beamTo: 'nova-sales',
        zoneId: 'kv8-technical',
        walkPath: [[18.1, 0, 0.75], [18.1, 0, -0.35]],
        lookAt: [19.9, 0, -0.35],
        taskLabel: 'Step 2/4: Cấp tài khoản & phân quyền tại Server KV 8',
        thoughtSteps: [
          'Step 2.1 – Tiếp nhận phiếu IT từ HR: Khởi tạo định danh số và phân quyền phần mềm cho NV-065 & NV-066.',
          'Step 2.2 – Di chuyển 3D: Tới cụm 3 tủ Server Rack tại Phòng Kỹ thuật (KV 8) để cấu hình Active Directory / RBAC.',
          'Step 2.3 – Thực thi kỹ thuật [Demo Data / Mô phỏng]: Cấp quyền role `Sales_Executive`, đồng bộ API CRM-Sales (độ trễ 42ms, Uptime 99,92%).',
          'Step 2.4 – Kiểm tra bảo mật: Kích hoạt xác thực 2 lớp (2FA) và bàn giao 02 máy trạm tiêu chuẩn.',
          'Step 2.5 – Chuyển tiếp: Thông báo hoàn tất hạ tầng cho NOVA Sales (KV 3) để nhận nhân sự và giao KPI.',
        ],
        outputText:
          '**[Step 2/4 · NOVA Technical tại KV 8 (Phòng Kỹ thuật)]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã cấu hình tài khoản SSO, phân quyền RBAC nhóm `Sales_Executive` và bật 2FA trên cụm Server KV 8 (thời gian xử lý mô phỏng `3,5 phút`).\n' +
          '• Bàn giao nhân sự đã đủ công cụ làm việc sang **NOVA Sales (KV 3)**.',
      },
      {
        stepIndex: 3,
        agentId: 'nova-sales',
        receiver: 'NOVA Finance',
        beamTo: 'nova-finance',
        zoneId: 'kv3-sales',
        walkPath: [[-16.6, 0, 0.45], [-13.4, 0, 0.45]],
        lookAt: [-16.8, 0, -2.55],
        taskLabel: 'Step 3/4: Bố trí chỗ ngồi & giao KPI tại Phòng Sales (KV 3)',
        thoughtSteps: [
          'Step 3.1 – Tiếp nhận nhân sự tại KV 3: Sắp xếp vị trí tại cụm bàn Sales và phổ biến bảng Mục tiêu Doanh số.',
          'Step 3.2 – Thiết lập KPI thử việc [Demo Data / Mô phỏng]: Giao định mức 10–12 đơn/tháng (~230 triệu VNĐ/nhân sự).',
          `Step 3.3 – Phân bổ nguồn cơ hội: Trích 08 báo giá tiềm năng từ giỏ ${d.sales.pendingQuotes} báo giá tồn để nhân sự mới thực hành follow-up.`,
          'Step 3.4 – Kiểm tra quy chế thưởng: Áp dụng mức hoa hồng thử việc chuẩn theo chính sách kinh doanh NOVA.',
          'Step 3.5 – Chuyển tiếp: Gửi xác nhận ngày bắt đầu tính KPI & phụ cấp sang NOVA Finance (KV 6).',
        ],
        outputText:
          '**[Step 3/4 · NOVA Sales tại KV 3 (Phòng Kinh doanh)]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã phân bổ bàn làm việc, giao KPI thử việc (**10 đơn/tháng/người**) và bàn giao 08 khách hàng tiềm năng đầu tiên.\n' +
          '• Chuyển thông tin định biên & chính sách thưởng sang **NOVA Finance (KV 6)** để cập nhật bảng lương.',
      },
      {
        stepIndex: 4,
        agentId: 'nova-finance',
        receiver: 'Người dùng & NOVA HR',
        zoneId: 'kv6-finance',
        walkPath: [[17.8, 0, -11.7], [14.6, 0, -11.7]],
        lookAt: [13.5, 0, -15.25],
        taskLabel: 'Step 4/4: Cập nhật định mức quỹ lương tại Phòng Tài chính (KV 6)',
        thoughtSteps: [
          'Step 4.1 – Tiếp nhận hồ sơ lương từ HR & Sales: Đăng ký mã tài khoản chi lương và mã số thuế TNCN.',
          'Step 4.2 – Di chuyển kiểm tra chứng từ tại KV 6: Đối chiếu ngân sách nhân sự quý hiện tại.',
          `Step 4.3 – Tính toán tài chính [Demo Data / Mô phỏng]: Quỹ lương dự kiến tăng thêm +32 triệu VNĐ/tháng (nằm trong hạn mức an toàn so với quỹ ${d.hr.payrollMillionVND} triệu VNĐ).`,
          'Step 4.4 – Kiểm soát rủi ro: Đảm bảo tỷ lệ tổng chi phí nhân sự/doanh thu vẫn dưới ngưỡng chuẩn 28%.',
          'Step 4.5 – Hoàn tất Workflow 2: Chốt hồ sơ Onboarding 4 phòng ban và lưu trữ chứng từ.',
        ],
        outputText:
          '**[Step 4/4 · NOVA Finance tại KV 6 — Hoàn tất Onboarding]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã cập nhật bảng lương, bảo hiểm & định mức hoa hồng cho `NV-065`, `NV-066` (dự toán `+32 triệu VNĐ/tháng`, khớp ngân sách).\n' +
          '→ **Kết quả Workflow 2:** Quy trình Tuyển dụng & Onboarding liên thông **HR → Technical → Sales → Finance** hoàn tất 100%.',
      },
    ],
  },
  {
    id: 'wf3-growth-campaign',
    shortLabel: '3. Chiến dịch Tăng trưởng',
    title: 'Workflow 3: Chiến dịch Tăng trưởng & Giữ chân Khách hàng',
    subtitle: 'CRM phân tích khách → Marketing lập chiến dịch → Finance duyệt ngân sách → Sales cam kết doanh số',
    gatherAtMeetingRoom: false,
    participants: ['nova-crm', 'nova-marketing', 'nova-finance', 'nova-sales'],
    steps: [
      {
        stepIndex: 1,
        agentId: 'nova-crm',
        receiver: 'NOVA Marketing',
        beamTo: 'nova-marketing',
        zoneId: 'kv4-crm',
        walkPath: [[-11.6, 0, -5.5], [-6.25, 0, -5.5], [-6.25, 0, 5.1], [0, 0, 5.1], [0.75, 0, -2.15]],
        lookAt: [0, 0, -0.45],
        taskLabel: 'Step 1/4: Phân tích dữ liệu CSAT & tệp khách giữ chân',
        thoughtSteps: [
          'Step 1.1 – Xác định bài toán CRM: Khai thác tệp khách hàng cũ hài lòng cao để tăng tỷ lệ mua lặp lại.',
          `Step 1.2 – Phân tích dữ liệu [Demo Data / Mô phỏng]: CSAT hiện đạt ${d.crm.csatScore}/5.0, tỷ lệ giữ chân ${d.crm.retentionRatePercent}%.`,
          'Step 1.3 – Phân khúc khách hàng: Lọc được 85 doanh nghiệp B2B có mức độ hài lòng >= 4.5★ chưa gia hạn gói mở rộng.',
          'Step 1.4 – Di chuyển phối hợp: Mang chân dung tệp khách hàng sang Phòng Họp (KV 9) bàn giao cho NOVA Marketing.',
          'Step 1.5 – Đề xuất thông điệp: Ưu tiên ưu đãi tri ân khách hàng thân thiết kết hợp gói nâng cấp dịch vụ.',
        ],
        outputText:
          '**[Step 1/4 · NOVA CRM — Phân tích Tệp khách hàng]** `[Demo Data / Mô phỏng]`\n' +
          `• Từ dữ liệu CSAT **${d.crm.csatScore}/5.0** (giữ chân ${d.crm.retentionRatePercent}%), đã trích xuất **85 khách hàng B2B trọng điểm** có nhu cầu nâng cấp gói giải pháp.\n` +
          '• Đã di chuyển về **KV 9** chuyển chân dung khách hàng cho **NOVA Marketing**.',
      },
      {
        stepIndex: 2,
        agentId: 'nova-marketing',
        receiver: 'NOVA Finance',
        beamTo: 'nova-finance',
        zoneId: 'kv5-marketing',
        walkPath: [[-6.25, 0, -11.7], [-6.25, 0, 5.1], [0, 0, 5.1], [2.25, 0, -1.95]],
        lookAt: [0, 0, -0.45],
        taskLabel: 'Step 2/4: Thiết kế chiến dịch & dự toán chi phí Leads',
        thoughtSteps: [
          'Step 2.1 – Tiếp nhận insight từ CRM: Thiết kế chiến dịch đa kênh "NOVA B2B Loyalty & Growth".',
          'Step 2.2 – Lập kế hoạch kênh [Demo Data / Mô phỏng]: Kết hợp Email ABM cho 85 khách cũ + B2B Search/Content thu hút khách mới.',
          'Step 2.3 – Tính toán hiệu quả kỳ vọng: Dự kiến tạo +150 Leads chất lượng cao với CPL mục tiêu ~430.000 VNĐ.',
          `Step 2.4 – Đề xuất ngân sách: Trình gói ngân sách chiến dịch **65 triệu VNĐ** (trích từ quỹ Marketing ${d.marketing.budgetMillionVND} tr/tháng).`,
          'Step 2.5 – Di chuyển về KV 9: Trình hồ sơ dự toán ngân sách cho NOVA Finance phê duyệt.',
        ],
        outputText:
          '**[Step 2/4 · NOVA Marketing — Kế hoạch Chiến dịch]** `[Demo Data / Mô phỏng]`\n' +
          '• Đề xuất chiến dịch **"NOVA B2B Loyalty & Growth"**: mục tiêu **+150 Leads** (kết hợp remarketing 85 khách VIP từ CRM).\n' +
          '• Đề nghị **NOVA Finance** phê duyệt ngân sách triển khai **65 triệu VNĐ**.',
      },
      {
        stepIndex: 3,
        agentId: 'nova-finance',
        receiver: 'NOVA Sales',
        beamTo: 'nova-sales',
        zoneId: 'kv6-finance',
        walkPath: [[6.25, 0, -11.7], [6.25, 0, 5.1], [0, 0, 5.1], [-1.5, 0, 1.25]],
        lookAt: [0, 0, -0.45],
        taskLabel: 'Step 3/4: Thẩm định ROI & phê duyệt ngân sách 65 triệu',
        thoughtSteps: [
          'Step 3.1 – Tiếp nhận tờ trình 65 triệu VNĐ từ Marketing: Kiểm tra hạn mức ngân sách còn lại trong kỳ.',
          `Step 3.2 – Đối chiếu quy tắc Tài chính [Demo Data / Mô phỏng]: Biên lợi nhuận gộp chuẩn ${d.finance.grossMarginPercent}% → để hòa vốn và sinh lời, chiến dịch phải đạt doanh thu >= 320 triệu VNĐ.`,
          'Step 3.3 – Kiểm tra rủi ro chi phí: Gói 65 triệu nằm trong trần ngân sách 180 triệu đã duyệt đầu tháng (không gây vượt chi).',
          'Step 3.4 – Ra quyết định phê duyệt: Duyệt giải ngân 65 triệu VNĐ theo 2 đợt kèm KPI ràng buộc ROI >= 4.0x.',
          'Step 3.5 – Chuyển giao tại KV 9: Yêu cầu NOVA Sales xác nhận cam kết doanh số đầu ra.',
        ],
        outputText:
          '**[Step 3/4 · NOVA Finance — Phê duyệt Ngân sách]** `[Demo Data / Mô phỏng]`\n' +
          '• **Chấp thuận ngân sách 65 triệu VNĐ** (nằm trong hạn mức quỹ Marketing 180 triệu VNĐ, đảm bảo an toàn biên lợi nhuận 36,2%).\n' +
          '• Yêu cầu **NOVA Sales** cam kết chỉ tiêu chuyển đổi doanh số tối thiểu `ROI >= 4.0x`.',
      },
      {
        stepIndex: 4,
        agentId: 'nova-sales',
        receiver: 'Người dùng & Liên phòng ban',
        zoneId: 'kv9-meeting',
        walkPath: [[-6.25, 0, 0.45], [-6.25, 0, 5.1], [0, 0, 5.1], [-0.75, 0, -2.15]],
        lookAt: [0, 0, -0.45],
        taskLabel: 'Step 4/4: Cam kết tỷ lệ chốt & doanh số mục tiêu',
        thoughtSteps: [
          'Step 4.1 – Tiếp nhận tệp 85 khách VIP (CRM) + 150 Leads dự kiến (Marketing) tại Phòng Họp KV 9.',
          `Step 4.2 – Áp dụng định mức chuyển đổi B2B [Demo Data / Mô phỏng]: Win Rate kênh B2B đạt ${d.sales.b2bWinRatePercent}%, giá trị đơn TB ${d.sales.avgOrderMillionVND} triệu VNĐ.`,
          'Step 4.3 – Dự báo kết quả: Ước tính chốt thành công +38 đơn hàng → Doanh số mang về ~878 triệu VNĐ (ROI ~13.5x trên chi phí quảng cáo).',
          'Step 4.4 – Phân công đội ngũ: Lập tổ Sales phản ứng nhanh gọi tư vấn trong vòng 15 phút khi có Lead mới.',
          'Step 4.5 – Chốt biên bản liên phòng: Ký cam kết phối hợp CRM – Marketing – Finance – Sales.',
        ],
        outputText:
          '**[Step 4/4 · NOVA Sales — Cam kết Doanh số Chiến dịch]** `[Demo Data / Mô phỏng]`\n' +
          '• Cam kết tỷ lệ chốt B2B **36%** → mục tiêu mang về **+38 đơn hàng (~878 triệu VNĐ doanh số mới)**.\n' +
          '→ **Kết quả Workflow 3:** Chuỗi tăng trưởng **CRM → Marketing → Finance → Sales** đã khớp kế hoạch & sẵn sàng kích hoạt!',
      },
    ],
  },
  {
    id: 'wf4-incident-response',
    shortLabel: '4. Xử lý Sự cố',
    title: 'Workflow 4: Xử lý Sự cố Hệ thống & Phản hồi Khách hàng',
    subtitle: 'CRM phân loại → Technical xử lý tại KV 8 → Sales dự phòng → Director giám sát',
    gatherAtMeetingRoom: false,
    participants: ['nova-crm', 'nova-technical', 'nova-sales', 'nova-director'],
    steps: [
      {
        stepIndex: 1,
        agentId: 'nova-crm',
        receiver: 'NOVA Technical · NOVA Director',
        beamTo: 'nova-technical',
        zoneId: 'kv4-crm',
        walkPath: [[-12.2, 0, -5.5], [-14.8, 0, -5.5]],
        lookAt: [-15.2, 0, -9.25],
        taskLabel: 'Step 1/4: Phân loại ticket khẩn & phát cảnh báo P1',
        thoughtSteps: [
          'Step 1.1 – Giám sát hàng đợi CSKH tại KV 4: Phát hiện cụm phản hồi khách hàng về việc chậm cập nhật trạng thái đơn hàng.',
          `Step 1.2 – Phân loại mức độ [Demo Data / Mô phỏng]: Gom nhóm ${d.crm.pendingSlaBreach} ticket đang sát ngưỡng SLA thành sự cố kỹ thuật mức ưu tiên P1.`,
          'Step 1.3 – Xác định nguyên nhân sơ bộ: Không phải lỗi quy trình tư vấn mà do nghẽn đồng bộ API cổng tra cứu đơn hàng.',
          'Step 1.4 – Tách luồng xử lý: Gửi mã log sự cố sang NOVA Technical (KV 8) và gửi danh sách khách ảnh hưởng cho NOVA Sales.',
          'Step 1.5 – Trấn an khách hàng: Gửi thông báo tự động cam kết cập nhật trong vòng 15 phút.',
        ],
        outputText:
          '**[Step 1/4 · NOVA CRM tại KV 4 — Phân loại & Cảnh báo P1]** `[Demo Data / Mô phỏng]`\n' +
          `• Đã khoanh vùng **${d.crm.pendingSlaBreach} ticket cảnh báo SLA** do chậm đồng bộ trạng thái đơn hàng và gắn nhãn ưu tiên **P1**.\n` +
          '• Đã chuyển log kỹ thuật sang **NOVA Technical (KV 8)** và danh sách khách B2B cho **NOVA Sales**.',
      },
      {
        stepIndex: 2,
        agentId: 'nova-technical',
        receiver: 'NOVA Sales · NOVA CRM',
        beamTo: 'nova-director',
        zoneId: 'kv8-technical',
        walkPath: [[18.1, 0, 0.75], [18.1, 0, -0.35]],
        lookAt: [19.9, 0, -0.35],
        taskLabel: 'Step 2/4: Xử lý nghẽn API tại cụm Server Rack (KV 8)',
        thoughtSteps: [
          'Step 2.1 – Nhận cảnh báo P1 từ CRM: Truy xuất telemetry trên màn hình NOC tại Phòng Kỹ thuật (KV 8).',
          'Step 2.2 – Di chuyển 3D: Tới trực tiếp cụm 3 tủ Server Rack (KV 8) để kiểm tra worker đồng bộ Webhook.',
          'Step 2.3 – Chẩn đoán kỹ thuật [Demo Data / Mô phỏng]: Hàng đợi Webhook bị dồn cục bộ làm độ trễ tăng lên 460ms (chuẩn là 42ms).',
          'Step 2.4 – Khắc phục tức thời: Khởi động lại worker đồng bộ, phân tải sang Server Rack #2 và chạy bù 100% bản ghi tồn.',
          `Step 2.5 – Xác nhận phục hồi: Độ trễ API giảm về ${d.technical.avgApiLatencyMs}ms, Uptime duy trì ${d.technical.uptimePercent}%.`,
        ],
        outputText:
          '**[Step 2/4 · NOVA Technical tại KV 8 — Khắc phục Hạ tầng]** `[Demo Data / Mô phỏng]`\n' +
          `• Đã cân bằng tải trên cụm Server Rack KV 8 và đồng bộ bù toàn bộ dữ liệu đơn hàng: độ trễ giảm từ \`460ms\` về chuẩn **${d.technical.avgApiLatencyMs}ms** (Uptime **${d.technical.uptimePercent}%**).\n` +
          '• Báo tín hiệu hệ thống ổn định sang **NOVA Sales** và **NOVA Director**.',
      },
      {
        stepIndex: 3,
        agentId: 'nova-sales',
        receiver: 'NOVA Director',
        beamTo: 'nova-director',
        zoneId: 'kv3-sales',
        walkPath: [[-12.2, 0, 0.45], [-15.2, 0, 0.45]],
        lookAt: [-16.8, 0, -2.55],
        taskLabel: 'Step 3/4: Kích hoạt phương án dự phòng bảo vệ đơn hàng',
        thoughtSteps: [
          'Step 3.1 – Nhận danh sách khách ảnh hưởng từ CRM: Rà soát các giao dịch đang chốt dở trong khung giờ sự cố.',
          `Step 3.2 – Bảo vệ doanh số [Demo Data / Mô phỏng]: Kiểm tra ${d.sales.pendingQuotes} báo giá mở, xác nhận không mất bất kỳ giao dịch nào.`,
          'Step 3.3 – Phối hợp dự phòng: Gửi xác nhận đơn hàng qua luồng PDF dự phòng cho 04 khách hàng B2B cần gấp.',
          'Step 3.4 – Kiểm tra sau phục hồi: Xác nhận trạng thái đơn hàng trên màn hình Sales đã đồng bộ thời gian thực.',
          'Step 3.5 – Báo cáo Director: Tác động doanh số = 0 VNĐ thiệt hại nhờ phản ứng liên phòng kịp thời.',
        ],
        outputText:
          '**[Step 3/4 · NOVA Sales tại KV 3 — Bảo vệ Đơn hàng]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã chủ động gửi xác nhận dự phòng cho khách B2B đang giao dịch; **100% đơn hàng & 22 báo giá mở được bảo toàn** (thiệt hại doanh số: `0 VNĐ`).\n' +
          '• Gửi báo cáo ổn định kinh doanh lên **NOVA Director**.',
      },
      {
        stepIndex: 4,
        agentId: 'nova-director',
        receiver: 'Người dùng & Toàn hệ thống',
        zoneId: 'kv2-director',
        walkPath: [[0.4, 0, -9.2], [0.4, 0, -10.8]],
        lookAt: [0, 0, -0.5],
        taskLabel: 'Step 4/4: Giám sát nghiệm thu & đóng biên bản sự cố',
        thoughtSteps: [
          'Step 4.1 – Giám sát tổng thể từ Phòng Giám đốc (KV 2): Đối chiếu báo cáo từ CRM, Technical và Sales.',
          `Step 4.2 – Nghiệm thu SLA [Demo Data / Mô phỏng]: Toàn bộ ${d.crm.pendingSlaBreach} ticket cảnh báo đã được đóng và phản hồi khách trong 14 phút (MTTR = 14 phút).`,
          'Step 4.3 – Đánh giá phối hợp: Quy trình phản ứng 4 lớp (CRM phát hiện → Technical sửa → Sales giữ khách → Director kiểm soát) vận hành trơn tru.',
          'Step 4.4 – Phòng ngừa tái diễn: Chỉ đạo Technical bật cảnh báo tự động khi độ trễ API vượt 150ms.',
          'Step 4.5 – Đóng sự cố: Lưu biên bản vận hành và khôi phục trạng thái trực bình thường.',
        ],
        outputText:
          '**[Step 4/4 · NOVA Director tại KV 2 — Nghiệm thu & Đóng sự cố]** `[Demo Data / Mô phỏng]`\n' +
          `• **Kết quả xử lý:** Đóng hoàn tất **${d.crm.pendingSlaBreach}/${d.crm.pendingSlaBreach} ticket** · Thời gian khắc phục TB (MTTR): **14 phút** · Bảo toàn 100% đơn hàng.\n` +
          '→ **Kết luận Workflow 4:** Hệ thống NOVA trở lại trạng thái xanh ổn định, bổ sung ngưỡng cảnh báo sớm API >150ms.',
      },
    ],
  },
  {
    id: 'wf5-infra-crisis',
    shortLabel: '🚨 5. Sự cố Hạ tầng & Bảo mật',
    title: 'Tình huống Khẩn cấp: Sự cố Hạ tầng & Bảo mật (KV 8 → KV 2 → KV 4)',
    subtitle: 'Technical phát hiện nghẽn cổ chai Server KV 8 → Director duyệt phương án dự phòng KV 2 → CRM thông báo khách VIP KV 4.',
    participants: ['nova-technical', 'nova-director', 'nova-crm'],
    gatherAtMeetingRoom: false,
    isUrgent: true,
    alertZoneId: 'kv8-technical',
    serverAlert: true,
    healthDeltaStart: { systemStabilityPct: 78.5, slaOffset: -6, alertLabel: '🚨 Cảnh báo Hạ tầng KV 8' },
    healthDeltaEnd: { systemStabilityPct: 99.6, slaOffset: 4, aiEfficiencyDelta: 2, alertLabel: null },
    steps: [
      {
        stepIndex: 1,
        agentId: 'nova-technical',
        receiver: 'NOVA Director · NOVA CRM',
        beamTo: 'nova-director',
        zoneId: 'kv8-technical',
        walkPath: [[18.1, 0, 0.75], [18.1, 0, -0.35]],
        lookAt: [19.9, 0, -0.35],
        taskLabel: 'Step 1/3 [KHẨN CẤP]: Phát hiện nghẽn cổ chai & tấn công DDoS nhẹ tại Server KV 8',
        thoughtSteps: [
          'Step 1.1 – Báo động đỏ tại Phòng Kỹ thuật (KV 8): Cụm Server Rack #1–#3 ghi nhận tải CPU 96%, độ trễ API vọt lên 680ms [Demo Data / Mô phỏng].',
          'Step 1.2 – Kiểm tra log bảo mật: Phát hiện lưu lượng truy vấn bất thường vào cổng API đồng bộ đơn hàng.',
          'Step 1.3 – Khoanh vùng tức thì: Kích hoạt Rate-Limit tạm thời và chuẩn bị chuyển mạch sang cụm dự phòng Failover.',
          'Step 1.4 – Gửi báo động khẩn lên NOVA Director (KV 2) xin duyệt chuyển mạch & cảnh báo NOVA CRM.',
          'Step 1.5 – Duy trì trạng thái cảnh báo nhấp nháy tại KV 8 cho tới khi hoàn tất chuyển tải.',
        ],
        outputText:
          '**[Step 1/3 · 🚨 KHẨN CẤP — NOVA Technical tại KV 8]** `[Demo Data / Mô phỏng]`\n' +
          '• **Phát hiện:** Nghẽn cổ chai cụm Server Rack KV 8 (CPU `96%`, API latency `680ms`), ổn định hệ thống giảm tạm về `78,5%`.\n' +
          '• **Đề xuất khẩn:** Bật Rate-Limit & chuyển tải sang cụm dự phòng; chuyển lệnh xin phê duyệt **NOVA Director (KV 2)**.',
      },
      {
        stepIndex: 2,
        agentId: 'nova-director',
        receiver: 'NOVA Technical · NOVA CRM',
        beamTo: 'nova-crm',
        zoneId: 'kv2-director',
        walkPath: [[0.4, 0, -9.2], [0.4, 0, -10.8]],
        lookAt: [0, 0, -13.5],
        taskLabel: 'Step 2/3 [KHẨN CẤP]: Phê duyệt chuyển mạch Failover & kích hoạt truyền thông CRM',
        thoughtSteps: [
          'Step 2.1 – Tiếp nhận báo động P0 từ NOVA Technical tại Phòng Giám đốc (KV 2).',
          'Step 2.2 – Đánh giá rủi ro kinh doanh: Gián đoạn >15 phút sẽ ảnh hưởng SLA nhóm khách VIP.',
          'Step 2.3 – Phê duyệt phương án dự phòng: Đồng ý chuyển mạch Failover sang cụm Server #2 & #3.',
          'Step 2.4 – Chỉ đạo NOVA CRM (KV 4) chủ động gửi thông báo bảo trì 5 phút tới khách hàng trước khi phát sinh khiếu nại.',
          'Step 2.5 – Gắn nhãn [KHẨN CẤP] cho báo cáo ChatOps gửi Zalo Ban Giám đốc.',
        ],
        outputText:
          '**[Step 2/3 · 🚨 KHẨN CẤP — NOVA Director tại KV 2]** `[Demo Data / Mô phỏng]`\n' +
          '• **Quyết định điều hành:** Phê duyệt ngay phương án **Failover Server & Rate-Limit** cho KV 8.\n' +
          '• **Chỉ đạo liên phòng:** Yêu cầu **NOVA CRM (KV 4)** thông báo chủ động tới nhóm khách hàng VIP.',
      },
      {
        stepIndex: 3,
        agentId: 'nova-crm',
        receiver: 'Khách hàng VIP & Ban Giám đốc',
        beamTo: 'nova-director',
        zoneId: 'kv4-crm',
        walkPath: [[-14.8, 0, -5.5], [-15.2, 0, -8.1]],
        lookAt: [-15.2, 0, -9.25],
        taskLabel: 'Step 3/3 [KHẨN CẤP]: Thông báo khách VIP & xác nhận phục hồi hệ thống',
        thoughtSteps: [
          'Step 3.1 – Nhận chỉ đạo từ NOVA Director: Trích xuất danh sách 18 khách hàng B2B đang hoạt động [Demo Data / Mô phỏng].',
          'Step 3.2 – Gửi thông báo chủ động qua Zalo/Email về nâng cấp bảo mật 5 phút, tránh tâm lý hoang mang.',
          'Step 3.3 – Đối chiếu tín hiệu phục hồi từ KV 8: Độ trễ trở về 44ms, độ ổn định phục hồi 99,6%.',
          'Step 3.4 – Ghi nhận 0 khiếu nại mới phát sinh, tỷ lệ SLA giữ vững >95%.',
          'Step 3.5 – Đóng tình huống khẩn cấp & sẵn sàng bắn báo cáo [KHẨN CẤP] về Zalo Bot.',
        ],
        outputText:
          '**[Step 3/3 · ✅ PHỤC HỒI — NOVA CRM tại KV 4]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã thông báo chủ động tới **18 khách VIP**; hệ thống KV 8 phục hồi ổn định **99,6%** (0 khiếu nại phát sinh).\n' +
          '→ **Hoàn tất Tình huống Khẩn cấp Hạ tầng & Bảo mật.**',
      },
    ],
  },
  {
    id: 'wf6-flash-sale',
    shortLabel: '⚡ 6. Chiến dịch Flash Sale Đột xuất',
    title: 'Tình huống Đột xuất: Chiến dịch Flash Sale (KV 5 → KV 3 → KV 6)',
    subtitle: 'Marketing kích hoạt chiến dịch gấp KV 5 → Sales đẩy chốt đơn KV 3 → Finance kiểm soát biên lợi nhuận & dòng tiền KV 6.',
    participants: ['nova-marketing', 'nova-sales', 'nova-finance'],
    gatherAtMeetingRoom: false,
    isUrgent: true,
    alertZoneId: 'kv3-sales',
    serverAlert: false,
    healthDeltaStart: { revenueBoostMillion: 180, alertLabel: '⚡ Flash Sale đang chạy' },
    healthDeltaEnd: { revenueBoostMillion: 240, aiEfficiencyDelta: 3, alertLabel: null },
    steps: [
      {
        stepIndex: 1,
        agentId: 'nova-marketing',
        receiver: 'NOVA Sales (KV 3)',
        beamTo: 'nova-sales',
        zoneId: 'kv5-marketing',
        walkPath: [[-15.6, 0, -11.7], [-11.2, 0, -13.2]],
        lookAt: [-17.8, 0, -15.25],
        taskLabel: 'Step 1/3 [KHẨN]: Kích hoạt chiến dịch Flash Sale 48h tại KV 5',
        thoughtSteps: [
          'Step 1.1 – Khởi động Flash Sale 48h tại Phòng Marketing (KV 5): Tung ưu đãi -12% cho gói ERP/CRM doanh nghiệp [Demo Data / Mô phỏng].',
          'Step 1.2 – Đẩy mạnh 3 kênh nóng (Zalo OA, LinkedIn B2B, Email khách cũ) với ngân sách bổ sung 35 triệu VNĐ.',
          'Step 1.3 – Lượng quan tâm tăng đột biến: Mang về +95 Leads nóng trong 4 giờ đầu.',
          'Step 1.4 – Đẩy danh sách Leads chất lượng cao sang NOVA Sales (KV 3) để chốt nhanh.',
          'Step 1.5 – Theo dõi CPL thực tế (~368.000 đ/Lead) và báo song song sang Tài chính.',
        ],
        outputText:
          '**[Step 1/3 · ⚡ FLASH SALE — NOVA Marketing tại KV 5]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã kích hoạt Flash Sale 48h (ngân sách `+35 tr`): thu về **+95 Leads nóng** và chuyển toàn bộ sang **NOVA Sales (KV 3)**.',
      },
      {
        stepIndex: 2,
        agentId: 'nova-sales',
        receiver: 'NOVA Finance (KV 6)',
        beamTo: 'nova-finance',
        zoneId: 'kv3-sales',
        walkPath: [[-15.2, 0, 0.45], [-16.2, 0, -1.5]],
        lookAt: [-16.8, 0, -2.55],
        taskLabel: 'Step 2/3 [KHẨN]: Chốt nhanh 14 đơn Flash Sale (+420 tr VNĐ)',
        thoughtSteps: [
          'Step 2.1 – Tiếp nhận 95 Leads nóng tại Phòng Kinh doanh (KV 3) [Demo Data / Mô phỏng].',
          'Step 2.2 – Kích hoạt đội Sales gọi chốt trong 30 phút: Chốt thành công 14 đơn hàng trị giá ước tính +420 triệu VNĐ.',
          'Step 2.3 – Kiểm tra nhanh tồn kho tại Kệ Kho KV 3: Đủ năng lực đáp ứng 100% đơn Flash Sale.',
          'Step 2.4 – Đẩy bảng kê doanh thu & mức chiết khấu 12% sang NOVA Finance (KV 6) kiểm tra biên lợi nhuận.',
          'Step 2.5 – Cập nhật doanh thu ước tính lên thanh Sức khỏe Doanh nghiệp.',
        ],
        outputText:
          '**[Step 2/3 · ⚡ FLASH SALE — NOVA Sales tại KV 3]** `[Demo Data / Mô phỏng]`\n' +
          '• Chốt nhanh **14 đơn Flash Sale** — bổ sung **+420 tr VNĐ** doanh thu ước tính; chuyển **NOVA Finance (KV 6)** thẩm định biên lợi nhuận.',
      },
      {
        stepIndex: 3,
        agentId: 'nova-finance',
        receiver: 'NOVA Director & Người dùng',
        beamTo: 'nova-director',
        zoneId: 'kv6-finance',
        walkPath: [[14.6, 0, -11.7], [13.5, 0, -14.1]],
        lookAt: [13.5, 0, -15.25],
        taskLabel: 'Step 3/3 [KHẨN]: Kiểm soát biên lợi nhuận & khóa trần chiết khấu',
        thoughtSteps: [
          'Step 3.1 – Đối chiếu tức thì tại Phòng Tài chính (KV 6): Doanh thu Flash Sale +420 tr, chi phí Marketing +35 tr, chiết khấu 12% [Demo Data / Mô phỏng].',
          'Step 3.2 – Tính biên lợi nhuận ròng chiến dịch: Đạt ~29,4% (vượt ngưỡng an toàn 25%).',
          'Step 3.3 – Kiểm soát dòng tiền: Yêu cầu đặt cọc 50% khi ký để tránh phình công nợ phải thu.',
          'Step 3.4 – Khóa trần ưu đãi tối đa 12% để bảo vệ biên lợi nhuận quý.',
          'Step 3.5 – Xuất báo cáo tài chính nhanh kèm nhãn [KHẨN CẤP] cho Ban Giám đốc.',
        ],
        outputText:
          '**[Step 3/3 · ✅ KIỂM SOÁT DÒNG TIỀN — NOVA Finance tại KV 6]** `[Demo Data / Mô phỏng]`\n' +
          '• Biên lợi nhuận ròng Flash Sale đạt **29,4%** (An toàn >25%); áp dụng điều kiện **đặt cọc 50%** để tối ưu dòng tiền.\n' +
          '→ **Hoàn tất Chiến dịch Flash Sale Đột xuất.**',
      },
    ],
  },
  {
    id: 'wf7-hr-reallocation',
    shortLabel: '👥 7. Biến động Nhân sự & Tái phân bổ',
    title: 'Tình huống Khẩn cấp: Biến động Nhân sự & Tái phân bổ (KV 7 → KV 9 → Toàn công ty)',
    subtitle: 'HR phát hiện quá tải đột xuất → Triệu tập họp khẩn tại KV 9 → Điều chuyển nhân sự linh hoạt từ KV 10 hỗ trợ phòng nóng.',
    participants: ['nova-hr', 'nova-director', 'nova-sales', 'nova-crm'],
    gatherAtMeetingRoom: true,
    isUrgent: true,
    alertZoneId: 'kv9-meeting',
    serverAlert: false,
    healthDeltaStart: { slaOffset: -4, alertLabel: '👥 Quá tải nhân sự' },
    healthDeltaEnd: { slaOffset: 5, aiEfficiencyDelta: 3, alertLabel: null },
    steps: [
      {
        stepIndex: 1,
        agentId: 'nova-hr',
        receiver: 'Phòng Họp (KV 9)',
        beamTo: 'nova-director',
        zoneId: 'kv7-hr',
        walkPath: [[13.8, 0, -5.5], [13.6, 0, -8.1]],
        lookAt: [13.6, 0, -9.25],
        taskLabel: 'Step 1/3 [KHẨN]: Rà soát biến động ca trực & đề xuất điều chuyển',
        thoughtSteps: [
          'Step 1.1 – Quét bảng chấm công tại Phòng Nhân sự (KV 7): Ghi nhận 02 nhân sự nghỉ đột xuất trong cao điểm xử lý đơn [Demo Data / Mô phỏng].',
          'Step 1.2 – Đo tải 10 khu vực: Phòng Kinh doanh (KV 3) và CRM (KV 4) tăng tải +35%, trong khi Khu làm việc chung (KV 10) có 02 nhân sự dự bị.',
          'Step 1.3 – Lập phương án tái phân bổ 48h: Điều động NV-27 (Điều phối Dự án) & NV-28 (Triển khai) từ KV 10 sang hỗ trợ KV 3 & KV 4.',
          'Step 1.4 – Triệu tập họp điều phối khẩn tại Phòng Họp (KV 9) cùng Director, Sales và CRM.',
          'Step 1.5 – Bảo đảm quỹ lương không vượt định mức nhờ cơ chế luân chuyển nội bộ.',
        ],
        outputText:
          '**[Step 1/3 · 👥 NHÂN SỰ KHẨN — NOVA HR tại KV 7]** `[Demo Data / Mô phỏng]`\n' +
          '• Phát hiện quá tải **+35%** tại KV 3 & KV 4; đề xuất điều động **NV-27 & NV-28** từ **KV 10** sang hỗ trợ 48h và triệu tập họp tại **KV 9**.',
      },
      {
        stepIndex: 2,
        agentId: 'nova-director',
        receiver: 'NOVA Sales · NOVA CRM · NOVA HR',
        beamTo: 'nova-sales',
        zoneId: 'kv9-meeting',
        moveToMeeting: true,
        taskLabel: 'Step 2/3 [KHẨN]: Họp tại KV 9 phê duyệt điều chuyển nhân sự KV 10',
        thoughtSteps: [
          'Step 2.1 – Chủ trì họp khẩn tại bàn hội nghị KV 9 cùng HR, Sales và CRM.',
          'Step 2.2 – Xác nhận năng lực chéo của NV-27 & NV-28 từ Khu Làm Việc Chung (KV 10) [Demo Data / Mô phỏng].',
          'Step 2.3 – Phê duyệt lệnh điều chuyển tạm thời 48h: NV-27 hỗ trợ Sales KV 3, NV-28 hỗ trợ CRM KV 4.',
          'Step 2.4 – Giao NOVA Sales & CRM rút ngắn danh sách tồn đọng trong ca chiều.',
          'Step 2.5 – Theo dõi tỷ lệ hoàn thành SLA phục hồi trên bảng Sức khỏe Doanh nghiệp.',
        ],
        outputText:
          '**[Step 2/3 · 🤝 HỌP KHẨN KV 9 — NOVA Director]** `[Demo Data / Mô phỏng]`\n' +
          '• Đã phê duyệt điều chuyển linh hoạt **NV-27 → KV 3 (Sales)** và **NV-28 → KV 4 (CRM)** trong 48h (chi phí tăng thêm: `0 VNĐ`).',
      },
      {
        stepIndex: 3,
        agentId: 'nova-crm',
        receiver: 'Toàn công ty & Người dùng',
        beamTo: 'nova-director',
        zoneId: 'kv9-meeting',
        taskLabel: 'Step 3/3: Xác nhận cân bằng tải & phục hồi SLA toàn công ty',
        thoughtSteps: [
          'Step 3.1 – Tiếp nhận nhân sự tăng cường từ KV 10 tại phiên họp KV 9 [Demo Data / Mô phỏng].',
          'Step 3.2 – Phân bổ lại hàng đợi ticket CRM & báo giá Sales: Thời gian phản hồi giảm 42%.',
          'Step 3.3 – Tỷ lệ hoàn thành SLA tăng trở lại vùng xanh (>96%).',
          'Step 3.4 – Cảm ơn sự phối hợp liên phòng HR – KV 10 – Sales – CRM.',
          'Step 3.5 – Chốt biên bản tái phân bổ nguồn lực & gửi báo cáo về Zalo Bot.',
        ],
        outputText:
          '**[Step 3/3 · ✅ CÂN BẰNG TẢI — NOVA CRM & Sales tại KV 9]** `[Demo Data / Mô phỏng]`\n' +
          '• Thời gian xử lý giảm **42%**, tỷ lệ SLA phục hồi vững vàng và 100% đơn hàng/ticket được phân bổ đều.\n' +
          '→ **Hoàn tất Biến động Nhân sự & Tái phân bổ.**',
      },
    ],
  },
];
