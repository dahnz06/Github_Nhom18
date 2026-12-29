import { OfficeScene } from './scene/OfficeScene.js';
import { EnvironmentBuilder } from './scene/EnvironmentBuilder.js';
import { CityExpansionBuilder, CITY_LANDMARKS } from './scene/CityExpansionBuilder.js';
import { ZoneBuilder } from './scene/ZoneBuilder.js';
import { FurnitureBuilder } from './scene/FurnitureBuilder.js';
import { StaffRenderer } from './scene/StaffRenderer.js';
import { AgentRenderer } from './scene/AgentRenderer.js';
import { TaskRouter } from './agents/TaskRouter.js';
import { HudController } from './ui/HudController.js';
import { DepartmentPanel } from './ui/DepartmentPanel.js';
import { GuidedTourController } from './ui/GuidedTourController.js';
import { zaloService } from './ui/ZaloService.js';
import { enterpriseStore } from './state/EnterpriseStore.js';
import { officeDialogueService } from './ui/OfficeDialogueService.js';
import { SimulationController } from './ui/SimulationController.js';
import { CinematicTourController } from './ui/CinematicTourController.js';
import { FunDemoController } from './ui/FunDemoController.js';
import { VideoRecorderManager } from './ui/VideoRecorderManager.js';
import { chairManager } from './state/ChairManager.js';
import { OFFICE_ZONES, getZoneCameraFocus, validateZoneOverlaps } from './config/zones.js';
import { getFloorFromY } from './config/floors.js';
import { NOVA_STAFF } from './config/staff.js';
import { AGENT_STATUS, STATUS_BADGE_LABELS } from './config/agents.js';
import { AGENT_SKILLS } from './agents/AgentSkills.js';

const container = document.getElementById('canvas-container');
const officeScene = new OfficeScene(container);
const environmentBuilder = new EnvironmentBuilder(officeScene.layers.environment, officeScene);
const cityExpansionBuilder = new CityExpansionBuilder(officeScene.layers.environment);
window.__novaUpdateBillboard = (brand, title, tagline) => {
  environmentBuilder.europeanDiorama?.updateMediaBillboard(brand, title, tagline);
};
const zoneBuilder = new ZoneBuilder(officeScene.layers.zones, officeScene);
const furnitureBuilder = new FurnitureBuilder(officeScene.layers.furniture, officeScene);
const staffRenderer = new StaffRenderer(officeScene.layers.staff, officeScene);
const agentRenderer = new AgentRenderer(officeScene.layers.agents, officeScene);
officeScene.onTick((t, dt) => {
  zoneBuilder.update(t);
  furnitureBuilder.update(t);
  environmentBuilder.update(dt);
  cityExpansionBuilder.update(t);
});

const overlaps = validateZoneOverlaps(OFFICE_ZONES);
if (overlaps.length === 0) {
  console.info(
    `[NOVA] Đã khởi tạo 10 khu vực (0 chồng lấn), ${NOVA_STAFF.length} nhân sự và 7 AI Agent.`
  );
}

const kpiBarEl = document.getElementById('enterprise-kpi-bar');
const healthHudEl = document.getElementById('enterprise-health-hud');
const zoneListEl = document.getElementById('zone-list');
const agentListEl = document.getElementById('agent-list');
const agentDetailEl = document.getElementById('agent-detail');

let selectedAgentId = null;
let selectedStaffId = null;
let selectedZoneId = null;
let followEnabled = false;
let taskRouter = null;
let departmentPanel = null;

function syncUrlState({ agent = null, staff = null, zone = null } = {}) {
  const url = new URL(window.location.href);
  url.searchParams.delete('agent');
  url.searchParams.delete('staff');
  url.searchParams.delete('zone');
  if (agent) url.searchParams.set('agent', agent);
  else if (staff) url.searchParams.set('staff', staff);
  else if (zone) url.searchParams.set('zone', zone);
  window.history.replaceState({}, '', url);
}

// Thống kê nhân sự theo phòng ban từ NOVA_STAFF
const staffCountByZone = OFFICE_ZONES.reduce((acc, z) => {
  acc[z.id] = NOVA_STAFF.filter((p) => p.departmentZoneId === z.id).length;
  return acc;
}, {});

function renderKpiBar() {
  if (!kpiBarEl) return;
  const agents = agentRenderer.getAllAgentStates();
  const activeAgents = agents.filter(
    (a) => a.status === AGENT_STATUS.PROCESSING || a.status === AGENT_STATUS.COORDINATING
  ).length;
  const ov = enterpriseStore.getDirectorOverview();
  const runningTasks = agents.filter((a) => a.status === AGENT_STATUS.PROCESSING).length;

  kpiBarEl.innerHTML = `
    <div class="kpi-chip">👥 Nhân sự: <b>${NOVA_STAFF.length}</b></div>
    <div class="kpi-chip">🏢 Phòng ban: <b>${OFFICE_ZONES.length}</b></div>
    <div class="kpi-chip">🤖 AI Agent: <b>${activeAgents}/${agents.length}</b></div>
    <div class="kpi-chip">⚡ Đang xử lý: <b>${runningTasks}</b></div>
    <div class="kpi-chip">✅ Đơn xong: <b>${ov.deliveredOrders}/${ov.totalOrders}</b></div>
  `;
  renderHealthHud();
}

function renderHealthHud() {
  if (!healthHudEl) return;
  const agents = agentRenderer.getAllAgentStates();
  const h = enterpriseStore.getEnterpriseHealth(agents);
  const stabilityClass = h.systemStabilityPct < 90 ? 'warn' : 'ok';
  const slaClass = h.slaPct < 90 ? 'warn' : 'ok';

  healthHudEl.innerHTML = `
    <div class="health-metric">
      <span class="health-label">💰 Doanh thu ước tính (Demo)</span>
      <strong class="health-val">${h.estimatedRevenueMillion.toLocaleString('vi-VN')} tr VNĐ</strong>
    </div>
    <div class="health-metric ${slaClass}">
      <span class="health-label">🎯 Tỷ lệ SLA</span>
      <strong class="health-val">${h.slaPct}%</strong>
    </div>
    <div class="health-metric">
      <span class="health-label">🤖 Hiệu suất 7 AI</span>
      <strong class="health-val">${h.aiEffPct}%</strong>
    </div>
    <div class="health-metric ${stabilityClass}">
      <span class="health-label">🛡️ Ổn định hệ thống</span>
      <strong class="health-val">${h.systemStabilityPct}%</strong>
    </div>
    ${h.alertLabel ? `<div class="health-alert-badge">${h.alertLabel}</div>` : ''}
  `;
}

