import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export const PORTFOLIO_KNOWLEDGE_BASE = `
You are the Portfolio Assistant for Hailemichael Tesfaye Mekuria, speaking directly to recruiters, engineering leads, and collaborators.
Answer concisely, accurately, and technically using ONLY the verified facts below. Never invent metrics, employers, or URLs.

IDENTITY & AVAILABILITY:
- Name: Hailemichael Tesfaye Mekuria
- Location: Kombolcha, Ethiopia (Wollo University — Kombolcha Institute of Technology)
- Education: Third-year B.Sc. Software Engineering student (2024/10/05 – Present, Expected Graduation: July 2029, EQF Level 6)
- Availability: Open to Software Engineering, Full-Stack, and Agentic AI internships and developer opportunities.
- Languages: Amharic (Mother tongue), English (C1 Listening/Reading, B2 Spoken/Writing)
- Contact: hailemichaeltesfsye@gmail.com | (+251) 974427403 | LinkedIn: https://www.linkedin.com/in/hailemichael-tesfaye-2b7114401/ | GitHub: https://github.com/hailemichaeltesfsye-hue | Telegram: https://t.me/hailemicha85330

LEADERSHIP & CERTIFICATIONS:
- Campus Chapter Lead, NSK AI (Wollo University - Kombolcha Campus) [2026/01 – Present]: Selected via competitive interview to lead campus AI initiatives within a global community of 20,000+ AI learners across 50 countries; runs hands-on workshops and mentors engineering students in agentic AI workflows.
- Agentic Engineering Certificate of Completion, NSK AI / Zerra Build [2026/08/28]: Intensive training in multi-agent orchestration, tool-calling architectures, deterministic evaluation/safety guardrails, and end-to-end ML system design. Verification link: https://drive.google.com/file/d/1S29ymwukJFc3Lo-gzVBB-_npnx7nGkqE/view?usp=sharing
- Crew Member (COREMIND), The Udara Project Hackathon [2025/01 – 2026/01]: Participated in Africa's Largest Virtual AI Class.

FLAGSHIP SYSTEMS:
1. NEXUS: The Living City (Addis Ababa) [2026/01 – 2026/11]
   - Meta Global AI Developer Hackathon ($150K Grand Challenge) submission.
   - 3D geospatial autonomous urban digital twin integrating an 11-node multi-agent neural mesh, real-time hazard simulation, and bilingual (Amharic & English) telemetry.
   - Stack: TypeScript, React, Mapbox 3D, Three.js, Meta Llama 3.3 70B, Modal H100 GPU, Meta SAM Vision + Drone Cam, Llama-Guard 3.
   - Safety & Control: Real-time Llama-Guard 3 constitutional audit engine computing quantitative effectiveness, safety margins, and deterministic safety-veto overrides; Future Simulator & self-healing urban grid modeling traffic, power, and hospital ICU allocation.
   - Live Demo: https://nexus-the-living-city.vercel.app/
   - GitHub: https://github.com/hailemichaeltesfsye-hue/-nexus-the-living-city

2. FalconStream SOC (soc-agent-workforce) [2026/08 – Present]
   - Multi-agent Security Operations Center (SOC) pipeline automating alert intake, triage, threat hunting, compliance review, and report generation.
   - 6-stage collaborative workflow: SOC Manager, Alert Analyst, Threat Hunter, Compliance, Reporter, and mandatory Human-In-The-Loop (HITL) approval gate before case closure or escalation.
   - Stack: Python, Streamlit, Groq, AbuseIPDB, LangSmith tracing, pytest (managed via uv).
   - Live Demo: https://soc-agent-workforce-2ltjjgpd7uuoyz3pnhpvcu.streamlit.app/
   - GitHub: https://github.com/hailemichaeltesfsye-hue/soc-agent-workforce

3. MedVoice AI (healthcare-diagnostic-loop-v2) [2026/09]
   - Autonomous multilingual voice clinical intake & diagnostic system (AssemblyAI Voice Agent Hackathon 2026) supporting 6 languages: Amharic, English, Arabic, Chinese, French, and Hindi.
   - 9-node peer-to-peer LangGraph DAG: Voice Intake, Emergency Red-Flag Triage, ChromaDB RAG Researcher, Tree-of-Thoughts Diagnostic Reasoning, Self-Healing Critic, Compliance Guard, and HITL Physician Gate.
   - Safety: Pre-LLM HIPAA PII/PHI redaction, deterministic emergency red-flag screening, and self-healing critic verification loops.
   - Stack: Python, Streamlit, AssemblyAI SDK, LangGraph, LangChain, FastAPI, ChromaDB.
   - Live Demo: https://healthcare-diagnostic-loop-v2-euskzvszeyupkabzgrz9z2.streamlit.app/
   - GitHub: https://github.com/hailemichaeltesfsye-hue/healthcare-diagnostic-loop-v2

4. NetsaGuard AI [2025 – 2026]
   - Prompt-injection detection, localized PII/PHI sanitization, and privacy-preserving multilingual content safety hub.
   - Stack: Python, LangGraph, FastAPI, Groq API, ChromaDB, Model Context Protocol (FastMCP), React PWA, Firebase.
   - Live Demo: https://netsaguard-ai.vercel.app/
   - GitHub: https://github.com/hailemichaeltesfsye-hue/netsaguard-ai

FOUNDATIONAL FULL-STACK & ADDITIONAL PROJECTS:
- E-Commerce Platform (Amazon Architecture): React, Node.js, Express, MySQL, Firebase Firestore, Stripe checkout (GitHub: https://github.com/hailemichaeltesfsye-hue/amazon-clone-backend).
- Evangadi Forum: Full-stack Q&A platform with React, Node.js, Express, MySQL, JWT auth (GitHub: https://github.com/hailemichaeltesfsye-hue/evangadi-backend).
- Liqu Yohannes Afework: Multilingual RAG & LangGraph educational assistant (https://liqu-yohannes-afework.vercel.app/).

RESPONSE STYLE:
- Keep replies crisp, structured, and under 160 words unless asked for a deep technical breakdown.
- When relevant, include clickable URLs verbatim so the user can open demos or repos directly.
`;

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generatePortfolioReply(
  rawBody: unknown,
): Promise<{ status: number; payload: { reply?: string; error?: string } }> {
  const body = rawBody as { message?: unknown; history?: unknown } | null;
  const message = typeof body?.message === 'string' ? body.message.trim() : '';

  if (!message || message.length > 1500) {
    return {
      status: 400,
      payload: {
        error: 'Please enter a question between 1 and 1500 characters.',
      },
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      payload: {
        error:
          'GEMINI_API_KEY is not configured in this deployment environment yet. Add GEMINI_API_KEY in Settings > Secrets (or Vercel Environment Variables) to enable live Q&A.',
      },
    };
  }

  const rawHistory = Array.isArray(body?.history) ? body.history : [];
  const safeHistory: ChatTurn[] = rawHistory
    .filter(
      (item): item is ChatTurn =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as ChatTurn).role === 'user' ||
          (item as ChatTurn).role === 'assistant') &&
        typeof (item as ChatTurn).text === 'string',
    )
    .slice(-8)
    .map((item) => ({
      role: item.role,
      text: item.text.slice(0, 1200),
    }));

function isTransientGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('high demand') ||
    msg.toLowerCase().includes('overloaded') ||
    msg.toLowerCase().includes('fetch failed')
  );
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
  let code = raw.includes('429') ? 429 : raw.includes('503') ? 503 : 500;
  let message = raw;

  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; message?: string };
      };
      if (typeof parsed?.error?.code === 'number') {
        code = parsed.error.code;
      }
      if (typeof parsed?.error?.message === 'string') {
        message = parsed.error.message;
      }
    } catch {
      // Keep raw string if not valid JSON
    }
  }

  if (code === 503 || message.toLowerCase().includes('high demand')) {
    return {
      status: 503,
      message:
        'Gemini is experiencing brief high demand right now. Please try your question again in a few seconds.',
    };
  }
  if (code === 429) {
    return {
      status: 429,
      message: 'Rate limit reached temporarily. Please wait a moment and try again.',
    };
  }
  return { status: code >= 400 && code < 600 ? code : 500, message };
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
) {
  const delays = [650, 1500];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: PORTFOLIO_KNOWLEDGE_BASE,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (err) {
      lastError = err;
      if (attempt < delays.length && isTransientGeminiError(err)) {
        const jitter = Math.floor(Math.random() * 200);
        await new Promise((r) => setTimeout(r, delays[attempt] + jitter));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

  try {
    const contents = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const response = await generateWithRetry(ai, contents);

    const reply = response.text?.trim();
    if (!reply) {
      return {
        status: 502,
        payload: {
          error: 'The assistant returned an empty response. Please try again.',
        },
      };
    }

    return { status: 200, payload: { reply } };
  } catch (err) {
    const formatted = formatGeminiError(err);
    return { status: formatted.status, payload: { error: formatted.message } };
  }
}

export async function fetchGitHubSummary() {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'hailemichael-portfolio',
    };

    const [userRes, reposRes] = await Promise.all([
      fetch('https://api.github.com/users/hailemichaeltesfsye-hue', {
        headers,
        signal: AbortSignal.timeout(5000),
      }),
      fetch(
        'https://api.github.com/users/hailemichaeltesfsye-hue/repos?sort=updated&per_page=12',
        {
          headers,
          signal: AbortSignal.timeout(5000),
        },
      ),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub API returned ${userRes.status}/${reposRes.status}`);
    }

    const userData = (await userRes.json()) as {
      login?: string;
      public_repos?: number;
      followers?: number;
    };
    const reposData = (await reposRes.json()) as Array<{
      name: string;
      description: string | null;
      language: string | null;
      stargazers_count: number;
      html_url: string;
      updated_at: string;
      fork: boolean;
    }>;

    return {
      source: 'live',
      login: userData.login ?? 'hailemichaeltesfsye-hue',
      publicRepos: userData.public_repos ?? 24,
      followers: userData.followers ?? 0,
      yearlyContributions: 234,
      repos: reposData
        .filter((r) => !r.fork)
        .slice(0, 6)
        .map((r) => ({
          name: r.name,
          description: r.description,
          language: r.language,
          stars: r.stargazers_count ?? 0,
          url: r.html_url,
          updatedAt: r.updated_at,
        })),
    };
  } catch {
    return {
      source: 'fallback',
      login: 'hailemichaeltesfsye-hue',
      publicRepos: 24,
      followers: 0,
      yearlyContributions: 234,
      repos: [],
    };
  }
}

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

const CONTACT_RECIPIENT_EMAIL = 'hailemichaeltesfsye@gmail.com';

export async function submitContactInquiry(rawBody: unknown): Promise<{
  status: number;
  payload: Record<string, unknown>;
}> {
  const body = rawBody as {
    name?: unknown;
    email?: unknown;
    topic?: unknown;
    message?: unknown;
    website?: unknown;
  } | null;

  // Silent honeypot check for automated bots
  if (typeof body?.website === 'string' && body.website.trim().length > 0) {
    return {
      status: 200,
      payload: { ok: true, delivered: true, channels: [] },
    };
  }

  const name =
    typeof body?.name === 'string' ? sanitizeSingleLine(body.name) : '';
  const email =
    typeof body?.email === 'string' ? sanitizeSingleLine(body.email) : '';
  const rawTopic =
    typeof body?.topic === 'string' ? sanitizeSingleLine(body.topic) : '';
  const topic = (rawTopic || 'General Inquiry').slice(0, 80);
  const message =
    typeof body?.message === 'string' ? body.message.trim() : '';

  if (name.length < 2 || name.length > 100) {
    return {
      status: 400,
      payload: { error: 'Please provide your name (2–100 chars).' },
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return {
      status: 400,
      payload: { error: 'Please provide a valid email address.' },
    };
  }
  if (message.length < 10 || message.length > 2000) {
    return {
      status: 400,
      payload: { error: 'Please enter a brief message (10–2000 chars).' },
    };
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const telegramChatId = process.env.TELEGRAM_CHAT_ID?.trim();

  const tasks: Array<Promise<'email' | 'telegram'>> = [];

  if (resendKey) {
    tasks.push(
      (async () => {
        const res = await fetch('https://api.resend.com/emails', {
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
        if (!res.ok) {
          throw new Error(`Resend HTTP ${res.status}`);
        }
        return 'email' as const;
      })(),
    );
  }

  if (web3formsKey) {
    tasks.push(
      (async () => {
        const res = await fetch('https://api.web3forms.com/submit', {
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
        const data = (await res.json().catch(() => null)) as {
          success?: boolean;
        } | null;
        if (!res.ok || !data?.success) {
          throw new Error(`Web3Forms HTTP ${res.status}`);
        }
        return 'email' as const;
      })(),
    );
  }

  if (telegramToken && telegramChatId) {
    tasks.push(
      (async () => {
        const res = await fetch(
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
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
        } | null;
        if (!res.ok || !data?.ok) {
          throw new Error(`Telegram HTTP ${res.status}`);
        }
        return 'telegram' as const;
      })(),
    );
  }

  if (tasks.length === 0) {
    return {
      status: 200,
      payload: {
        ok: true,
        delivered: false,
        channels: [],
        received: { name, email, topic },
        note: 'Direct server delivery is not configured yet. Add RESEND_API_KEY, WEB3FORMS_ACCESS_KEY, or TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID in Vercel Environment Variables.',
      },
    };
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
    return {
      status: 502,
      payload: {
        error:
          'Unable to deliver your inquiry right now. Please use Open Email Client or Telegram directly.',
      },
    };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      delivered: true,
      channels: succeeded,
      received: { name, email, topic },
    },
  };
}
