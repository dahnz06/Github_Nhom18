/**
 * Cấu hình Kiến trúc Tòa nhà 4 Tầng — NOVA TECH TOWER:
 * - Tầng 1 (y = 0.0):  KV 1 (Sảnh Lễ Tân) + KV 10 (Khu Làm Việc Chung)
 * - Tầng 2 (y = 4.8):  KV 3 (Kinh Doanh) + KV 4 (CRM) + KV 5 (Marketing)
 * - Tầng 3 (y = 9.6):  KV 6 (Tài Chính) + KV 7 (Nhân Sự) + KV 8 (Kỹ Thuật)
 * - Tầng 4 (y = 14.4): KV 2 (Giám Đốc) + KV 9 (Phòng Họp Liên Phòng)
 *
 * Trục Thang Máy Kính & Cầu Thang Bộ xuyên suốt 4 tầng tại góc Đông-Bắc (X: 16.0, Z: -8.2),
 * đảm bảo không chồng lấn bất kỳ khu vực nào ở cả 4 tầng.
 */
export const FLOOR_HEIGHT = 4.8;
export const TOWER_WIDTH = 42;
export const TOWER_DEPTH = 24;

export const ELEVATOR_CONFIG = {
  cabinX: 16.0,
  cabinZ: -8.2,
  doorX: 12.8,
  doorZ: -8.2,
  corridorX: 1.4,
  stairX: 18.6,
  stairZ: -8.2,
};

export const TOWER_FLOORS = [
  {
    floor: 1,
    y: 0.0,
    label: 'TẦNG 1',
    shortLabel: 'Tầng 1',
    title: 'Đón tiếp & Cộng tác',
    accentHex: '#06B6D4',
    zones: ['kv1-reception', 'kv10-lounge'],
    offset: [0, 0.0, -9.0],
    cameraPos: [25, 16, 26],
    cameraTarget: [0, 1.0, 0],
  },
  {
    floor: 2,
    y: FLOOR_HEIGHT,
    label: 'TẦNG 2',
    shortLabel: 'Tầng 2',
    title: 'Tăng trưởng & Khách hàng',
    accentHex: '#3B82F6',
    zones: ['kv3-sales', 'kv4-crm', 'kv5-marketing', 'kv11-studio'],
    offset: [6.25, FLOOR_HEIGHT, 5.5],
    cameraPos: [20, FLOOR_HEIGHT + 14.5, 22],
    cameraTarget: [-5, FLOOR_HEIGHT + 0.8, 0],
  },
  {
    floor: 3,
    y: FLOOR_HEIGHT * 2,
    label: 'TẦNG 3',
    shortLabel: 'Tầng 3',
    title: 'Vận hành & Kỹ thuật',
    accentHex: '#10B981',
    zones: ['kv6-finance', 'kv7-hr', 'kv8-technical', 'kv12-postprod'],
    offset: [-22.25, FLOOR_HEIGHT * 2, 5.5],
    cameraPos: [20, FLOOR_HEIGHT * 2 + 14.5, 22],
    cameraTarget: [-5, FLOOR_HEIGHT * 2 + 0.8, 0],
  },
  {
    floor: 4,
    y: FLOOR_HEIGHT * 3,
    label: 'TẦNG 4',
    shortLabel: 'Tầng 4',
    title: 'Điều hành & Họp chiến lược',
    accentHex: '#F59E0B',
    zones: ['kv2-director', 'kv9-meeting'],
    offset: [-5.0, FLOOR_HEIGHT * 3, 5.5],
    cameraPos: [20, FLOOR_HEIGHT * 3 + 14.5, 22],
    cameraTarget: [-4, FLOOR_HEIGHT * 3 + 0.8, 0],
  },
];

const ZONE_TO_FLOOR = new Map();
for (const fl of TOWER_FLOORS) {
  for (const zid of fl.zones) {
    ZONE_TO_FLOOR.set(zid, fl);
  }
}

export function getFloorForZone(zoneId) {
  return ZONE_TO_FLOOR.get(zoneId) || TOWER_FLOORS[0];
}

export function getFloorByNumber(floorNum) {
  return TOWER_FLOORS.find((f) => f.floor === floorNum) || TOWER_FLOORS[0];
}

export function getFloorFromY(y = 0) {
  const idx = Math.round(y / FLOOR_HEIGHT);
  return Math.max(1, Math.min(4, idx + 1));
}