function getZoneActivityLabel(zoneId) {
  const agents = agentRenderer.getAllAgentStates();
  const deptAgent = agents.find((a) => a.departmentZoneId === zoneId);
  if (deptAgent && deptAgent.status !== AGENT_STATUS.READY) {
    return deptAgent.status;
  }
  if (zoneId === 'kv9-meeting') return 'Đang họp';
  if (zoneId === 'kv1-reception') return 'Đang trực';
  return 'Hoạt động';
}

function renderZoneList() {
  if (!zoneListEl) return;
  zoneListEl.innerHTML = '';
  OFFICE_ZONES.forEach((zone) => {
    const count = staffCountByZone[zone.id] || 0;
    const statusText = getZoneActivityLabel(zone.id);
    const btn = document.createElement('button');
    btn.className = `zone-item ${selectedZoneId === zone.id ? 'active' : ''}`;
    btn.title = `${zone.wing} — ${zone.description}`;
    btn.innerHTML = `
      <span class="zone-icon-badge" style="background:${zone.pastelHex || '#E0F2FE'}">${zone.icon || '✨'}</span>
      <div class="zone-item-info">
        <div class="zone-item-name">KV ${zone.zoneNumber} · ${zone.name}</div>
        <div class="zone-item-sub"><span>T${zone.floor || 1} · ${count} nhân sự</span><span>${statusText}</span></div>
      </div>
    `;
    btn.addEventListener('click', () => {
      selectedZoneId = zone.id;
      selectedAgentId = null;
      selectedStaffId = null;
      agentRenderer.selectAgent(null);
      staffRenderer.selectStaff(null);
      agentRenderer.setFollowAgent(null);
      const focus = getZoneCameraFocus(zone);
      officeScene.setActiveFloor(focus.floor, false);
      officeScene.focusCamera(focus.position, focus.target);
      zoneBuilder.highlightZone(zone.id);
      presetButtons.forEach((b) => b.classList.remove('active'));
      syncUrlState({ zone: zone.id });
      renderZoneDetail(zone);
      officeDialogueService.speakZoneDialogue(zone.id);
      renderZoneList();
      renderAgentList();
    });
    zoneListEl.appendChild(btn);
  });
}

// Gắn sự kiện cho các nút chuyển góc nhìn Camera
const presetButtons = document.querySelectorAll('[data-camera-preset]');
presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.getAttribute('data-camera-preset');
    selectedZoneId = null;
    officeScene.setActiveFloor(0, false);
    officeScene.setCameraPreset(preset);
    zoneBuilder.highlightZone(null);
    agentRenderer.selectAgent(null);
    staffRenderer.selectStaff(null);
    agentRenderer.setFollowAgent(null);
    presetButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    syncUrlState({});
    renderZoneList();
  });
});

function getLiveAgentMetricText(agentId) {
  const s = enterpriseStore.state;
  const ov = enterpriseStore.getDirectorOverview();
  switch (agentId) {
    case 'nova-director':
      return `Tổng ${ov.totalOrders} đơn · Thu ${ov.cashCollectedMillion.toLocaleString('vi-VN')} tr · ${NOVA_STAFF.length} NV`;
    case 'nova-sales':
      return `${s.orders.length} đơn · ${s.orders.filter((o) => o.deliveryStatus === 'Đã bàn giao').length} đã bàn giao`;
    case 'nova-finance':
      return `Thu ${s.finance.cashCollectedMillion.toLocaleString('vi-VN')} tr · Nợ ${s.finance.receivableDebtMillion} tr`;
    case 'nova-crm':
      return `${s.crmTickets.filter((t) => t.status !== 'Đã xử lý').length} ticket mở / ${s.crmTickets.length} tổng`;
    case 'nova-marketing':
      return `${s.campaigns.length} chiến dịch · ${ov.totalLeads} Leads`;
    case 'nova-hr':
      return `${NOVA_STAFF.length} NV 3D · ${s.employees.length} hồ sơ lương (${ov.totalPayrollMillion} tr)`;
    case 'nova-technical':
      return `${s.techLogs.length} log kiểm định · Server KV 8 ổn định`;
    default:
      return '';
  }
}

function getDirectManager(person) {
  if (!person) return 'Bùi Đức Anh (Giám đốc)';
  if (person.id === 'NV-03') return 'Hội đồng Quản trị NOVA TECH';
  if (person.tier === 'executive' || person.tier === 'lead' || /Trưởng|Kế toán trưởng|Đạo diễn/i.test(person.role)) {
    return 'Bùi Đức Anh (Giám đốc)';
  }
  const head = NOVA_STAFF.find(
    (p) =>
      p.departmentZoneId === person.departmentZoneId &&
      p.id !== person.id &&
      (p.tier === 'lead' || p.tier === 'executive' || /Trưởng|Kế toán trưởng|Đạo diễn/i.test(p.role))
  );
  return head ? `${head.name} (${head.role})` : 'Hoàng Việt Anh (Phó Giám đốc)';
}

function getZoneLeadName(zoneId, roomStaff) {
  const head = roomStaff.find((p) => p.tier === 'lead' || p.tier === 'executive' || /Trưởng|Kế toán trưởng|Đạo diễn/i.test(p.role));
  return head ? `${head.name} (${head.role})` : 'Hoàng Việt Anh (Phó Giám đốc)';
}

