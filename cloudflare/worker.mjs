/**
 * Cloudflare Worker cho NOVA ENTERPRISE 3D:
 * - Phục vụ toàn bộ tài nguyên tĩnh qua binding `env.ASSETS` (Static Assets)
 * - Cung cấp 2 API backend tương thích 100% với frontend hiện tại:
 *   1. /.netlify/functions/ai-agent-brain (Google Gemini Multi-Agent Brain)
 *   2. /.netlify/functions/send-zalo-report (Zalo Bot Platform API)
 */

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
]);

const VALID_AGENTS = new Set([
  'nova-director',
  'nova-sales',
  'nova-crm',
  'nova-marketing',
  'nova-finance',
  'nova-hr',
  'nova-technical',
]);

function jsonRes(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function formatVietnamTime() {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

function sanitizeText(raw, maxLen = 1750) {
  const cleaned = String(raw || '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen - 24) + '\n... (đã rút gọn)';
}

function buildZaloReportText({ reportTitle, agentName, workflowName, content, isDemoData = true }) {
  const title = sanitizeText(reportTitle || 'Báo cáo Vận hành Doanh nghiệp', 160);
  const agent = sanitizeText(agentName || 'NOVA Director', 100);
  const workflow = sanitizeText(workflowName || 'Báo cáo tổng hợp phiên làm việc', 140);
  const body = sanitizeText(content || 'Không có nội dung tóm tắt.', 1500);
  const demoLine = isDemoData
    ? '\n⚠️ Ghi chú: [Demo Data / Mô phỏng] phục vụ trình diễn hệ thống NOVA ENTERPRISE 3D.'
    : '';
  return [
    '[NOVA ENTERPRISE 3D]',
    `📊 ${title}`,
    `🤖 Phụ trách: ${agent}`,
    `🔄 Quy trình: ${workflow}`,
    `🕒 Thời gian: ${formatVietnamTime()} (GMT+7)`,
    '------------------------',
    body,
    '------------------------',
  ].join('\n') + demoLine;
}

function extractRecentChats(apiData) {
  const result = apiData && apiData.result !== undefined ? apiData.result : apiData;
  const list = Array.isArray(result) ? result : result ? [result] : [];
  const chatMap = new Map();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const msg = item.message || item.channel_post || item.edited_message || item;
    const chat = (msg && msg.chat) || item.chat || null;
    const from = (msg && msg.from) || item.from || null;
    const chatId = (chat && (chat.id || chat.chat_id)) || (from && from.id) || item.chat_id || null;
    if (!chatId) continue;
    const idStr = String(chatId);
    const displayName =
      (chat && (chat.title || chat.display_name || chat.name)) ||
      (from && (from.display_name || from.name || from.first_name)) ||
      `Chat ${idStr}`;
    const chatType = (chat && (chat.chat_type || chat.type)) || 'PRIVATE';
    const lastText = (msg && msg.text) || '';
    if (!chatMap.has(idStr)) {
      chatMap.set(idStr, {
        chatId: idStr,
        displayName: String(displayName),
        chatType: String(chatType),
        lastText: String(lastText).slice(0, 80),
        date: (msg && msg.date) || item.date || null,
      });
    }
  }
  return Array.from(chatMap.values());
}

async function handleZaloApi(request, env) {
  const envToken = String(env.ZALO_BOT_TOKEN || '').trim();
  const envChatId = String(env.ZALO_CHAT_ID || '').trim();

  if (request.method === 'GET') {
    return jsonRes(200, {
      ok: true,
      hasToken: Boolean(envToken),
      hasDefaultChatId: Boolean(envChatId),
      defaultChatIdPreview: envChatId ? `${envChatId.slice(0, 4)}***` : null,
      message: envToken
        ? 'Cloudflare Worker đã sẵn sàng kết nối Zalo Bot Platform API.'
        : 'Có thể nhập ZALO_BOT_TOKEN trực tiếp trong popup Cấu hình Zalo.',
    });
  }

  if (request.method !== 'POST') {
    return jsonRes(405, { ok: false, error: 'Method Not Allowed' });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes(400, { ok: false, error: 'Payload JSON không hợp lệ.' });
  }

  const token = envToken || String(body.botToken || '').trim();
  if (!token) {
    return jsonRes(400, {
      ok: false,
      code: 'MISSING_ZALO_TOKEN',
      error: 'Chưa có ZALO_BOT_TOKEN. Hãy nhập Bot Token trong Cấu hình Zalo.',
    });
  }

  const action = String(body.action || 'send-report').trim();

  if (action === 'get-updates') {
    try {
      const resp = await fetch(`https://bot-api.zaloplatforms.com/bot${token}/getUpdates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeout: 7 }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.status === 408 || data?.error_code === 408 || /timeout/i.test(String(data?.description || ''))) {
        return jsonRes(200, { ok: true, chats: [], count: 0, timedOut: true });
      }
      if (!resp.ok || data?.ok === false) {
        return jsonRes(502, {
          ok: false,
          error: `Zalo Bot API báo lỗi khi lấy cập nhật (${data?.description || `HTTP ${resp.status}`}).`,
        });
      }
      const chats = extractRecentChats(data);
      return jsonRes(200, { ok: true, chats, count: chats.length });
    } catch (err) {
      return jsonRes(502, { ok: false, error: `Lỗi kết nối Zalo Bot API: ${err.message}` });
    }
  }

  if (action === 'send-report') {
    const chatId = String(body.chatId || envChatId || '').trim();
    if (!chatId) {
      return jsonRes(400, {
        ok: false,
        code: 'MISSING_CHAT_ID',
        error: 'Chưa có Chat ID nhận báo cáo. Hãy nhập Chat ID trong Cấu hình Zalo.',
      });
    }
    const text = buildZaloReportText(body);
    try {
      const resp = await fetch(`https://bot-api.zaloplatforms.com/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data?.ok === false) {
        return jsonRes(502, {
          ok: false,
          error: `Zalo Bot API từ chối gửi tin (${data?.description || `HTTP ${resp.status}`}).`,
        });
      }
      return jsonRes(200, {
        ok: true,
        chatId,
        sentAt: formatVietnamTime(),
        message: 'Đã gửi báo cáo về Zalo thành công!',
      });
    } catch (err) {
      return jsonRes(502, { ok: false, error: `Không thể kết nối Zalo Bot API: ${err.message}` });
    }
  }

  return jsonRes(400, { ok: false, error: `Action không hỗ trợ: ${action}` });
}

async function callGeminiJson({ apiKey, model, systemInstruction, userPrompt, maxOutputTokens = 650, temperature = 0.45 }) {
  const candidates = [model];
  if (model !== 'gemini-3.5-flash-lite') candidates.push('gemini-3.5-flash-lite');
  if (model !== 'gemini-3.5-flash') candidates.push('gemini-3.5-flash');

  let lastErr = new Error('Không thể gọi Gemini API.');
  for (let attempt = 0; attempt < candidates.length; attempt++) {
    const m = candidates[attempt];
    for (let retry = 0; retry < 2; retry++) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens,
            responseMimeType: 'application/json',
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || '')
            .join('')
            .trim() || '';
        if (!text) throw new Error('Gemini không trả về nội dung.');
        const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
        return JSON.parse(cleaned);
      }

      const msg = data?.error?.message || `HTTP ${res.status}`;
      lastErr = new Error(msg);
      const transient = res.status === 503 || res.status === 429 || /high demand|overloaded|unavailable/i.test(msg);
      if (transient && retry === 0) {
        await new Promise((r) => setTimeout(r, 850));
        continue;
      }
      if (!transient) break;
    }
  }
  throw lastErr;
}

