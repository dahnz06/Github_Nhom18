/**
 * Netlify Serverless Function: Bộ não AI thật (Google Gemini API) cho 7 AI Agent NOVA ENTERPRISE 3D.
 * Ưu tiên đọc GEMINI_API_KEY từ biến môi trường Netlify (process.env.GEMINI_API_KEY);
 * nếu chưa cấu hình trên Netlify sẽ sử dụng apiKey người dùng lưu cục bộ gửi lên theo từng phiên.
 *
 * Endpoint: /.netlify/functions/ai-agent-brain
 * Actions:
 *   - GET: kiểm tra trạng thái cấu hình GEMINI_API_KEY trên server (không trả về key)
 *   - POST { action: 'test', apiKey?, model? }
 *   - POST { action: 'route-intent', message, selectedAgentId, enterpriseContext, history?, apiKey?, model? }
 *   - POST { action: 'agent-think', agentId, agentName, agentRole, departmentName, message, enterpriseContext, peerResults?, history?, apiKey?, model? }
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

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

function getEnv(name) {
  if (typeof process !== 'undefined' && process.env && process.env[name]) {
    return String(process.env[name]).trim();
  }
  if (typeof globalThis !== 'undefined' && globalThis.Netlify && globalThis.Netlify.env) {
    const val = globalThis.Netlify.env.get(name);
    if (val) return String(val).trim();
  }
  return '';
}

function resolveModel(rawModel) {
  const m = String(rawModel || '').trim();
  return ALLOWED_MODELS.has(m) ? m : 'gemini-3.5-flash-lite';
}

function resolveApiKey(bodyApiKey) {
  const envKey = getEnv('GEMINI_API_KEY');
  if (envKey) return { key: envKey, source: 'netlify-env' };
  const clientKey = String(bodyApiKey || '').trim();
  if (clientKey) return { key: clientKey, source: 'browser-local' };
  return { key: '', source: 'none' };
}

async function callGeminiJson({ apiKey, model, systemInstruction, userPrompt, maxOutputTokens = 700, temperature = 0.45 }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature,
      maxOutputTokens,
      responseMimeType: 'application/json',
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim() || '';

  if (!text) {
    throw new Error('Gemini không trả về nội dung văn bản.');
  }

  // Làm sạch markdown code fence nếu model lỡ bọc ```json ... ```
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned);
}

function formatHistory(history) {
  if (!Array.isArray(history) || history.length === 0) return 'Chưa có lịch sử trước đó.';
  return history
    .slice(-6)
    .map((h) => `- [${h.role === 'user' ? 'Người dùng' : h.agentName || 'AI'}]: ${String(h.text || '').slice(0, 220)}`)
    .join('\n');
}

exports.handler = async (event) => {
  const method = (event.httpMethod || 'GET').toUpperCase();

  if (method === 'GET') {
    const hasEnvKey = Boolean(getEnv('GEMINI_API_KEY'));
    return jsonResponse(200, {
      ok: true,
      hasEnvKey,
      defaultModel: 'gemini-3.5-flash-lite',
      models: Array.from(ALLOWED_MODELS),
    });
  }

  if (method !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method Not Allowed' });
  }

  let body = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return jsonResponse(400, { ok: false, error: 'Payload JSON không hợp lệ.' });
  }

  const action = String(body.action || '').trim();
  const model = resolveModel(body.model);
  const { key: apiKey, source: keySource } = resolveApiKey(body.apiKey);

  if (!apiKey) {
    return jsonResponse(400, {
      ok: false,
      code: 'MISSING_API_KEY',
      error: 'Chưa có GEMINI_API_KEY. Hãy nhập API Key trong mục Cấu hình AI hoặc khai báo biến môi trường trên Netlify.',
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
      return jsonResponse(200, {
        ok: true,
        model,
        keySource,
        latencyMs: Date.now() - t0,
        reply: parsed.message || 'Kết nối Gemini API thành công!',
      });
    }

    if (action === 'route-intent') {
      const message = String(body.message || '').trim();
      const selectedAgentId = VALID_AGENTS.has(body.selectedAgentId) ? body.selectedAgentId : 'nova-director';
      const ctx = body.enterpriseContext || {};

      const systemInstruction = `Bạn là Bộ điều phối ý định (Intent Router) của trụ sở NOVA ENTERPRISE 3D gồm 7 AI Agent:
- nova-director: Giám đốc điều hành (tổng hợp chiến lược, quyết định liên phòng ban)
- nova-sales: Kinh doanh (đơn hàng, doanh số, chốt deal, pipeline, kho xuất hàng)
- nova-crm: Khách hàng CRM (CSAT, ticket hỗ trợ, khiếu nại, giữ chân khách hàng)
- nova-marketing: Marketing (chiến dịch, nội dung, leads, thương hiệu, quảng cáo)
- nova-finance: Tài chính - Kế toán (doanh thu, chi phí, lợi nhuận, công nợ, ngân sách, dòng tiền)
- nova-hr: Nhân sự (40 nhân sự, tuyển dụng, onboarding, lương, chấm công, đào tạo)
- nova-technical: Kỹ thuật IT (server, API, bảo mật, hạ tầng, sự cố hệ thống)

NHIỆM VỤ: Phân tích câu lệnh tự do của người dùng và trả về JSON chính xác theo schema:
{
  "primaryAgentId": "một trong 7 id trên",
  "involvedAgents": ["danh sách 0..6 id phòng ban phối hợp, KHÔNG chứa primaryAgentId"],
  "isCrossDepartment": true hoặc false,
  "intentSummary": "mô tả ngắn gọn <= 90 ký tự bằng Tiếng Việt"
}
Quy tắc:
- Nếu người dùng chọn 1 phòng ban cụ thể (không phải nova-director) và câu hỏi chỉ thuộc phòng ban đó -> isCrossDepartment = false, involvedAgents = [].
- Nếu câu hỏi mang tính tổng hợp, chiến lược, khủng hoảng, hoặc liên quan nhiều phòng -> primaryAgentId = "nova-director", isCrossDepartment = true, liệt kê 2..4 phòng ban liên quan nhất vào involvedAgents (tối đa 4 để phản hồi nhanh, trừ khi người dùng hỏi "toàn bộ 6 phòng").`;

      const userPrompt = `Agent đang chọn trên giao diện: ${selectedAgentId}
Lịch sử hội thoại gần nhất:
${formatHistory(body.history)}

Tóm tắt trạng thái doanh nghiệp hiện tại [Demo Data]:
${JSON.stringify(ctx).slice(0, 700)}

Lệnh mới của người dùng: "${message}"`;

      const parsed = await callGeminiJson({
        apiKey,
        model,
        systemInstruction,
        userPrompt,
        maxOutputTokens: 280,
        temperature: 0.2,
      });

      const primaryAgentId = VALID_AGENTS.has(parsed.primaryAgentId) ? parsed.primaryAgentId : selectedAgentId;
      const involvedAgents = Array.isArray(parsed.involvedAgents)
        ? Array.from(new Set(parsed.involvedAgents.filter((id) => VALID_AGENTS.has(id) && id !== primaryAgentId))).slice(0, 6)
        : [];
      const isCrossDepartment = Boolean(parsed.isCrossDepartment) && involvedAgents.length > 0;

      return jsonResponse(200, {
        ok: true,
        model,
        keySource,
        intent: {
          primaryAgentId,
          involvedAgents,
          isCrossDepartment,
          intentSummary: String(parsed.intentSummary || 'Phân tích lệnh bằng Gemini AI').slice(0, 120),
        },
      });
    }

    if (action === 'agent-think') {
      const agentId = VALID_AGENTS.has(body.agentId) ? body.agentId : 'nova-director';
      const agentName = String(body.agentName || 'NOVA Agent');
      const agentRole = String(body.agentRole || 'Chuyên viên AI');
      const departmentName = String(body.departmentName || 'NOVA ENTERPRISE');
      const message = String(body.message || '').trim();
      const ctx = body.enterpriseContext || {};
      const peerResults = Array.isArray(body.peerResults) ? body.peerResults : [];

      const systemInstruction = `Bạn là ${agentName} (${agentRole}) phụ trách ${departmentName} tại trụ sở 4 tầng NOVA ENTERPRISE 3D.
NGUYÊN TẮC BẮT BUỘC:
1. Trả lời 100% Tiếng Việt chuẩn doanh nghiệp, sắc sảo, súc tích, đúng chuyên môn của ${departmentName}.
2. Trung thực dữ liệu: Mọi số liệu lấy từ bối cảnh mô phỏng phải ghi rõ nhãn \`[Demo Data / Mô phỏng]\`. Nếu người dùng đưa con số cụ thể trong câu hỏi, hãy tính toán/phân tích trực tiếp dựa trên con số đó.
3. Không bịa số liệu thật ngoài ngữ cảnh cung cấp.
4. Trả về JSON đúng schema:
{
  "thoughtSteps": [
    "1. Xác định mục tiêu: ...",
    "2. Đối chiếu dữ liệu & ngữ cảnh: ...",
    "3. Phân tích chuyên môn / rủi ro: ...",
    "4. Đề xuất hành động cụ thể: ..."
  ],
  "summaryText": "Chuỗi Markdown gọn đẹp (tối đa 4-5 gạch đầu dòng bắt đầu bằng '• ', có tiêu đề in đậm **[${departmentName}]** và gắn nhãn \`[Demo Data / Mô phỏng]\`)."
}`;

      const peerBlock =
        peerResults.length > 0
          ? `\nBáo cáo vừa nhận từ các phòng ban phối hợp:\n${peerResults
              .map((p) => `- ${p.agentName}: ${p.shortLine}`)
              .join('\n')}`
          : '';

      const userPrompt = `Lịch sử hội thoại gần nhất:
${formatHistory(body.history)}

Dữ liệu vận hành hiện tại của NOVA ENTERPRISE [Demo Data / Mô phỏng]:
${JSON.stringify(ctx).slice(0, 1100)}
${peerBlock}

Yêu cầu cần xử lý: "${message}"`;

      const parsed = await callGeminiJson({
        apiKey,
        model,
        systemInstruction,
        userPrompt,
        maxOutputTokens: 650,
        temperature: 0.45,
      });

      const thoughtSteps = Array.isArray(parsed.thoughtSteps)
        ? parsed.thoughtSteps.map((s) => String(s)).slice(0, 5)
        : ['1. Tiếp nhận yêu cầu và phân tích chuyên môn bằng Gemini AI.'];
      const summaryText = String(parsed.summaryText || `**[${departmentName}]** Đã hoàn tất phân tích yêu cầu.`).trim();

      return jsonResponse(200, {
        ok: true,
        model,
        keySource,
        reasoning: {
          thoughtSteps,
          summaryText,
          poweredBy: `Gemini (${model})`,
        },
      });
    }

    return jsonResponse(400, { ok: false, error: `Action không được hỗ trợ: ${action}` });
  } catch (err) {
    return jsonResponse(502, {
      ok: false,
      error: `Lỗi gọi Gemini API: ${err?.message || 'Không xác định'}`,
    });
  }
};
