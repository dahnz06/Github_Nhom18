import { getFloorForZone, toTowerPos } from './floors.js';

/**
 * Quy hoạch 10 khu vực chức năng phân bổ trên 4 tầng của NOVA Tech Tower.
 * Tọa độ (x, z) gốc được giữ ổn định theo bố cục từng khối và quy đổi sang tọa độ 4 tầng qua floors.js.
 */
export const OFFICE_ZONES = [
  {
    id: 'kv1-reception',
    floor: 1,
    zoneNumber: 1,
    icon: '🏢',
    name: 'Sảnh Lễ Tân',
    wing: 'Trục Tiền Sảnh & Kết Nối',
    x: -11,
    z: 10.5,
    width: 18,
    depth: 8,
    floorColor: 0xedf2f7,
    accentColor: 0x06b6d4,
    pastelHex: '#E0F2FE',
    cameraPos: [-11, 11, 22],
    description: 'Tiếp đón nhãn hàng/đối tác truyền thông, kiểm tra lịch pitching & trình chiếu Showreel NOVA MEDIA.',
  },
  {
    id: 'kv2-director',
    floor: 4,
    zoneNumber: 2,
    icon: '👑',
    name: 'Phòng Giám Đốc',
    wing: 'Khu Vực Điều Hành',
    x: 0,
    z: -11.5,
    width: 10,
    depth: 7,
    floorColor: 0xe2e8f0,
    accentColor: 0x1e3a8a,
    pastelHex: '#DBEAFE',
    cameraPos: [8, 10, -2],
    description: 'Giám đốc: Bùi Đức Anh | Phó Giám đốc: Hoàng Việt Anh — Duyệt Proposal pitching, ngân sách TVC & KPI chiến dịch.',
  },
  {
    id: 'kv3-sales',
    floor: 2,
    zoneNumber: 3,
    icon: '💼',
    name: 'Phòng Kinh Doanh',
    wing: 'Khối Kinh Doanh – Khách Hàng',
    x: -14.25,
    z: 0.5,
    width: 13.5,
    depth: 6.5,
    floorColor: 0xecf3fc,
    accentColor: 0x3b82f6,
    pastelHex: '#DBEAFE',
    cameraPos: [-4, 10, 10],
    description: 'Tư vấn gói truyền thông IMC cho nhãn hàng, chốt hợp đồng tài trợ, booking KOLs & doanh số.',
  },
  {
    id: 'kv4-crm',
    floor: 2,
    zoneNumber: 4,
    icon: '💬',
    name: 'Phòng Khách Hàng (CRM)',
    wing: 'Khối Kinh Doanh – Khách Hàng',
    x: -14.25,
    z: -6.5,
    width: 13.5,
    depth: 6,
    floorColor: 0xe8f8fc,
    accentColor: 0x06b6d4,
    pastelHex: '#CFFAFE',
    cameraPos: [-4, 10, 3],
    description: 'Chăm sóc nhãn hàng sau ký kết (Account Care), điều phối duyệt bài PR/video & đo hài lòng.',
  },
  {
    id: 'kv5-marketing',
    floor: 2,
    zoneNumber: 5,
    icon: '🎨',
    name: 'Phòng Marketing',
    wing: 'Khối Kinh Doanh – Khách Hàng',
    x: -14.25,
    z: -13,
    width: 13.5,
    depth: 5,
    floorColor: 0xf0ecfa,
    accentColor: 0x8b5cf6,
    pastelHex: '#EDE9FE',
    cameraPos: [-4, 10, -4],
    description: 'Lên ý tưởng viral, thiết kế Key Visual, quay dựng Studio & chạy quảng cáo đa kênh (IMC).',
  },
  {
    id: 'kv6-finance',
    floor: 3,
    zoneNumber: 6,
    icon: '📊',
    name: 'Phòng Tài Chính – Kế Toán',
    wing: 'Khối Vận Hành – Nguồn Lực',
    x: 14.25,
    z: -13,
    width: 13.5,
    depth: 5,
    floorColor: 0xe9f7f2,
    accentColor: 0x10b981,
    pastelHex: '#D1FAE5',
    cameraPos: [24, 10, -4],
    description: 'Quản trị doanh thu hợp đồng truyền thông, quyết toán chi phí sản xuất TVC, booking KOLs & lợi nhuận.',
  },
  {
    id: 'kv7-hr',
    floor: 3,
    zoneNumber: 7,
    icon: '🌸',
    name: 'Phòng Nhân Sự',
    wing: 'Khối Vận Hành – Nguồn Lực',
    x: 14.25,
    z: -6.5,
    width: 13.5,
    depth: 6,
    floorColor: 0xf9edf0,
    accentColor: 0xf43f5e,
    pastelHex: '#FFE4E6',
    cameraPos: [24, 10, 3],
    description: 'Tuyển dụng biên tập viên, designer, editor; quản lý lịch quay/chấm công ekip & tính lương dự án.',
  },
  {
    id: 'kv8-technical',
    floor: 3,
    zoneNumber: 8,
    icon: '🛠️',
    name: 'Phòng Kỹ Thuật',
    wing: 'Khối Vận Hành – Nguồn Lực',
    x: 14.25,
    z: 0.5,
    width: 13.5,
    depth: 6.5,
    floorColor: 0xe9f3fb,
    accentColor: 0x0ea5e9,
    pastelHex: '#E0F2FE',
    cameraPos: [24, 10, 10],
    description: 'Hậu kỳ Video 4K, kỹ xảo VFX/âm thanh, vận hành máy chủ Media NAS & hệ thống đo lường ROI.',
  },
  {
    id: 'kv9-meeting',
    floor: 4,
    zoneNumber: 9,
    icon: '🤝',
    name: 'Phòng Họp',
    wing: 'Trục Tiền Sảnh & Kết Nối',
    x: 0,
    z: -0.5,
    width: 10,
    depth: 8,
    floorColor: 0xe6f6f4,
    accentColor: 0x14b8a6,
    pastelHex: '#CCFBF1',
    cameraPos: [9, 11, 9],
    description: 'Phòng họp Creative Review & Pitching: duyệt Concept và tổng duyệt bản dựng TVC trước bàn giao.',
  },
  {
    id: 'kv10-lounge',
    floor: 1,
    zoneNumber: 10,
    icon: '🌿',
    name: 'Khu Vực Làm Việc Chung',
    wing: 'Trục Tiền Sảnh & Kết Nối',
    x: 11,
    z: 10.5,
    width: 18,
    depth: 8,
    floorColor: 0xedf3f0,
    accentColor: 0x14b8a6,
    pastelHex: '#CCFBF1',
    cameraPos: [18, 11, 22],
    description: 'Không gian Brainstorm ý tưởng viral, Social Listening & kết nối ekip sản xuất truyền thông.',
  },
  {
    id: 'kv11-studio',
    floor: 2,
    zoneNumber: 11,
    icon: '🎥',
    name: 'Studio Quay Phim & Podcast',
    wing: 'Khối Kinh Doanh – Khách Hàng',
    x: 2.5,
    z: -2.0,
    width: 11,
    depth: 11,
    floorColor: 0xf5f3ff,
    accentColor: 0x7c3aed,
    pastelHex: '#EDE9FE',
    cameraPos: [12, 10, 8],
    description: 'Phòng quay TVC, Livestream, thu âm Podcast, đèn chiếu sáng chuyên nghiệp & phông xanh.',
  },
  {
    id: 'kv12-postprod',
    floor: 3,
    zoneNumber: 12,
    icon: '🎞️',
    name: 'Phòng Dựng Phim & Kỹ Xảo VFX',
    wing: 'Khối Vận Hành – Nguồn Lực',
    x: 31.0,
    z: -2.0,
    width: 11,
    depth: 11,
    floorColor: 0xecfeff,
    accentColor: 0x0891b2,
    pastelHex: '#CFFAFE',
    cameraPos: [18, 19, 14],
    description: 'Dựng phim 4K, chỉnh màu Color Grading, kỹ xảo 3D/VFX & xuất bản sản phẩm Video AI.',
  },
];

export function getZoneWorldCenter(zone) {
  return toTowerPos(zone.id, [zone.x, 0, zone.z]);
}

export function getZoneCameraFocus(zone) {
  const fl = getFloorForZone(zone.id);
  const center = getZoneWorldCenter(zone);
  return {
    floor: fl.floor,
    position: [center[0] + 10.5, center[1] + 10.2, center[2] + 13.5],
    target: [center[0], center[1] + 0.9, center[2]],
  };
}

export function validateZoneOverlaps(zones = OFFICE_ZONES) {
  const overlaps = [];
  for (let i = 0; i < zones.length; i++) {
    for (let j = i + 1; j < zones.length; j++) {
      const a = zones[i];
      const b = zones[j];
      if ((a.floor || 1) !== (b.floor || 1)) continue;
      const ca = getZoneWorldCenter(a);
      const cb = getZoneWorldCenter(b);
      const overlapX = Math.abs(ca[0] - cb[0]) < (a.width + b.width) / 2;
      const overlapZ = Math.abs(ca[2] - cb[2]) < (a.depth + b.depth) / 2;
      if (overlapX && overlapZ) {
        overlaps.push([a.id, b.id]);
      }
    }
  }
  return overlaps;
}