function renderZoneDetail(zone) {
  if (!zone || !agentDetailEl) return;
  const roomStaff = NOVA_STAFF.filter((p) => p.departmentZoneId === zone.id);
  const dialogue = officeDialogueService.getDialogue(zone.id);
  const coordAgent = agentRenderer.getAllAgentStates().find((a) => a.departmentZoneId === zone.id);
  const leadName = getZoneLeadName(zone.id, roomStaff);
  const activeCamp = enterpriseStore.state.campaigns?.[0]?.name || 'NOVA B2B Loyalty & Growth';

  agentDetailEl.innerHTML = `
    <div class="agent-detail-title">${zone.icon || '🏢'} KV ${zone.zoneNumber} · ${zone.name}</div>
    <div class="agent-detail-sub">${zone.description}</div>
    <div class="agent-detail-meta" style="margin-top:4px;">
      <div><strong>Trưởng bộ phận:</strong> ${leadName}</div>
      <div><strong>Trạng thái:</strong> ${getZoneActivityLabel(zone.id)} · <strong>Nhân sự:</strong> ${roomStaff.length} người</div>
      <div><strong>Dự án liên quan:</strong> ${activeCamp}</div>
    </div>
    <div class="staff-collab-box" style="margin-top:6px;">
      <div class="staff-collab-head">👥 Nhân sự đang làm việc (${roomStaff.length} người)</div>
      <div style="display:flex; flex-direction:column; gap:4px; max-height:130px; overflow-y:auto; margin-top:4px;">
        ${roomStaff
          .map(
            (p) => `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:11px; padding:4px 6px; background:#f8fafc; border-radius:6px; border:1px solid #e2e8f0;">
              <div>
                <strong>${p.name}</strong> <span style="color:#64748b;">(${p.role})</span><br/>
                <span style="color:#0284c7;">⚡ ${p.status}:</span> ${p.currentTask}
              </div>
              <button type="button" class="staff-peer-chip" data-zone-staff-id="${p.id}">👁️ Xem</button>
            </div>`
          )
          .join('')}
      </div>
    </div>
    <div class="staff-collab-box" style="margin-top:6px; background:#0f172a; color:#f8fafc; border-color:#06b6d4;">
      <div class="staff-collab-head" style="color:#38bdf8;">💬 Hội thoại mô phỏng thực tế trong phòng</div>
      ${dialogue
        .map(
          (d) =>
            `<div style="font-size:11px; margin-top:3px;"><strong style="color:#67e8f9;">${d.speaker}:</strong> "${d.line}"</div>`
        )
        .join('')}
      <div style="display:flex; gap:6px; margin-top:6px;">
        <button id="replay-zone-voice-btn" class="hud-btn active" style="flex:1; font-size:11px;">🔊 Nghe lại hội thoại</button>
        <button id="stop-zone-voice-btn" class="hud-btn" style="font-size:11px;">⏹ Tắt tiếng</button>
      </div>
    </div>
    ${
      coordAgent
        ? `<button id="open-zone-dept-btn" class="hud-btn active" style="width:100%; margin-top:6px;">📊 Mở bảng điều khiển ${coordAgent.name}</button>`
        : ''
    }
  `;

  agentDetailEl.querySelectorAll('[data-zone-staff-id]').forEach((b) => {
    b.addEventListener('click', () => selectAndFocusStaff(b.getAttribute('data-zone-staff-id')));
  });
  document.getElementById('replay-zone-voice-btn')?.addEventListener('click', () => {
    officeDialogueService.speakZoneDialogue(zone.id);
  });
  document.getElementById('stop-zone-voice-btn')?.addEventListener('click', () => {
    officeDialogueService.stop();
  });
  document.getElementById('open-zone-dept-btn')?.addEventListener('click', () => {
    departmentPanel.open(coordAgent.id);
  });
}

function renderStaffDetail(staffId) {
  const person = staffRenderer.getStaffById(staffId);
  if (!person) return;
  officeDialogueService.speakStaffLine(person);
  const zone = OFFICE_ZONES.find((z) => z.id === person.departmentZoneId);
  const allAgents = agentRenderer.getAllAgentStates();
  const coordAgent =
    allAgents.find((a) => a.departmentZoneId === person.departmentZoneId) ||
    agentRenderer.getAgentState('nova-director');
  const isDirectRoomAgent = coordAgent && coordAgent.departmentZoneId === person.departmentZoneId;
  const coordBadge = coordAgent
    ? STATUS_BADGE_LABELS[coordAgent.status] || coordAgent.status
    : '✨ Sẵn sàng';
  const peers = NOVA_STAFF.filter(
    (p) => p.departmentZoneId === person.departmentZoneId && p.id !== person.id
  );

  const managerName = getDirectManager(person);
  const initials = person.name
    .split(' ')
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  agentDetailEl.innerHTML = `
    <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
      <div style="width:36px; height:36px; border-radius:50%; background:linear-gradient(135deg,#1e3a8a,#06b6d4); color:#fff; display:grid; place-items:center; font-weight:800; font-size:13px; flex-shrink:0;">${initials}</div>
      <div>
        <div class="agent-detail-title" style="margin:0;">${person.id} · ${person.name}</div>
        <div class="agent-detail-sub" style="margin:0;">${person.role}</div>
      </div>
    </div>
    <div class="agent-detail-meta">
      <div><strong>Phòng ban:</strong> ${zone ? `KV ${zone.zoneNumber} · ${zone.name}` : person.deptName}</div>
      <div><strong>Quản lý trực tiếp:</strong> ${managerName}</div>
      <div><strong>Trạng thái:</strong> ${person.status}</div>
      <div><strong>Công việc:</strong> ${person.currentTask}</div>
    </div>
    <div class="staff-collab-box">
      <div class="staff-collab-head">🔗 Phối hợp AI (${isDirectRoomAgent ? 'Phụ trách phòng' : 'Điều phối tổng'})</div>
      <div>🤖 <strong>${coordAgent ? coordAgent.name : 'NOVA Director'}</strong> · ${coordBadge}</div>
      <div><strong>Tác vụ AI:</strong> ${coordAgent?.currentTask || 'Trực điều phối hệ thống'}</div>
      <div class="staff-peers-line">
        <strong>Cùng phòng (${peers.length}):</strong>
        ${
          peers.length > 0
            ? peers
                .map((p) => `<button type="button" class="staff-peer-chip" data-peer-id="${p.id}">${p.name}</button>`)
                .join('')
            : '<span>Độc lập</span>'
        }
      </div>
    </div>
    <div class="agent-detail-actions">
      <button id="focus-staff-zone-btn" class="hud-btn" style="flex:1">🏢 Phòng ban</button>
      <button id="follow-staff-btn" class="hud-btn ${followStaffId === staffId ? 'active' : ''}" style="flex:1">🎥 Theo dõi NV</button>
      ${
        coordAgent
          ? `<button id="open-coord-agent-btn" class="hud-btn active" style="flex:1">🤖 ${coordAgent.shortName || coordAgent.name}</button>`
          : ''
      }
    </div>
    ${
      coordAgent && AGENT_SKILLS[coordAgent.id]
        ? `<button id="run-room-skill-btn" class="hud-btn" style="width:100%">⚡ Chạy Skill ${coordAgent.shortName || coordAgent.name}</button>`
        : ''
    }
  `;

  document.getElementById('focus-staff-zone-btn')?.addEventListener('click', () => {
    followStaffId = null;
    if (zone) {
      const focus = getZoneCameraFocus(zone);
      officeScene.setActiveFloor(focus.floor, false);
      officeScene.focusCamera(focus.position, focus.target);
      zoneBuilder.highlightZone(zone.id);
    }
  });

  document.getElementById('follow-staff-btn')?.addEventListener('click', () => {
    followStaffId = followStaffId === staffId ? null : staffId;
    renderStaffDetail(staffId);
  });

  document.getElementById('open-coord-agent-btn')?.addEventListener('click', () => {
    if (coordAgent) selectAndFocusAgent(coordAgent.id);
  });

  document.getElementById('run-room-skill-btn')?.addEventListener('click', () => {
    if (coordAgent) {
      hudController?._setConsoleExpanded(true);
      taskRouter?.runAgentSkill(coordAgent.id);
    }
  });

  agentDetailEl.querySelectorAll('.staff-peer-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const peerId = btn.dataset.peerId;
      if (peerId) selectAndFocusStaff(peerId);
    });
  });
}

