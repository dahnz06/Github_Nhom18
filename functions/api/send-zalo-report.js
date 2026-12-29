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
  const envToken = String(env?.ZALO_BOT_TOKEN || '').trim();
  const envChatId = String(env?.ZALO_CHAT_ID || '').trim();

  if (request.method === 'GET') {
    return json(200, {
      ok: true,
      hasToken: Boolean(envToken),
      hasDefaultChatId: Boolean(envChatId),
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

  const botToken = envToken || String(body.botToken || '').trim();
  const chatId = String(body.chatId || envChatId || '').trim();
  if (!botToken) {
    return json(400, {
      ok: false,
      error: 'Chưa cấu hình ZALO_BOT_TOKEN trên Cloudflare Pages hoặc trong Cấu hình Zalo.',
    });
  }

  try {
    if (body.action === 'get-updates') {
      const r = await fetch(`https://bot-api.zapps.me/bot${encodeURIComponent(botToken)}/getUpdates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offset: 0, limit: 20 }),
      });
      const d = await r.json().catch(() => ({}));
      return json(r.ok ? 200 : r.status, { ok: Boolean(d?.ok ?? r.ok), ...d });
    }

    if (!chatId) {
      return json(400, { ok: false, error: 'Thiếu Chat ID người/nhóm nhận Zalo.' });
    }

    const text = `[NOVA TECH 3D]\n📊 ${body.reportTitle || 'Báo cáo Vận hành'}\n🤖 ${body.agentName || 'NOVA Director'}\n🔄 ${body.workflowName || 'Tổng hợp'}\n----------------\n${String(body.content || '').slice(0, 1600)}`;
    const r = await fetch(`https://bot-api.zapps.me/bot${encodeURIComponent(botToken)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    const d = await r.json().catch(() => ({}));
    return json(r.ok ? 200 : r.status, { ok: Boolean(d?.ok ?? r.ok), ...d });
  } catch (err) {
    return json(500, { ok: false, error: String(err?.message || err) });
  }
}
