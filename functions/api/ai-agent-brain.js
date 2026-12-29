const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
]);

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const envKey = String(env?.GEMINI_API_KEY || '').trim();

  if (request.method === 'GET') {
    return json(200, {
      ok: true,
      hasEnvKey: Boolean(envKey),
      defaultModel: 'gemini-3.5-flash-lite',
      platform: 'cloudflare-pages',
    });
  }

  if (request.method !== 'POST') {
    return json(405, { ok: false, error: 'Method Not Allowed' });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, error: 'Invalid JSON body' });
  }

  const apiKey = envKey || String(body.apiKey || '').trim();
  const model = ALLOWED_MODELS.has(String(body.model || '').trim())
    ? String(body.model).trim()
    : 'gemini-3.5-flash-lite';

  if (!apiKey) {
    return json(400, {
      ok: false,
      error: 'Chưa cấu hình GEMINI_API_KEY trên Cloudflare Pages hoặc trình duyệt.',
    });
  }

  const action = body.action || 'test';
  const promptText =
    action === 'test'
      ? 'Trả về JSON {"ok":true,"reply":"Kết nối Gemini AI Brain thành công trên Cloudflare Pages!"}'
      : JSON.stringify({
          action,
          message: body.message,
          selectedAgentId: body.selectedAgentId,
          agentId: body.agentId,
          agentName: body.agentName,
          agentRole: body.agentRole,
          departmentName: body.departmentName,
          enterpriseContext: body.enterpriseContext,
          peerResults: body.peerResults,
        });

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 700, responseMimeType: 'application/json' },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return json(res.status, { ok: false, error: data?.error?.message || `Gemini HTTP ${res.status}` });
    }
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    let parsed = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { reply: rawText };
    }
    return json(200, { ok: true, model, ...parsed });
  } catch (err) {
    return json(500, { ok: false, error: String(err?.message || err) });
  }
}
