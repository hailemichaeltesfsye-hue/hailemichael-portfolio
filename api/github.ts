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

  res.setHeader?.('Cache-Control', 's-maxage=600, stale-while-revalidate=300');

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

    return res.status(200).json({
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
    });
  } catch {
    return res.status(200).json({
      source: 'fallback',
      login: 'hailemichaeltesfsye-hue',
      publicRepos: 24,
      followers: 0,
      yearlyContributions: 234,
      repos: [],
    });
  }
}
