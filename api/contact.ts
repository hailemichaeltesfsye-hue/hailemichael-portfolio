interface ServerlessReq {
  method?: string;
  body?: unknown;
}

interface ServerlessRes {
  status: (code: number) => { json: (data: unknown) => void };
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
  } | null;

  const name = typeof parsed?.name === 'string' ? parsed.name.trim() : '';
  const email = typeof parsed?.email === 'string' ? parsed.email.trim() : '';
  const topic = typeof parsed?.topic === 'string' ? parsed.topic.trim() : 'General';
  const message = typeof parsed?.message === 'string' ? parsed.message.trim() : '';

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

  return res.status(200).json({
    ok: true,
    received: { name, email, topic: topic.slice(0, 80) },
    note: 'Inquiry validated. Use direct email or Telegram below for immediate response.',
  });
}