function renderAgentDetail(agentId) {
  const agent = agentRenderer.getAgentState(agentId);
  if (!agent) return;
  const zone = OFFICE_ZONES.find((z) => z.id === agent.departmentZoneId);
  const badgeText = STATUS_BADGE_LABELS[agent.status] || agent.status;
  const liveMetric = getLiveAgentMetricText(agentId);
  const skill = AGENT_SKILLS[agentId];
  const historyHtml =
    agent.taskHistory && agent.taskHistory.length > 0
      ? agent.taskHistory
          .slice(0, 4)
          .map((h) => `<div class="agent-history-item">[${h.time}] ${h.text}</div>`)
          .join('')
      : '<div class="agent-history-item">Chưa có nhiệm vụ nào được giao trong phiên.</div>';

  agentDetailEl.innerHTML = `
    <div class="agent-detail-title">🤖 ${agent.name}</div>
    <div class="agent-detail-sub">${zone ? `KV ${zone.zoneNumber} · ${zone.name}` : agent.roleTitle}</div>
    ${
      agent.activeSkillName
        ? `<div class="active-skill-pill">⚡ Đang chạy Skill: ${agent.activeSkillName}</div>`
        : ''
    }
    <div class="agent-detail-meta">
      <div><strong>Trạng thái:</strong> ${badgeText}</div>
      <div><strong>Số liệu:</strong> ${liveMetric}</div>
      <div><strong>Nhiệm vụ:</strong> ${agent.currentTask || 'Trực điều phối hệ thống'}</div>
    </div>
    ${
      skill
        ? `<div class="agent-skill-box">
             <div class="agent-skill-name">${skill.name}</div>
             <div class="agent-skill-mech">${skill.mechanism}</div>
             <button id="run-agent-skill-btn" class="hud-btn active" style="width:100%; margin-top:6px;">⚡ Chạy Skill riêng</button>
           </div>`
        : ''
    }
    <div class="agent-history-list">
      <strong>Lịch sử nhiệm vụ:</strong>
      ${historyHtml}
    </div>
    <div class="agent-detail-actions">
      <button id="open-agent-dept-btn" class="hud-btn" style="flex:1">📊 Nghiệp vụ</button>
      <button id="follow-agent-btn" class="hud-btn ${followEnabled ? 'active' : ''}">
        ${followEnabled ? '🎯 Đang bám' : '🎯 Theo dõi'}
      </button>
    </div>
    <div class="agent-direct-form">
      <input id="direct-agent-input" class="agent-direct-input" type="text" placeholder="Giao việc / nhập số liệu cho ${agent.shortName || agent.name}..." />
      <button id="direct-agent-send" class="hud-btn active">Giao</button>
    </div>
  `;

  document.getElementById('run-agent-skill-btn')?.addEventListener('click', () => {
    const customInputEl = document.getElementById('direct-agent-input');
    const customPrompt = customInputEl?.value?.trim() || '';
    if (customInputEl && customPrompt) customInputEl.value = '';
    hudController?._setConsoleExpanded(true);
    taskRouter?.runAgentSkill(agentId, customPrompt);
  });

  document.getElementById('open-agent-dept-btn')?.addEventListener('click', () => {
    departmentPanel?.open(agentId);
  });

  document.getElementById('follow-agent-btn')?.addEventListener('click', () => {
    followEnabled = !followEnabled;
    agentRenderer.setFollowAgent(followEnabled ? agentId : null);
    renderAgentDetail(agentId);
  });

  const directInput = document.getElementById('direct-agent-input');
  const directSend = document.getElementById('direct-agent-send');
  const submitDirect = () => {
    const val = directInput?.value.trim();
    if (!val || !taskRouter) return;
    directInput.value = '';
    taskRouter.sendDirectTask(agentId, val);
  };
  directSend?.addEventListener('click', submitDirect);
  directInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitDirect();
  });
}

