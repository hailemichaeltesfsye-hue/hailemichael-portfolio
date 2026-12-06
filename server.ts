import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fetchGitHubSummary,
  generatePortfolioReply,
  submitContactInquiry,
} from './shared/geminiPortfolio.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type GitHubData = Awaited<ReturnType<typeof fetchGitHubSummary>>;
let githubCache: { fetchedAt: number; data: GitHubData } | null = null;
const GITHUB_CACHE_TTL_MS = 10 * 60 * 1000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/github', async (_req: Request, res: Response) => {
    if (githubCache && Date.now() - githubCache.fetchedAt < GITHUB_CACHE_TTL_MS) {
      return res.json(githubCache.data);
    }

    const payload = await fetchGitHubSummary();
    if (payload.source === 'live') {
      githubCache = { fetchedAt: Date.now(), data: payload };
    }
    return res.json(payload);
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const result = await generatePortfolioReply(req.body);
    return res.status(result.status).json(result.payload);
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    const result = await submitContactInquiry(req.body);
    return res.status(result.status).json(result.payload);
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
