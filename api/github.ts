import { fetchGitHubSummary } from '../shared/geminiPortfolio';

interface ServerlessReq {
  method?: string;
}

interface ServerlessRes {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => { json: (data: unknown) => void };
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const data = await fetchGitHubSummary();
  res.setHeader?.('Cache-Control', 's-maxage=600, stale-while-revalidate=300');
  return res.status(200).json(data);
}