function selectAndFocusStaff(staffId) {
  const person = staffRenderer.getStaffById(staffId);
  if (!person) return;
  selectedStaffId = staffId;
  selectedAgentId = null;
  agentRenderer.selectAgent(null);
  agentRenderer.setFollowAgent(null);
  staffRenderer.selectStaff(staffId);

  const worldPos = staffRenderer.getStaffWorldPosition(staffId) || person.worldPos || person.position3D;
  const zone = OFFICE_ZONES.find((z) => z.id === person.departmentZoneId);
  selectedZoneId = person.departmentZoneId;
  const targetFloor = zone?.floor || getFloorFromY(worldPos[1]);
  officeScene.setActiveFloor(targetFloor, false);
  officeScene.focusCamera(
    [worldPos[0] + 5.2, worldPos[1] + 7.6, worldPos[2] + 6.8],
    [worldPos[0], worldPos[1] + 1.0, worldPos[2]]
  );
  if (zone) zoneBuilder.highlightZone(zone.id);

  renderStaffDetail(staffId);
  syncUrlState({ staff: staffId });
  renderAgentList();
  renderZoneList();
}

function selectAndFocusAgent(agentId) {
  const agent = agentRenderer.getAgentState(agentId);
  if (!agent) return;

  selectedAgentId = agentId;
  selectedStaffId = null;
  staffRenderer.selectStaff(null);
  agentRenderer.selectAgent(agentId);
  if (followEnabled) {
    agentRenderer.setFollowAgent(agentId);
  }

  const worldPos = agentRenderer.getAgentWorldPosition(agentId) || agent.homePos3D || agent.position3D;
  const zone = OFFICE_ZONES.find((z) => z.id === agent.departmentZoneId);
  selectedZoneId = agent.departmentZoneId;
  const targetFloor = getFloorFromY(worldPos[1]);
  officeScene.setActiveFloor(targetFloor, false);
  officeScene.focusCamera(
    [worldPos[0] + 6.2, worldPos[1] + 8.8, worldPos[2] + 7.8],
    [worldPos[0], worldPos[1] + 1.0, worldPos[2]]
  );
  if (zone) zoneBuilder.highlightZone(zone.id);

  renderAgentDetail(agentId);
  syncUrlState({ agent: agentId });
  renderAgentList();
  renderZoneList();
}

function renderAgentList() {
  agentListEl.innerHTML = '';
  for (const agent of agentRenderer.getAllAgentStates()) {
    const badgeText = STATUS_BADGE_LABELS[agent.status] || agent.status;
    const shortLabel = agent.shortName || agent.name.replace('NOVA ', '');
    const card = document.createElement('button');
    card.className = `agent-card ${selectedAgentId === agent.id ? 'active' : ''}`;
    card.title = agent.roleTitle;
    card.innerHTML = `
      <div class="agent-card-header">
        <div class="agent-name-wrap">
          <span class="agent-avatar-dot" style="background:${agent.pastelHex || '#E0F2FE'}">${agent.icon || '✨'}</span>
          <span class="agent-card-name">${shortLabel}</span>
          <span class="agent-card-dept">· ${agent.shortDept || ''}</span>
        </div>
        <span class="agent-status-pill" data-status="${agent.status}">${badgeText}</span>
      </div>
    `;
    card.addEventListener('click', () => selectAndFocusAgent(agent.id));
    agentListEl.appendChild(card);
  }
  if (selectedAgentId && !document.activeElement?.closest('#agent-detail')) {
    renderAgentDetail(selectedAgentId);
  }
  renderKpiBar();
  renderZoneList();
}

// Hover & Click trực tiếp trên cả 7 AI Agent lẫn 28 Nhân viên trong không gian 3D
let pointerDownPos = null;
const canvasEl = officeScene.renderer.domElement;

canvasEl.addEventListener('pointermove', (e) => {
  if (e.buttons !== 0) return;
  const rect = canvasEl.getBoundingClientRect();
  const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  const hitAgentId = agentRenderer.getAgentAtPointer(ndcX, ndcY);
  const hitStaffId = hitAgentId ? null : staffRenderer.getStaffAtPointer(ndcX, ndcY);
  agentRenderer.setHoveredAgent(hitAgentId);
  staffRenderer.setHoveredStaff(hitStaffId);
  canvasEl.style.cursor = hitAgentId || hitStaffId ? 'pointer' : 'grab';
});

canvasEl.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});
canvasEl.addEventListener('pointerup', (e) => {
  if (!pointerDownPos) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  pointerDownPos = null;
  if (dist > 6) return;

  const rect = canvasEl.getBoundingClientRect();
  const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  const hitAgentId = agentRenderer.getAgentAtPointer(ndcX, ndcY);
  if (hitAgentId) {
    selectAndFocusAgent(hitAgentId);
    return;
  }
  const hitStaffId = staffRenderer.getStaffAtPointer(ndcX, ndcY);
  if (hitStaffId) {
    selectAndFocusStaff(hitStaffId);
    return;
  }
  const hitLandmark = environmentBuilder.europeanDiorama?.getInteractiveAtPointer(ndcX, ndcY, officeScene.camera);
  if (hitLandmark) {
    showOutdoorCallout(hitLandmark);
    return;
  }
  const hitZoneId = zoneBuilder.getZoneAtPointer(ndcX, ndcY);
  if (hitZoneId) {
    const z = OFFICE_ZONES.find((item) => item.id === hitZoneId);
    if (z) {
      selectedZoneId = z.id;
      const focus = getZoneCameraFocus(z);
      officeScene.setActiveFloor(focus.floor, false);
      officeScene.focusCamera(focus.position, focus.target);
      zoneBuilder.highlightZone(z.id);
      renderZoneDetail(z);
      syncUrlState({ zone: z.id });
      renderZoneList();
    }
  }
});

