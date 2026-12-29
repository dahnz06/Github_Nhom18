/**
 * Hệ màu nhận diện NOVA ENTERPRISE — Futuristic Corporate Headquarters:
 * - Xanh Navy (#0F172A / #1E3A8A) làm chủ đạo kiến trúc
 * - Xanh điện (#2563EB) & Cyan (#06B6D4) làm điểm nhấn công nghệ tiết chế
 * - Trắng bạc & Xám kim loại (#E2E8F0 / #94A3B8) làm màu phụ nội thất cao cấp
 */
export const NOVA_THEME = {
  brandName: 'NOVA ENTERPRISE',
  colors: {
    navyDark: 0x0f172a,
    navy: 0x1e3a8a,
    electricBlue: 0x2563eb,
    blue: 0x2563eb,
    cyan: 0x06b6d4,
    teal: 0x06b6d4,
    emeraldTeal: 0x14b8a6,
    white: 0xf8fafc,
    silverLight: 0xe2e8f0,
    silver: 0x94a3b8,
    metalSlate: 0x334155,
    // Kiến trúc Futuristic Corporate cân bằng sáng/tối không gây mỏi mắt
    sceneBg: 0x111827,
    plinthBase: 0x0b1220,
    floorBase: 0xe2e8f0,
    floorCorporate: 0xdbe3ed,
    floorTileLine: 0xcbd5e1,
    corridorFloor: 0x1e293b,
    wallExterior: 0xf1f5f9,
    glassTint: 0x7dd3fc,
    glassFrosted: 0xcbd5e1,
    woodLight: 0xcbd5e1,
    woodWarm: 0x334155,
    plantPot: 0xe2e8f0,
    plantGreen: 0x15803d,
    plantLeaf: 0x22c55e,
  },
  hex: {
    navyDark: '#0F172A',
    navy: '#1E3A8A',
    blue: '#2563EB',
    white: '#F8FAFC',
    silver: '#94A3B8',
    silverLight: '#E2E8F0',
    teal: '#06B6D4',
    emeraldTeal: '#14B8A6',
  },
  floorplan: {
    width: 46, // X: -23 .. +23
    depth: 34, // Z: -17 .. +17
    wallHeight: 3.3,
    cutawayWallHeight: 0.72,
    wallThickness: 0.28,
  },
  camera: {
    fov: 32,
    isometricPos: [32, 23, 36],
    isometricTarget: [0, 9.0, 0],
    presets: {
      isometric: {
        label: 'Toàn cảnh Isometric',
        position: [32, 23, 36],
        target: [0, 9.0, 0],
      },
      top: {
        label: 'Nhìn từ trên xuống',
        position: [0, 62, 0.01],
        target: [0, 7.2, 0],
      },
      front: {
        label: 'Góc Chính diện',
        position: [0, 17, 48],
        target: [0, 7.2, 0],
      },
    },
  },
};
