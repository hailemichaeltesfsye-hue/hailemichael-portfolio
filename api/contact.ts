interface ServerlessReq {
  method?: string;
  body?: unknown;
}

interface ServerlessRes {
  status: (code: number) => { json: (data: unknown) => void };
}

const CONTACT_RECIPIENT_EMAIL = 'hailemichaeltesfsye@gmail.com';

function sanitizeSingleLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const parsed = body as {
    name?: unknown;
    email?: unknown;
    topic?: unknown;
    message?: unknown;
    website?: unknown;
  } | null;

  // Silent honeypot check for automated bots
  if (typeof parsed?.website === 'string' && parsed.website.trim().length > 0) {
    return res.status(200).json({ ok: true, delivered: true, channels: [] });
  }

  const name =
    typeof parsed?.name === 'string' ? sanitizeSingleLine(parsed.name) : '';
  const email =
    typeof parsed?.email === 'string' ? sanitizeSingleLine(parsed.email) : '';
  const rawTopic =
    typeof parsed?.topic === 'string' ? sanitizeSingleLine(parsed.topic) : '';
  const topic = (rawTopic || 'General Inquiry').slice(0, 80);
  const message =
    typeof parsed?.message === 'string' ? parsed.message.trim() : '';

  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ error: 'Please provide your name (2–100 chars).' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (message.length < 10 || message.length > 2000) {
    return res
      .status(400)
      .json({ error: 'Please enter a brief message (10–2000 chars).' });
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const telegramChatId = process.env.TELEGRAM_CHAT_ID?.trim();

  const tasks: Array<Promise<'email' | 'telegram'>> = [];

  if (resendKey) {
    tasks.push(
      (async () => {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Portfolio Inquiry <onboarding@resend.dev>',
            to: [CONTACT_RECIPIENT_EMAIL],
            reply_to: email,
            subject: `[Portfolio Inquiry] ${topic} — ${name}`,
            text: `New inquiry from your portfolio:\n\nName: ${name}\nEmail: ${email}\nTopic: ${topic}\n\nMessage:\n${message}`,
            html: `<div style="font-family:sans-serif;line-height:1.5;color:#111">
              <h2 style="margin:0 0 12px">New Portfolio Inquiry</h2>
              <p><strong>Name:</strong> ${escapeHtml(name)}<br/>
              <strong>Email:</strong> ${escapeHtml(email)}<br/>
              <strong>Topic:</strong> ${escapeHtml(topic)}</p>
              <p style="white-space:pre-wrap;background:#f5f5f4;padding:12px;border-radius:6px">${escapeHtml(message)}</p>
            </div>`,
          }),
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) {
          throw new Error(`Resend HTTP ${response.status}`);
        }
        return 'email' as const;
      })(),
    );
  }

  if (web3formsKey) {
    tasks.push(
      (async () => {
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'User-Agent': 'Hailemichael-Portfolio/1.0',
          },
          body: JSON.stringify({
            access_key: web3formsKey,
            subject: `[Portfolio Inquiry] ${topic} — ${name}`,
            from_name: `${name} (Portfolio)`,
            name,
            email,
            replyto: email,
            message: `Topic: ${topic}\nSender Email: ${email}\n\n${message}`,
          }),
          signal: AbortSignal.timeout(8000),
        });
        const data = (await response.json().catch(() => null)) as {
          success?: boolean;
        } | null;
        if (!response.ok || !data?.success) {
          throw new Error(`Web3Forms HTTP ${response.status}`);
        }
        return 'email' as const;
      })(),
    );
  }

  if (telegramToken && telegramChatId) {
    tasks.push(
      (async () => {
        const response = await fetch(
          `https://api.telegram.org/bot${telegramToken}/sendMessage`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: telegramChatId,
              text: `New Portfolio Inquiry\n\nName: ${name}\nEmail: ${email}\nTopic: ${topic}\n\nMessage:\n${message}`,
            }),
            signal: AbortSignal.timeout(8000),
          },
        );
        const data = (await response.json().catch(() => null)) as {
          ok?: boolean;
        } | null;
        if (!response.ok || !data?.ok) {
          throw new Error(`Telegram HTTP ${response.status}`);
        }
        return 'telegram' as const;
      })(),
    );
  }

  if (tasks.length === 0) {
    return res.status(200).json({
      ok: true,
      delivered: false,
      channels: [],
      received: { name, email, topic },
      note: 'Direct server delivery is not configured yet. Add RESEND_API_KEY, WEB3FORMS_ACCESS_KEY, or TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID in Vercel Environment Variables.',
    });
  }

  const results = await Promise.allSettled(tasks);
  const succeeded = Array.from(
    new Set(
      results
        .filter(
          (r): r is PromiseFulfilledResult<'email' | 'telegram'> =>
            r.status === 'fulfilled',
        )
        .map((r) => r.value),
    ),
  );

  if (succeeded.length === 0) {
    return res.status(502).json({
      error:
        'Unable to deliver your inquiry right now. Please use Open Email Client or Telegram directly.',
    });
  }

  return res.status(200).json({
    ok: true,
    delivered: true,
    channels: succeeded,
    received: { name, email, topic },
  });
}