export function toTowerPos(zoneId, localPos) {
  const fl = getFloorForZone(zoneId);
  return [
    localPos[0] + fl.offset[0],
    (localPos[1] || 0) + fl.offset[1],
    localPos[2] + fl.offset[2],
  ];
}

export function toTowerPosByFloor(floorNum, localPos) {
  const fl = getFloorByNumber(floorNum);
  return [
    localPos[0] + fl.offset[0],
    (localPos[1] || 0) + fl.offset[1],
    localPos[2] + fl.offset[2],
  ];
}

/**
 * Xác định lối cửa mở (Doorway) & hành lang an toàn của từng phòng trên mỗi tầng
 * để nhân vật KHÔNG BAO GIỜ đi xuyên vách kính hay tủ Server Rack.
 */
function getRoomExitWaypoints(floorNum, pos) {
  const [x, , z] = pos;
  const y = getFloorByNumber(floorNum).y;

  // Tầng 2 (KV 3 Sales, KV 4 CRM, KV 5 Marketing nằm phía Tây x < -1.25; cửa mở ra hành lang x = 0.8)
  if (floorNum === 2 && x < -0.8) {
    let doorZ = 3.7; // Cửa KV 3 (Sales)
    if (z < -5.2) doorZ = -8.7; // Cửa KV 5 (Marketing)
    else if (z < 1.8) doorZ = -2.7; // Cửa KV 4 (CRM)
    return [
      [x, y, doorZ],
      [-1.25, y, doorZ],
      [0.8, y, doorZ],
    ];
  }

  // Tầng 3 (KV 6 Finance, KV 7 HR, KV 8 Tech nằm giữa x: -14.75..-1.25; cửa mở phía Tây x = -14.75 -> hành lang Tây x = -16.6 -> hành lang Nam z = 10.2)
  if (floorNum === 3 && x > -15.2 && x < -0.5) {
    let doorZ = 3.7; // Cửa KV 8 (Tech)
    if (z < -5.2) doorZ = -8.7; // Cửa KV 6 (Finance)
    else if (z < 1.8) doorZ = -2.7; // Cửa KV 7 (HR)
    return [
      [x, y, doorZ],
      [-14.75, y, doorZ],
      [-16.6, y, doorZ],
      [-16.6, y, 10.2],
      [1.4, y, 10.2],
    ];
  }

  // Tầng 4 (KV 2 Giám đốc: cửa Nam tại [-5.0, y, -2.5]; KV 9 Phòng Họp: cửa Bắc [-5.0, y, 1.0] & cửa Nam [-5.0, y, 9.0])
  if (floorNum === 4 && x > -10.2 && x < 0.2) {
    if (z < -2.3) {
      // Trong Phòng Giám đốc (KV 2) -> đi qua cửa chính giữa [-5.0, -2.5] -> hành lang Đông
      return [
        [-5.0, y, Math.min(z, -3.5)],
        [-5.0, y, -0.8],
        [1.4, y, -0.8],
      ];
    }
    if (z >= 0.8 && z <= 9.2) {
      // Trong Phòng Họp (KV 9) -> đi qua cửa Nam [-5.0, 9.0] ra hành lang ngoài [1.4, 10.4]
      return [
        [-5.0, y, Math.max(2.0, Math.min(8.2, z))],
        [-5.0, y, 10.4],
        [1.4, y, 10.4],
      ];
    }
  }

  return [];
}

function dedupeWaypoints(list) {
  const out = [];
  for (const item of list) {
    const prev = out[out.length - 1];
    if (
      prev &&
      prev.isElevator === item.isElevator &&
      Math.hypot(prev.pos[0] - item.pos[0], prev.pos[1] - item.pos[1], prev.pos[2] - item.pos[2]) < 0.22
    ) {
      continue;
    }
    out.push(item);
  }
  return out;
}

/**
 * Sinh chuỗi waypoint di chuyển hợp lý giữa 2 điểm trên tòa nhà 4 tầng:
 * - Luôn đi qua cửa mở (doorway) của từng phòng ban và trục hành lang, KHÔNG xuyên vách kính hay tủ Server.
 * - Khác tầng: ra cửa phòng -> hành lang -> cửa thang máy -> cabin -> trục thang máy -> tầng đích -> cửa phòng đích -> đích.
 */