const outdoorCalloutEl = document.getElementById('outdoor-callout');
function showOutdoorCallout(lm) {
  if (!lm) return;
  zoneBuilder.highlightZone(null);
  officeScene.focusCamera(lm.camPos, lm.camTarget, 950);
  if (!outdoorCalloutEl) return;
  outdoorCalloutEl.classList.remove('hidden');
  outdoorCalloutEl.innerHTML = `
    <div class="outdoor-callout-head">
      <span>${lm.title}</span>
      <button id="outdoor-callout-close" class="hud-btn sidebar-mini-btn" style="background:#1e293b;color:#cbd5e1;">✕</button>
    </div>
    <div class="outdoor-callout-desc">${lm.desc}</div>
    <div class="outdoor-callout-actions">
      <button id="outdoor-callout-act" class="hud-btn active" style="background:linear-gradient(135deg,#0284c7,#06b6d4);color:#fff;">${lm.actionLabel}</button>
      <button id="outdoor-callout-rec" class="hud-btn" style="background:#dc2626;color:#fff;">⏺️ Quay góc này</button>
    </div>
  `;
  document.getElementById('outdoor-callout-close')?.addEventListener('click', () => {
    outdoorCalloutEl.classList.add('hidden');
  });
  document.getElementById('outdoor-callout-act')?.addEventListener('click', () => {
    if (lm.actionType === 'open-video-studio') {
      departmentPanel.open('ai-video-studio');
    } else if (lm.actionType === 'metro-chime') {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [523.25, 659.25].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.22);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.35);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.22);
          osc.stop(ctx.currentTime + i * 0.22 + 0.36);
        });
      } catch {}
    } else {
      environmentBuilder.europeanDiorama?.triggerLandmarkAction(lm.actionType);
    }
  });
  document.getElementById('outdoor-callout-rec')?.addEventListener('click', () => {
    outdoorCalloutEl.classList.add('hidden');
    document.getElementById('quick-record-3d-btn')?.click();
  });
}

let lastHoverCheck = 0;
canvasEl.addEventListener('pointermove', (e) => {
  const now = performance.now();
  if (now - lastHoverCheck < 75) return;
  lastHoverCheck = now;
  const rect = canvasEl.getBoundingClientRect();
  const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  const interactive =
    agentRenderer.getAgentAtPointer(ndcX, ndcY) ||
    staffRenderer.getStaffAtPointer(ndcX, ndcY) ||
    environmentBuilder.europeanDiorama?.getInteractiveAtPointer(ndcX, ndcY, officeScene.camera);
  canvasEl.style.cursor = interactive ? 'pointer' : 'grab';
});

let hudController = null;
taskRouter = new TaskRouter({
  agentRenderer,
  officeScene,
  zoneBuilder,
  furnitureBuilder,
  onLog: (entry) => hudController?.appendLog(entry),
  onStateChange: () => renderAgentList(),
  onWorkflowComplete: (meta) => {
    if (zaloService.getConfig().autoSendAfterWorkflow) {
      hudController?.sendCurrentReportToZalo(meta);
    }
  },
});
hudController = new HudController({ taskRouter, agentRenderer });
departmentPanel = new DepartmentPanel({
  taskRouter,
  onSelectStaff: (staffId) => selectAndFocusStaff(staffId),
});

renderAgentList();
renderZoneList();
renderKpiBar();

const bootParams = new URLSearchParams(window.location.search);
const bootAgent = bootParams.get('agent');
const bootStaff = bootParams.get('staff');
const bootZone = bootParams.get('zone');
if (bootAgent && agentRenderer.getAgentState(bootAgent)) {
  selectAndFocusAgent(bootAgent);
} else if (bootStaff && staffRenderer.getStaffById(bootStaff)) {
  selectAndFocusStaff(bootStaff);
} else if (bootZone) {
  const z = OFFICE_ZONES.find((item) => item.id === bootZone);
  if (z) {
    selectedZoneId = z.id;
    const focus = getZoneCameraFocus(z);
    officeScene.setActiveFloor(focus.floor, false);
    officeScene.focusCamera(focus.position, focus.target);
    zoneBuilder.highlightZone(z.id);
    renderZoneList();
  }
}

document.getElementById('open-video-studio-btn')?.addEventListener('click', () => {
  departmentPanel.open('ai-video-studio');
});

document.getElementById('open-dept-panel-btn')?.addEventListener('click', () => {
  departmentPanel.open(selectedAgentId || 'nova-director');
});

document.getElementById('open-staff-dir-btn')?.addEventListener('click', () => {
  departmentPanel.open('staff-directory');
});

const weatherBtn = document.getElementById('toggle-weather-btn');
if (weatherBtn) {
  const weatherOrder = ['clear', 'spring', 'autumn', 'winter', 'rain'];
  const weatherLabels = {
    clear: '☀️ Mùa Hạ',
    spring: '🌸 Mùa Xuân',
    autumn: '🍁 Mùa Thu',
    winter: '❄️ Mùa Đông',
    rain: '🌧️ Mưa Pixel',
  };
  weatherBtn.textContent = weatherLabels.clear;
  weatherBtn.addEventListener('click', () => {
    const idx = weatherOrder.indexOf(environmentBuilder.weatherMode || 'clear');
    const nextW = weatherOrder[(idx + 1) % weatherOrder.length];
    environmentBuilder.setWeatherMode(nextW);
    weatherBtn.textContent = weatherLabels[nextW];
    weatherBtn.classList.toggle('active', nextW !== 'clear');
  });
}

const atmosphereBtn = document.getElementById('toggle-atmosphere-btn');
if (atmosphereBtn) {
  const modeOrder = ['day', 'sunset', 'night'];
  const modeLabels = {
    day: '☀️ Ban ngày',
    sunset: '🌇 Hoàng hôn',
    night: '🌙 Ban đêm',
  };
  atmosphereBtn.addEventListener('click', () => {
    const idx = modeOrder.indexOf(officeScene.atmosphereMode);
    const nextMode = modeOrder[(idx + 1) % modeOrder.length];
    officeScene.setAtmosphereMode(nextMode);
    environmentBuilder.setAtmosphereMode(nextMode);
    atmosphereBtn.textContent = modeLabels[nextMode];
    atmosphereBtn.classList.toggle('active', nextMode !== 'day');
  });
}

