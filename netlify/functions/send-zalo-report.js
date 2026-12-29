/**
 * Netlify Serverless Function: Kết nối Zalo Bot Platform API bảo mật.
 * Đọc ZALO_BOT_TOKEN và ZALO_CHAT_ID từ biến môi trường (process.env), không lộ token ra frontend.
 *
 * Endpoint: /.netlify/functions/send-zalo-report
 * Actions:
 *   - GET: kiểm tra trạng thái cấu hình biến môi trường (không trả về token)
 *   - POST { action: 'send-report', reportTitle, agentName, workflowName, content, chatId?, isDemoData? }
 *   - POST { action: 'get-updates' }
 */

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

function buildReportText({ reportTitle, agentName, workflowName, content, isDemoData = true }) {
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
    const chatId =
      (chat && (chat.id || chat.chat_id)) ||
      (from && from.id) ||
      item.chat_id ||
      null;
    if (!chatId) continue;

    const idStr = String(chatId);
    const displayName =
      (chat && (chat.title || chat.display_name || chat.name)) ||
      (from && (from.display_name || from.name || from.first_name)) ||
      `Chat ${idStr}`;
    const chatType = (chat && (chat.chat_type || chat.type)) || 'PRIVATE';
    const lastText = (msg && msg.text) || '';
    const dateVal = (msg && msg.date) || item.date || null;

    if (!chatMap.has(idStr)) {
      chatMap.set(idStr, {
        chatId: idStr,
        displayName: String(displayName),
        chatType: String(chatType),
        lastText: String(lastText).slice(0, 80),
        date: dateVal,
      });
    }
  }
  return Array.from(chatMap.values());
}

exports.handler = async (event) => {
  const envToken = getEnv('ZALO_BOT_TOKEN');
  const defaultChatId = getEnv('ZALO_CHAT_ID');

  if (event.httpMethod === 'GET') {
    return jsonResponse(200, {
      ok: true,
      configured: Boolean(envToken),
      hasDefaultChatId: Boolean(defaultChatId),
      endpoint: 'send-zalo-report',
    });
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Phương thức không hỗ trợ. Vui lòng dùng GET hoặc POST.' });
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return jsonResponse(400, { ok: false, error: 'Dữ liệu JSON gửi lên không hợp lệ.' });
  }

  const action = body.action || 'send-report';
  const clientToken = typeof body.botToken === 'string' ? body.botToken.trim() : '';
  // Ưu tiên biến môi trường Netlify, nếu chưa có thì dùng botToken từ giao diện người dùng
  const token = envToken || clientToken;

  if (!token) {
    return jsonResponse(400, {
      ok: false,
      code: 'MISSING_BOT_TOKEN',
      error:
        'Chưa có ZALO_BOT_TOKEN. Hãy dán Bot Token vào popup "⚙️ Cấu hình Zalo" hoặc khai báo biến môi trường trên Netlify.',
    });
  }

  const baseUrl = `https://bot-api.zaloplatforms.com/bot${token}`;

  try {
    if (action === 'get-updates') {
      const pollTimeout = Math.max(3, Math.min(8, Number(body.timeout) || 7));
      let res = await fetch(`${baseUrl}/getUpdates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeout: pollTimeout }),
      });
      if (res.status === 405) {
        res = await fetch(`${baseUrl}/getUpdates?timeout=${pollTimeout}`, { method: 'GET' });
      }
      const data = await res.json().catch(() => ({}));

      // Zalo Bot API trả HTTP 408 / error_code 408 ("Request timeout") khi chưa có tin nhắn mới trong lúc long-polling
      const desc = String(data.description || data.error_name || '');
      if (res.status === 408 || data.error_code === 408 || /timeout/i.test(desc)) {
        return jsonResponse(200, {
          ok: true,
          chats: [],
          count: 0,
          timedOut: true,
          hasDefaultChatId: Boolean(defaultChatId),
        });
      }

      if (!res.ok || data.ok === false) {
        return jsonResponse(502, {
          ok: false,
          error: `Zalo Bot API báo lỗi khi lấy cập nhật (${desc || `HTTP ${res.status}`}).`,
        });
      }
      const chats = extractRecentChats(data);
      return jsonResponse(200, {
        ok: true,
        chats,
        count: chats.length,
        timedOut: false,
        hasDefaultChatId: Boolean(defaultChatId),
      });
    }

    if (action === 'send-report') {
      const targetChatId = (body.chatId && String(body.chatId).trim()) || defaultChatId;
      if (!targetChatId) {
        return jsonResponse(400, {
          ok: false,
          code: 'MISSING_CHAT_ID',
          error:
            'Chưa có Chat ID nhận báo cáo. Hãy nhập Chat ID trong Cấu hình Zalo, bấm "Lấy Chat ID tự động", hoặc khai báo ZALO_CHAT_ID trên Netlify.',
        });
      }

      const text = buildReportText({
        reportTitle: body.reportTitle,
        agentName: body.agentName,
        workflowName: body.workflowName,
        content: body.content,
        isDemoData: body.isDemoData !== false,
      });

      const res = await fetch(`${baseUrl}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: targetChatId,
          text,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        return jsonResponse(502, {
          ok: false,
          error: `Zalo Bot API từ chối tin nhắn (${data.description || data.error_name || `HTTP ${res.status}`}). Kiểm tra lại Chat ID hoặc quyền của Bot.`,
        });
      }

      return jsonResponse(200, {
        ok: true,
        message: 'Đã gửi báo cáo về Zalo thành công',
        chatId: targetChatId,
        sentAt: formatVietnamTime(),
      });
    }

    return jsonResponse(400, { ok: false, error: `Action không được hỗ trợ: ${action}` });
  } catch (err) {
    return jsonResponse(500, {
      ok: false,
      error: `Lỗi kết nối tới Zalo Bot Platform API: ${err && err.message ? err.message : 'Unknown error'}`,
    });
  }
};