export function buildCrossFloorWaypoints(startPos, endPos) {
  const startFloor = getFloorFromY(startPos[1]);
  const endFloor = getFloorFromY(endPos[1]);
  const startY = getFloorByNumber(startFloor).y;
  const endY = getFloorByNumber(endFloor).y;
  const { corridorX, doorX, doorZ, cabinX, cabinZ } = ELEVATOR_CONFIG;

  const exitStart = getRoomExitWaypoints(startFloor, startPos);
  const exitEnd = getRoomExitWaypoints(endFloor, endPos).reverse();

  if (startFloor === endFloor) {
    // Nếu 2 điểm rất gần trong cùng 1 phòng thì đi thẳng, ngược lại đi qua cửa & hành lang
    const sameRoomDist = Math.hypot(startPos[0] - endPos[0], startPos[2] - endPos[2]);
    if (sameRoomDist < 4.5 && exitStart.length === 0 && exitEnd.length === 0) {
      return [{ pos: [endPos[0], endY, endPos[2]], isElevator: false }];
    }

    // Trường hợp đặc biệt Tầng 4: KV 2 (Giám đốc) <-> KV 9 (Phòng Họp) đi thẳng qua cửa thông giữa 2 phòng [-5.0]
    if (
      startFloor === 4 &&
      startPos[0] > -10.2 && startPos[0] < 0.2 &&
      endPos[0] > -10.2 && endPos[0] < 0.2 &&
      ((startPos[2] < -2.3 && endPos[2] >= 0.8 && endPos[2] <= 9.2) ||
        (endPos[2] < -2.3 && startPos[2] >= 0.8 && startPos[2] <= 9.2))
    ) {
      return dedupeWaypoints([
        { pos: [-5.0, startY, startPos[2] < 0 ? -3.0 : 1.6], isElevator: false },
        { pos: [-5.0, startY, -0.8], isElevator: false },
        { pos: [-5.0, endY, endPos[2] < 0 ? -3.0 : 1.6], isElevator: false },
        { pos: [endPos[0], endY, endPos[2]], isElevator: false },
      ]);
    }

    const pts = [];
    for (const p of exitStart) pts.push({ pos: p, isElevator: false });
    if (exitStart.length > 0 && exitEnd.length > 0) {
      const a = exitStart[exitStart.length - 1];
      const b = exitEnd[0];
      pts.push({ pos: [corridorX, startY, a[2]], isElevator: false });
      pts.push({ pos: [corridorX, endY, b[2]], isElevator: false });
    }
    for (const p of exitEnd) pts.push({ pos: p, isElevator: false });
    pts.push({ pos: [endPos[0], endY, endPos[2]], isElevator: false });
    return dedupeWaypoints(pts);
  }

  const pts = [];
  // Bước 1: Rời phòng qua cửa mở -> hành lang -> cửa thang máy tầng hiện tại
  for (const p of exitStart) pts.push({ pos: p, isElevator: false });
  const startCorridorZ = exitStart.length > 0 ? exitStart[exitStart.length - 1][2] : startPos[2];
  pts.push({ pos: [corridorX, startY, startCorridorZ], isElevator: false });
  pts.push({ pos: [corridorX, startY, doorZ], isElevator: false });
  pts.push({ pos: [doorX, startY, doorZ], isElevator: false });

  // Bước 2: Bước vào cabin thang máy kính & di chuyển trục đứng tới tầng đích
  pts.push({ pos: [cabinX, startY, cabinZ], isElevator: false });
  pts.push({ pos: [cabinX, endY, cabinZ], isElevator: true });

  // Bước 3: Bước ra cửa thang máy tầng đích -> hành lang -> vào đúng cửa phòng đích
  pts.push({ pos: [doorX, endY, doorZ], isElevator: false });
  pts.push({ pos: [corridorX, endY, doorZ], isElevator: false });
  const endCorridorZ = exitEnd.length > 0 ? exitEnd[0][2] : endPos[2];
  pts.push({ pos: [corridorX, endY, endCorridorZ], isElevator: false });
  for (const p of exitEnd) pts.push({ pos: p, isElevator: false });
  pts.push({ pos: [endPos[0], endY, endPos[2]], isElevator: false });

  return dedupeWaypoints(pts);
}
