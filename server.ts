import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const PORTFOLIO_KNOWLEDGE_BASE = `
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

interface GitHubCacheEntry {
  fetchedAt: number;
  data: {
    login: string;
    publicRepos: number;
    followers: number;
    yearlyContributions: number;
    repos: Array<{
      name: string;
      description: string | null;
      language: string | null;
      stars: number;
      url: string;
      updatedAt: string;
    }>;
  };
}

let githubCache: GitHubCacheEntry | null = null;
const GITHUB_CACHE_TTL_MS = 10 * 60 * 1000;

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

function getGeminiClient(): GoogleGenAI | null {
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/github', async (_req: Request, res: Response) => {
    if (githubCache && Date.now() - githubCache.fetchedAt < GITHUB_CACHE_TTL_MS) {
      return res.json({ source: 'cache', ...githubCache.data });
    }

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

      const payload = {
        login: userData.login ?? 'hailemichaeltesfsye-hue',
        publicRepos: userData.public_repos ?? 25,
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

      githubCache = { fetchedAt: Date.now(), data: payload };
      return res.json({ source: 'live', ...payload });
    } catch {
      return res.json({
        source: 'fallback',
        login: 'hailemichaeltesfsye-hue',
        publicRepos: 25,
        followers: 0,
        yearlyContributions: 234,
        repos: [],
      });
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as { message?: unknown; history?: unknown };
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!message || message.length > 1500) {
      return res.status(400).json({
        error: 'Please enter a question between 1 and 1500 characters.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Assistant is currently awaiting a Gemini API key in Settings > Secrets. You can still use the quick commands below or inspect any system card directly.',
      });
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const safeHistory: ChatMessageInput[] = rawHistory
      .filter(
        (item): item is ChatMessageInput =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatMessageInput).role === 'user' ||
            (item as ChatMessageInput).role === 'assistant') &&
          typeof (item as ChatMessageInput).text === 'string',
      )
      .slice(-8)
      .map((item) => ({
        role: item.role,
        text: item.text.slice(0, 1200),
      }));

    try {
      const contents = [
        ...safeHistory.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.text }],
        })),
        { role: 'user', parts: [{ text: message }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: PORTFOLIO_KNOWLEDGE_BASE,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({
          error: 'The assistant returned an empty response. Please try again.',
        });
      }

      return res.json({ reply });
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'Unable to reach Gemini API.';
      const status = errorMsg.includes('429') ? 429 : 500;
      return res.status(status).json({ error: errorMsg });
    }
  });

  app.post('/api/contact', (req: Request, res: Response) => {
    const body = req.body as {
      name?: unknown;
      email?: unknown;
      topic?: unknown;
      message?: unknown;
    };

    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const topic = typeof body?.topic === 'string' ? body.topic.trim() : 'General';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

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

    return res.json({
      ok: true,
      received: { name, email, topic: topic.slice(0, 80) },
      note: 'Inquiry validated. Use direct email or Telegram below for immediate response.',
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