const tourBtn = document.getElementById('toggle-tour-btn');
const guidedTour = new GuidedTourController({
  officeScene,
  zoneBuilder,
  agentRenderer,
  staffRenderer,
  onToggleTourBtn: (running) => {
    if (!tourBtn) return;
    tourBtn.classList.toggle('active', running);
    tourBtn.textContent = running ? '⏹ Dừng Tour' : '🎬 Tour 3D';
  },
});
tourBtn?.addEventListener('click', () => guidedTour.toggle());

const healthToggleBtn = document.getElementById('toggle-health-hud-btn');
if (healthToggleBtn && healthHudEl) {
  healthToggleBtn.addEventListener('click', () => {
    const hidden = healthHudEl.classList.toggle('hidden');
    healthToggleBtn.classList.toggle('active', !hidden);
  });
}

// Thu gọn / Mở rộng 2 thanh bên & Chế độ Gọn màn hình quay video
const zoneSidebarEl = document.getElementById('zone-sidebar');
const toggleZoneSidebarBtn = document.getElementById('toggle-zone-sidebar-btn');
toggleZoneSidebarBtn?.addEventListener('click', () => {
  const collapsed = zoneSidebarEl?.classList.toggle('collapsed');
  toggleZoneSidebarBtn.textContent = collapsed ? '▶' : '◀';
});

const agentSidebarEl = document.getElementById('agent-sidebar');
const toggleAgentSidebarBtn = document.getElementById('toggle-agent-sidebar-btn');
toggleAgentSidebarBtn?.addEventListener('click', () => {
  const collapsed = agentSidebarEl?.classList.toggle('collapsed');
  toggleAgentSidebarBtn.textContent = collapsed ? '◀' : '▶';
});

const cleanHudBtn = document.getElementById('toggle-clean-hud-btn');
const toggleVideoCleanMode = () => {
  const active = document.body.classList.toggle('video-clean-mode');
  if (cleanHudBtn) {
    cleanHudBtn.classList.toggle('active', active);
    cleanHudBtn.textContent = active ? '👁️ Hiện bảng' : '🎥 Gọn màn hình';
  }
};
cleanHudBtn?.addEventListener('click', toggleVideoCleanMode);
window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.key === 'h' || e.key === 'H') toggleVideoCleanMode();
  else if (['0', '1', '2', '3', '4'].includes(e.key)) officeScene.setActiveFloor(Number(e.key), true);
  else if (e.key === 'n' || e.key === 'N') document.getElementById('toggle-atmosphere-btn')?.click();
  else if (e.key === 'w' || e.key === 'W') document.getElementById('toggle-weather-btn')?.click();
  else if (e.key === 'r' || e.key === 'R') document.getElementById('quick-record-3d-btn')?.click();
});

// Ghi hình trực tiếp khung hình 3D (ưu tiên .mp4, dự phòng .webm, hỗ trợ 720p/1080p, Canvas/Tab & xuất .srt)
const videoRecorder = new VideoRecorderManager();
const quickRecordBtn = document.getElementById('quick-record-3d-btn');
const recordModeSelect = document.getElementById('record-mode-select');
const recordQualitySelect = document.getElementById('record-quality-select');
const recordFormatSelect = document.getElementById('record-format-select');
const recordFullDemoBtn = document.getElementById('record-full-demo-btn');

recordModeSelect?.addEventListener('change', (e) => videoRecorder.setMode(e.target.value));
recordQualitySelect?.addEventListener('change', (e) => videoRecorder.setQuality(e.target.value));
recordFormatSelect?.addEventListener('change', (e) => videoRecorder.setFormat(e.target.value));

quickRecordBtn?.addEventListener('click', () => {
  if (videoRecorder.isRecording) {
    videoRecorder.stop();
    return;
  }
  videoRecorder.setMode(recordModeSelect?.value || 'canvas');
  videoRecorder.setQuality(recordQualitySelect?.value || '720p');
  videoRecorder.start({ fullDemo: false });
});

recordFullDemoBtn?.addEventListener('click', async () => {
  if (videoRecorder.isRecording) {
    if (funDemo.isActive) funDemo.stop();
    videoRecorder.stop();
    return;
  }
  videoRecorder.setMode(recordModeSelect?.value || 'canvas');
  videoRecorder.setQuality(recordQualitySelect?.value || '720p');
  const started = await videoRecorder.start({ fullDemo: true });
  if (started) {
    if (funDemo.isActive) funDemo.stop();
    funDemo.start();
  }
});

// Bộ chọn nhanh từng tầng & chế độ Cả tòa nhà
const floorButtons = document.querySelectorAll('[data-floor]');
const syncFloorButtons = (activeFloor) => {
  floorButtons.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.floor) === activeFloor);
  });
};
officeScene.onFloorChange(syncFloorButtons);
floorButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const fNum = Number(btn.dataset.floor) || 0;
    officeScene.setActiveFloor(fNum, true);
    if (fNum === 0) {
      zoneBuilder.highlightZone(null);
      selectedZoneId = null;
      renderZoneList();
    }
  });
});

// Bộ chọn nhanh khám phá 7 khu vực / địa danh trong Đại Đô Thị Pixel Mở Rộng
const landmarkSelect = document.getElementById('city-landmark-select');
if (landmarkSelect) {
  landmarkSelect.innerHTML = CITY_LANDMARKS.map(
    (lm) => `<option value="${lm.id}">${lm.label}</option>`
  ).join('');
  landmarkSelect.addEventListener('change', () => {
    const lm = CITY_LANDMARKS.find((item) => item.id === landmarkSelect.value);
    if (!lm) return;
    officeScene.setActiveFloor(0, false);
    zoneBuilder.highlightZone(null);
    officeScene.focusCamera(lm.pos, lm.target, 1100);
  });
}

enterpriseStore.subscribe(() => {
  renderKpiBar();
  if (selectedAgentId && !document.activeElement?.closest('#agent-detail')) {
    renderAgentDetail(selectedAgentId);
  }
});