function formatHistory(history) {
  if (!Array.isArray(history) || history.length === 0) return 'Chưa có lịch sử trước đó.';
  return history
    .slice(-6)
    .map((h) => `- [${h.role === 'user' ? 'Người dùng' : h.agentName || 'AI'}]: ${String(h.text || '').slice(0, 220)}`)
    .join('\n');
}

async function handleAiBrainApi(request, env) {
  const envKey = String(env.GEMINI_API_KEY || '').trim();

  if (request.method === 'GET') {
    return jsonRes(200, {
      ok: true,
      hasEnvKey: Boolean(envKey),
      defaultModel: 'gemini-3.5-flash-lite',
      models: Array.from(ALLOWED_MODELS),
    });
  }

  if (request.method !== 'POST') {
    return jsonRes(405, { ok: false, error: 'Method Not Allowed' });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes(400, { ok: false, error: 'Payload JSON không hợp lệ.' });
  }

  const action = String(body.action || '').trim();
  const rawModel = String(body.model || '').trim();
  const model = ALLOWED_MODELS.has(rawModel) ? rawModel : 'gemini-3.5-flash-lite';
  const apiKey = envKey || String(body.apiKey || '').trim();

  if (!apiKey) {
    return jsonRes(400, {
      ok: false,
      code: 'MISSING_API_KEY',
      error: 'Chưa có GEMINI_API_KEY. Hãy nhập API Key trong mục Cấu hình AI.',
    });
  }

  try {
    if (action === 'test') {
      const t0 = Date.now();
      const parsed = await callGeminiJson({
        apiKey,
        model,
        systemInstruction: 'Bạn là trợ lý kiểm thử kết nối của NOVA ENTERPRISE 3D. Trả về JSON {"status":"ok","message":"..."} bằng Tiếng Việt ngắn gọn.',
        userPrompt: 'Xác nhận kết nối Gemini API cho 7 AI Agent NOVA ENTERPRISE thành công trong 1 câu ngắn.',
        maxOutputTokens: 120,
        temperature: 0.2,
      });
      return jsonRes(200, {
        ok: true,
        model,
        latencyMs: Date.now() - t0,
        reply: parsed.message || 'Kết nối Gemini API thành công!',
      });
    }

    if (action === 'route-intent') {
      const message = String(body.message || '').trim();
      const selectedAgentId = VALID_AGENTS.has(body.selectedAgentId) ? body.selectedAgentId : 'nova-director';
      const systemInstruction = `Bạn là Bộ điều phối ý định (Intent Router) của trụ sở NOVA ENTERPRISE 3D gồm 7 AI Agent: nova-director, nova-sales, nova-crm, nova-marketing, nova-finance, nova-hr, nova-technical.
Trả về JSON đúng schema: {"primaryAgentId":"...","involvedAgents":[...],"isCrossDepartment":true/false,"intentSummary":"<=90 ký tự Tiếng Việt"}.`;
      const userPrompt = `Agent đang chọn: ${selectedAgentId}\nLịch sử:\n${formatHistory(body.history)}\nBối cảnh [Demo Data]: ${JSON.stringify(body.enterpriseContext || {}).slice(0, 700)}\nLệnh mới: "${message}"`;
      const parsed = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt, maxOutputTokens: 280, temperature: 0.2 });
      const primaryAgentId = VALID_AGENTS.has(parsed.primaryAgentId) ? parsed.primaryAgentId : selectedAgentId;
      const involvedAgents = Array.isArray(parsed.involvedAgents)
        ? Array.from(new Set(parsed.involvedAgents.filter((id) => VALID_AGENTS.has(id) && id !== primaryAgentId))).slice(0, 6)
        : [];
      return jsonRes(200, {
        ok: true,
        model,
        intent: {
          primaryAgentId,
          involvedAgents,
          isCrossDepartment: Boolean(parsed.isCrossDepartment) && involvedAgents.length > 0,
          intentSummary: String(parsed.intentSummary || 'Phân tích lệnh bằng Gemini AI').slice(0, 120),
        },
      });
    }

    if (action === 'agent-think') {
      const agentName = String(body.agentName || 'NOVA Agent');
      const agentRole = String(body.agentRole || 'Chuyên viên AI');
      const departmentName = String(body.departmentName || 'NOVA ENTERPRISE');
      const message = String(body.message || '').trim();
      const peerResults = Array.isArray(body.peerResults) ? body.peerResults : [];
      const systemInstruction = `Bạn là ${agentName} (${agentRole}) phụ trách ${departmentName} tại NOVA ENTERPRISE 3D. Trả lời 100% Tiếng Việt chuẩn doanh nghiệp, gắn nhãn \`[Demo Data / Mô phỏng]\` với số liệu mô phỏng. Trả về JSON: {"thoughtSteps":["1. ...","2. ...","3. ...","4. ..."],"summaryText":"Markdown gọn đẹp bắt đầu bằng **[${departmentName}]**"}.`;
      const peerBlock = peerResults.length > 0 ? `\nBáo cáo liên phòng:\n${peerResults.map((p) => `- ${p.agentName}: ${p.shortLine}`).join('\n')}` : '';
      const userPrompt = `Lịch sử:\n${formatHistory(body.history)}\nDữ liệu [Demo Data]: ${JSON.stringify(body.enterpriseContext || {}).slice(0, 1100)}${peerBlock}\nYêu cầu: "${message}"`;
      const parsed = await callGeminiJson({ apiKey, model, systemInstruction, userPrompt, maxOutputTokens: 650, temperature: 0.45 });
      return jsonRes(200, {
        ok: true,
        model,
        reasoning: {
          thoughtSteps: Array.isArray(parsed.thoughtSteps) ? parsed.thoughtSteps.map(String).slice(0, 5) : ['1. Phân tích bằng Gemini AI.'],
          summaryText: String(parsed.summaryText || `**[${departmentName}]** Đã hoàn tất phân tích.`).trim(),
          poweredBy: `Gemini (${model})`,
        },
      });
    }

    return jsonRes(400, { ok: false, error: `Action không hỗ trợ: ${action}` });
  } catch (err) {
    return jsonRes(502, { ok: false, error: `Lỗi gọi Gemini API: ${err.message}` });
  }
}

