/**
 * Hệ thống Neo Ghế (Chair Slot System) quản lý toàn bộ ghế làm việc & ghế họp tại 10 khu vực:
 * - Mỗi ghế có chairId, zoneId, sitPosition, entryPosition, facingDirection, occupiedBy.
 * - Đảm bảo tuyệt đối không có 2 nhân vật (nhân sự hoặc AI Agent) ngồi trùng cùng 1 ghế.
 */
export class ChairManager {
  constructor() {
    this.chairs = new Map();
  }

  clear() {
    this.chairs.clear();
  }

  registerChair({ id, zoneId, sitPosition, entryPosition, facingDirection, kind = 'desk' }) {
    if (!id) return null;
    const chair = {
      id,
      zoneId,
      kind,
      sitPosition: [...sitPosition],
      entryPosition: [...entryPosition],
      facingDirection,
      occupiedBy: null,
    };
    this.chairs.set(id, chair);
    return chair;
  }

  getChair(chairId) {
    return this.chairs.get(chairId) || null;
  }

  getAllChairs() {
    return Array.from(this.chairs.values());
  }

  getChairsInZone(zoneId) {
    return Array.from(this.chairs.values()).filter((c) => c.zoneId === zoneId);
  }

  claimChair(chairId, occupantId) {
    const chair = this.chairs.get(chairId);
    if (!chair) return null;
    if (chair.occupiedBy && chair.occupiedBy !== occupantId) return null;
    // Giải phóng ghế cũ khác nếu occupant đang giữ nhầm
    this.releaseOccupant(occupantId, chairId);
    chair.occupiedBy = occupantId;
    return chair;
  }

  claimNearestChairByPos(zoneId, pos, occupantId, maxDist = 0.65) {
    let best = null;
    let bestDist = maxDist;
    for (const c of this.chairs.values()) {
      if (zoneId && c.zoneId !== zoneId) continue;
      if (c.occupiedBy && c.occupiedBy !== occupantId) continue;
      const d = Math.hypot(c.sitPosition[0] - pos[0], c.sitPosition[2] - pos[2]);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    if (!best) return null;
    return this.claimChair(best.id, occupantId);
  }

  claimNearestFreeChair(zoneId, occupantId, refPos = [0, 0, 0], kind = null) {
    // Nếu occupant đã chiếm sẵn 1 ghế hợp lệ trong zone thì giữ nguyên
    for (const c of this.chairs.values()) {
      if (c.zoneId === zoneId && c.occupiedBy === occupantId && (!kind || c.kind === kind)) {
        return c;
      }
    }
    let best = null;
    let bestDist = Infinity;
    for (const c of this.chairs.values()) {
      if (c.zoneId !== zoneId) continue;
      if (kind && c.kind !== kind) continue;
      if (c.occupiedBy !== null) continue;
      const d = Math.hypot(c.sitPosition[0] - refPos[0], c.sitPosition[2] - refPos[2]);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    if (!best) return null;
    return this.claimChair(best.id, occupantId);
  }

  releaseChair(chairId, occupantId = null) {
    const chair = this.chairs.get(chairId);
    if (!chair) return;
    if (!occupantId || chair.occupiedBy === occupantId) {
      chair.occupiedBy = null;
    }
  }

  releaseOccupant(occupantId, exceptChairId = null) {
    for (const c of this.chairs.values()) {
      if (c.id !== exceptChairId && c.occupiedBy === occupantId) {
        c.occupiedBy = null;
      }
    }
  }
}

export const chairManager = new ChairManager();