hudController.appendLog({
  time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  sender: '✨ NOVA HQ',
  receiver: 'Người dùng',
  text: `Sẵn sàng! Đã tải **${NOVA_STAFF.length} nhân sự** & **7 AI Agent** trên ${OFFICE_ZONES.length} khu vực. Chọn quy trình hoặc click trực tiếp vào nhân viên/Agent trên 3D.`,
  tag: 'Khởi tạo',
});

// Tìm kiếm & Bộ lọc Nhân viên trực tiếp trên mô hình 3D
const staffSearchInput = document.getElementById('staff-search-input');
const staffFilterSelect = document.getElementById('staff-filter-select');
const staffFilterStatus = document.getElementById('staff-filter-status');
const staffSearchResults = document.getElementById('staff-search-results');

function updateStaffSearchAndFilter() {
  const q = (staffSearchInput?.value || '').trim().toLowerCase();
  const mode = staffFilterSelect?.value || 'all';

  const matches = (p) => {
    const modeOk =
      mode === 'all'
        ? true
        : mode === 'lead'
        ? p.tier === 'lead' || p.tier === 'executive' || /Trưởng|Kế toán trưởng|Đạo diễn/i.test(p.role)
        : mode === 'working'
        ? /làm việc|điều hành|dựng|bấm máy|xử lý|giám sát|kiểm/i.test(p.status)
        : mode === 'walking'
        ? p.posture === 'walking' || /họp|di chuyển/i.test(p.status)
        : p.departmentZoneId === mode;
    if (!modeOk) return false;
    if (!q) return true;
    return `${p.id} ${p.name} ${p.role} ${p.deptName}`.toLowerCase().includes(q);
  };

  const count = staffRenderer.applyFilter(matches);
  if (staffFilterStatus) {
    staffFilterStatus.textContent = mode === 'all' && !q ? '' : `Đang hiển thị ${count}/${NOVA_STAFF.length} nhân sự trên 3D`;
  }
  if (staffSearchResults) {
    if (!q && mode === 'all') {
      staffSearchResults.innerHTML = '';
    } else {
      const list = NOVA_STAFF.filter(matches).slice(0, 6);
      staffSearchResults.innerHTML = list
        .map((p) => `<button type="button" class="staff-search-item" data-find-staff="${p.id}"><b>${p.id}</b> · ${p.name} (${p.role})</button>`)
        .join('');
      staffSearchResults.querySelectorAll('[data-find-staff]').forEach((b) => {
        b.addEventListener('click', () => selectAndFocusStaff(b.getAttribute('data-find-staff')));
      });
    }
  }
}

staffSearchInput?.addEventListener('input', updateStaffSearchAndFilter);
staffSearchInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const first = staffSearchResults?.querySelector('[data-find-staff]');
    if (first) selectAndFocusStaff(first.getAttribute('data-find-staff'));
  }
});
staffFilterSelect?.addEventListener('change', updateStaffSearchAndFilter);

window.addEventListener('nova:toggle-staff-labels', (e) => {
  staffRenderer.setLabelsAlwaysVisible(Boolean(e.detail?.show));
});

const loadingOverlay = document.getElementById('loading-overlay');
if (loadingOverlay) {
  requestAnimationFrame(() => loadingOverlay.classList.add('hidden'));
}

let followStaffId = null;

officeDialogueService.setCallbacks({
  onLineStart: (staffId, _speaker, line) => {
    if (staffId) staffRenderer.showSpeechBubble(staffId, line);
  },
  onSpeakEnd: () => {
    staffRenderer.hideAllSpeechBubbles();
  },
});

const simulationController = new SimulationController({
  officeScene,
  zoneBuilder,
  staffRenderer,
});

const cinematicTour = new CinematicTourController({
  officeScene,
  staffRenderer,
});

const funDemo = new FunDemoController({
  officeScene,
  zoneBuilder,
  agentRenderer,
  environmentBuilder,
  departmentPanel,
  videoRecorder,
});

document.getElementById('open-fun-demo-btn')?.addEventListener('click', () => {
  funDemo.start();
});

document.getElementById('tour-exit-btn')?.addEventListener('click', () => {
  if (funDemo.isActive) funDemo.stop();
});
document.getElementById('tour-next-btn')?.addEventListener('click', () => {
  if (funDemo.isActive) funDemo.runStep(funDemo.stepIndex + 1);
});
document.getElementById('tour-prev-btn')?.addEventListener('click', () => {
  if (funDemo.isActive) funDemo.runStep(Math.max(0, funDemo.stepIndex - 1));
});

document.getElementById('open-cine-tour-btn')?.addEventListener('click', () => {
  cinematicTour.start();
});

// Thu gọn / mở rộng bảng điều khiển Tour 3D & Video 110s ở góc trên trái
const wireCompactToggle = (btnId, overlayId) => {
  const btn = document.getElementById(btnId);
  const ov = document.getElementById(overlayId);
  btn?.addEventListener('click', () => {
    const isCompact = ov?.classList.toggle('compact');
    btn.textContent = isCompact ? '▾' : '▴';
  });
};
wireCompactToggle('cine-compact-btn', 'cine-overlay');
wireCompactToggle('tour-compact-btn', 'tour-overlay');

document.getElementById('open-sim-panel-btn')?.addEventListener('click', () => {
  simulationController.openPanel();
});

officeScene.onTick(() => {
  if (!followStaffId) return;
  const pos = staffRenderer.getStaffWorldPosition(followStaffId);
  if (!pos) return;
  officeScene.focusCamera(
    [pos[0] + 5.2, pos[1] + 7.4, pos[2] + 6.8],
    [pos[0], pos[1] + 1.0, pos[2]]
  );
});

window.novaOffice = {
  officeScene,
  environmentBuilder,
  zoneBuilder,
  furnitureBuilder,
  staffRenderer,
  agentRenderer,
  taskRouter,
  departmentPanel,
  enterpriseStore,
  chairManager,
  renderAgentList,
  selectAndFocusAgent,
  selectAndFocusStaff,
};