async function handleVietnameseTts(request, env) {
  const url = new URL(request.url);
  let raw = '';
  let clientElKey = '';
  let voiceId = 'pNInz6obpgDQGcFmaJgB'; // Giọng nam Adam chuẩn ElevenLabs (video AI)

  if (request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    raw = String(body.text || '').trim().slice(0, 600);
    clientElKey = String(body.elevenLabsKey || '').trim();
    if (body.voiceId) voiceId = String(body.voiceId).trim();
  } else {
    raw = (url.searchParams.get('text') || '').trim().slice(0, 195);
    clientElKey = (url.searchParams.get('elKey') || '').trim();
  }

  if (!raw) {
    return new Response('Missing text', { status: 400 });
  }

  // 1. Nếu có ElevenLabs API Key (trên Cloudflare env hoặc người dùng nhập) -> Dùng giọng nam ADAM thật (eleven_multilingual_v2)
  const elKey = String(env?.ELEVENLABS_API_KEY || '').trim() || clientElKey;
  if (elKey) {
    try {
      const elResp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        method: 'POST',
        headers: {
          'xi-api-key': elKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: raw,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.48,
            similarity_boost: 0.78,
            style: 0.25,
            use_speaker_boost: true,
          },
        }),
      });
      if (elResp.ok) {
        const buf = await elResp.arrayBuffer();
        return new Response(buf, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'X-TTS-Provider': 'elevenlabs-adam',
            'Cache-Control': 'public, max-age=86400',
          },
        });
      }
    } catch {
      // rơi về fallback Tiếng Việt miễn phí
    }
  }

  // 2. Fallback miễn phí 100% Tiếng Việt chuẩn
  const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=${encodeURIComponent(raw.slice(0, 195))}`;
  try {
    const resp = await fetch(ttsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Referer: 'https://translate.google.com/',
      },
    });
    if (!resp.ok) {
      return new Response('TTS upstream error', { status: 502 });
    }
    const buf = await resp.arrayBuffer();
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'X-TTS-Provider': 'google-vi',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new Response('TTS network error', { status: 502 });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p === '/api/tts-vi') {
      return handleVietnameseTts(request, env);
    }
    if (p === '/.netlify/functions/ai-agent-brain' || p === '/api/ai-agent-brain') {
      return handleAiBrainApi(request, env);
    }
    if (p === '/.netlify/functions/send-zalo-report' || p === '/api/send-zalo-report') {
      return handleZaloApi(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
