import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  defaultPeriodHeadersForLeague,
  extractScoreboardTopPerformer,
  parseEspnSummaryToBoxscore,
} from './src/utils/boxscoreParser.ts';
import type { LiveBoxscoreDetail } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type LeagueCode =
  | 'MLB'
  | 'MLS'
  | 'NWSL'
  | 'NCAAF'
  | 'NCAAM'
  | 'NCAAW'
  | 'NFL'
  | 'NBA'
  | 'WNBA'
  | 'NHL'
  | 'EPL'
  | 'CFP';

type SportCat = 'pro' | 'college' | 'soccer' | 'arena';

interface FeedSource {
  league: LeagueCode;
  url: string;
  defaultScope: 'local' | 'national';
  categories: SportCat[];
  onlySanDiego?: boolean;
  maxGames: number;
}

// Strict hardcoded allowlist of public ESPN scoreboard JSON endpoints (no user-supplied URLs)
const FEED_SOURCES: readonly FeedSource[] = [
  {
    league: 'NFL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard',
    defaultScope: 'national',
    categories: ['pro'],
    maxGames: 8,
  },
  {
    league: 'NBA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard',
    defaultScope: 'national',
    categories: ['pro'],
    maxGames: 8,
  },
  {
    league: 'NHL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard',
    defaultScope: 'national',
    categories: ['pro'],
    maxGames: 8,
  },
  {
    league: 'MLB',
    url: 'https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/scoreboard',
    defaultScope: 'national',
    categories: ['pro'],
    maxGames: 8,
  },
  {
    league: 'WNBA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/wnba/scoreboard',
    defaultScope: 'national',
    categories: ['pro'],
    maxGames: 6,
  },
  {
    league: 'EPL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',
    defaultScope: 'national',
    categories: ['soccer', 'pro'],
    maxGames: 6,
  },
  {
    league: 'MLS',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard',
    defaultScope: 'local',
    categories: ['soccer', 'pro'],
    onlySanDiego: true,
    maxGames: 4,
  },
  {
    league: 'NWSL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.nwsl/scoreboard',
    defaultScope: 'local',
    categories: ['soccer', 'pro'],
    onlySanDiego: true,
    maxGames: 4,
  },
  {
    league: 'NCAAM',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard?groups=50&limit=200',
    defaultScope: 'local',
    categories: ['college'],
    onlySanDiego: true,
    maxGames: 6,
  },
  {
    league: 'NCAAW',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/womens-college-basketball/scoreboard?groups=50&limit=200',
    defaultScope: 'local',
    categories: ['college'],
    onlySanDiego: true,
    maxGames: 6,
  },
  {
    league: 'NCAAF',
    url: 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?limit=120',
    defaultScope: 'local',
    categories: ['college'],
    onlySanDiego: true,
    maxGames: 6,
  },
];

interface NormalizedParticipant {
  code: string;
  name: string;
  record: string;
  score: number | null;
  color: string;
  logoUrl?: string;
  isSanDiego?: boolean;
  teamId?: string;
  lineScores?: (string | number)[];
}

// Strict allowlist for ESPN public summary JSON endpoints (no user-supplied URLs)
const SUMMARY_ENDPOINTS: Record<LeagueCode, string> = {
  NFL: 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary',
  NBA: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary',
  NHL: 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/summary',
  MLB: 'https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/summary',
  WNBA: 'https://site.api.espn.com/apis/site/v2/sports/basketball/wnba/summary',
  EPL: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary',
  MLS: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/summary',
  NWSL: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.nwsl/summary',
  NCAAM: 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/summary',
  NCAAW: 'https://site.api.espn.com/apis/site/v2/sports/basketball/womens-college-basketball/summary',
  NCAAF: 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/summary',
  CFP: 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/summary',
};

interface NormalizedGame {
  id: string;
  sanDiegoTeamId?: string;
  eventName?: string;
  isSanDiegoEvent?: boolean;
  league: LeagueCode;
  categories: SportCat[];
  status: 'live' | 'final' | 'upcoming';
  statusText: string;
  dateLabel: string;
  timeLabel: string;
  isoDate: string;
  venueName: string;
  isHome: boolean;
  network: string;
  headlineNote: string;
  away: NormalizedParticipant;
  home: NormalizedParticipant;
  periodHeaders: string[];
  scoringPlays: {
    period: string;
    clock: string;
    teamCode: string;
    description: string;
    scoreAfter: string;
  }[];
  statComparison: {
    label: string;
    awayValue: string;
    homeValue: string;
    awayShare: number;
  }[];
  topPerformer: {
    name: string;
    teamCode: string;
    line: string;
  };
  scope: 'local' | 'national';
  externalEventId?: string;
}

interface LiveScoresPayload {
  updatedAt: string;
  games: NormalizedGame[];
  teamRecords: Record<string, string>;
}

const CACHE_TTL_MS = 30_000;
const BOXSCORE_CACHE_TTL_MS = 20_000;
let cachedPayload: { expiresAt: number; data: LiveScoresPayload } | null = null;
let inFlightFetch: Promise<LiveScoresPayload> | null = null;
const boxscoreCache = new Map<string, { expiresAt: number; data: LiveBoxscoreDetail }>();

function safeEspnLogoUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (trimmed.startsWith('https://a.espncdn.com/')) {
    return trimmed.slice(0, 240);
  }
  return undefined;
}

function cleanText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function normalizeHexColor(raw: unknown, fallback = '#2b2c2d'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned) || /^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  return fallback;
}

function matchSanDiegoTeamId(league: LeagueCode, displayName: string, abbr: string): string | undefined {
  const name = displayName.toLowerCase();
  const code = abbr.toUpperCase();

  if (league === 'MLB' && (name.includes('padres') || code === 'SD')) return 'padres';
  if (league === 'MLS' && (name.includes('san diego fc') || name === 'san diego')) return 'sdfc';
  if (league === 'NWSL' && (name.includes('san diego wave') || name.includes('wave fc'))) return 'wave';

  if (league === 'NCAAM') {
    if (name.includes('san diego state') || name.includes('aztecs')) return 'sdsu-mbb';
    if (name.includes('uc san diego') || name.includes('tritons') || code === 'UCSD') return 'ucsd-mbb';
    if (name.includes('san diego toreros') || name === 'san diego') return 'usd-mbb';
  }
  if (league === 'NCAAW') {
    if (name.includes('san diego state') || name.includes('aztecs')) return 'sdsu-wbb';
    if (name.includes('uc san diego') || name.includes('tritons') || code === 'UCSD') return 'ucsd-wbb';
    if (name.includes('san diego toreros') || name === 'san diego') return 'usd-wbb';
  }
  if (league === 'NCAAF') {
    if (name.includes('san diego state') || name.includes('aztecs')) return 'sdsu-fb';
    if (name.includes('san diego toreros') || name === 'san diego') return 'usd-fb';
  }
  return undefined;
}

function formatDateLabels(isoString: string): { dateLabel: string; timeLabel: string; isoDate: string } {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    const nowIso = new Date().toISOString();
    return { dateLabel: 'Today', timeLabel: 'TBD', isoDate: nowIso };
  }
  try {
    const dateLabel = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'America/Los_Angeles',
    }).format(parsed);
    const timeLabel = `${new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'America/Los_Angeles',
    }).format(parsed)} PT`;
    return { dateLabel, timeLabel, isoDate: parsed.toISOString() };
  } catch {
    return { dateLabel: 'Today', timeLabel: 'PT', isoDate: parsed.toISOString() };
  }
}

function parseScore(raw: unknown, status: 'live' | 'final' | 'upcoming'): number | null {
  if (status === 'upcoming') return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const n = Math.round(raw);
    return n >= 0 && n <= 300 ? n : null;
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 && n <= 300 ? n : null;
  }
  return null;
}

async function fetchSourceGames(
  source: FeedSource,
  teamRecords: Record<string, string>
): Promise<NormalizedGame[]> {
  try {
    const response = await fetch(source.url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TheSportsRoute/1.0',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return [];
    const json = (await response.json()) as { events?: unknown[] };
    const events = Array.isArray(json.events) ? json.events : [];
    const results: NormalizedGame[] = [];

    for (const rawEvent of events) {
      if (!rawEvent || typeof rawEvent !== 'object') continue;
      const ev = rawEvent as Record<string, unknown>;
      const competitions = Array.isArray(ev.competitions) ? ev.competitions : [];
      const comp = competitions[0] as Record<string, unknown> | undefined;
      if (!comp || !Array.isArray(comp.competitors)) continue;

      const competitors = comp.competitors as Record<string, unknown>[];
      const homeComp = competitors.find((c) => c.homeAway === 'home');
      const awayComp = competitors.find((c) => c.homeAway === 'away');
      if (!homeComp || !awayComp) continue;

      const homeTeam = (homeComp.team ?? {}) as Record<string, unknown>;
      const awayTeam = (awayComp.team ?? {}) as Record<string, unknown>;

      const homeName = cleanText(homeTeam.displayName ?? homeTeam.shortDisplayName, 80, 'Home');
      const awayName = cleanText(awayTeam.displayName ?? awayTeam.shortDisplayName, 80, 'Away');
      const homeCode = cleanText(homeTeam.abbreviation, 8, 'HOM').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'HOM';
      const awayCode = cleanText(awayTeam.abbreviation, 8, 'AWY').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'AWY';

      const homeSdId = matchSanDiegoTeamId(source.league, homeName, homeCode);
      const awaySdId = matchSanDiegoTeamId(source.league, awayName, awayCode);
      const sanDiegoTeamId = homeSdId ?? awaySdId;

      if (source.onlySanDiego && !sanDiegoTeamId) {
        continue;
      }

      const statusObj = (comp.status ?? ev.status ?? {}) as Record<string, unknown>;
      const statusType = (statusObj.type ?? {}) as Record<string, unknown>;
      const state = cleanText(statusType.state, 16, 'pre').toLowerCase();
      const status: 'live' | 'final' | 'upcoming' =
        state === 'in' ? 'live' : state === 'post' ? 'final' : 'upcoming';

      const rawStatusText = cleanText(
        statusType.shortDetail ?? statusType.detail ?? statusType.description,
        60,
        status === 'final' ? 'Final' : status === 'live' ? 'Live' : 'Scheduled'
      );

      const getRecord = (c: Record<string, unknown>): string => {
        const recs = Array.isArray(c.records) ? (c.records as Record<string, unknown>[]) : [];
        const overall = recs.find((r) => r.type === 'total') ?? recs[0];
        return cleanText(overall?.summary, 32, '0-0');
      };

      const homeRecord = getRecord(homeComp);
      const awayRecord = getRecord(awayComp);

      if (homeSdId && homeRecord && homeRecord !== '0-0') {
        teamRecords[homeSdId] = homeRecord;
      }
      if (awaySdId && awayRecord && awayRecord !== '0-0') {
        teamRecords[awaySdId] = awayRecord;
      }

      const getLines = (c: Record<string, unknown>): (string | number)[] => {
        if (!Array.isArray(c.linescores)) return [];
        return (c.linescores as Record<string, unknown>[])
          .slice(0, 12)
          .map((ls) => {
            const v = ls.value;
            return typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : '—';
          });
      };

      const awayLines = getLines(awayComp);
      const homeLines = getLines(homeComp);

      const { dateLabel, timeLabel, isoDate } = formatDateLabels(
        cleanText(comp.date ?? ev.date, 40, new Date().toISOString())
      );

      const venueObj = (comp.venue ?? {}) as Record<string, unknown>;
      const venueName = cleanText(venueObj.fullName, 120, 'TBD');

      const broadcasts = Array.isArray(comp.broadcasts)
        ? (comp.broadcasts as Record<string, unknown>[])
        : [];
      const firstNames = broadcasts[0]?.names;
      const network =
        Array.isArray(firstNames) && typeof firstNames[0] === 'string'
          ? cleanText(firstNames[0], 60, 'TV')
          : 'Live Feed';

      const notes = Array.isArray(comp.notes) ? (comp.notes as Record<string, unknown>[]) : [];
      const noteHeadline = cleanText(notes[0]?.headline, 220, '');
      const headlineNote =
        noteHeadline ||
        (status === 'live'
          ? `${awayName} at ${homeName} — ${rawStatusText} live from ${venueName}.`
          : status === 'final'
            ? `${awayName} at ${homeName} — ${rawStatusText} at ${venueName}.`
            : `${awayName} (${awayRecord}) at ${homeName} (${homeRecord}) · ${timeLabel}.`);

      const eventIdRaw = cleanText(ev.id, 64, `${awayCode}-${homeCode}`).replace(/[^a-zA-Z0-9_-]/g, '');
      const numericEventId = /^\d{4,15}$/.test(eventIdRaw) ? eventIdRaw : undefined;
      const scope: 'local' | 'national' = sanDiegoTeamId ? 'local' : source.defaultScope;
      const extractedLeader = extractScoreboardTopPerformer(
        comp,
        awayCode,
        homeCode,
        homeSdId ? 'home' : awaySdId ? 'away' : undefined
      );

      results.push({
        id: `live-${source.league.toLowerCase()}-${eventIdRaw}`,
        sanDiegoTeamId,
        league: source.league,
        categories: source.categories,
        status,
        statusText: rawStatusText,
        dateLabel,
        timeLabel: status === 'upcoming' ? timeLabel : rawStatusText,
        isoDate,
        venueName,
        isHome: Boolean(homeSdId),
        network,
        headlineNote,
        away: {
          code: awayCode,
          name: awayName,
          record: awayRecord,
          score: parseScore(awayComp.score, status),
          color: normalizeHexColor(awayTeam.color, '#2b2c2d'),
          logoUrl: safeEspnLogoUrl(awayTeam.logo),
          isSanDiego: Boolean(awaySdId),
          teamId: awaySdId,
          lineScores: awayLines.length > 0 ? awayLines : undefined,
        },
        home: {
          code: homeCode,
          name: homeName,
          record: homeRecord,
          score: parseScore(homeComp.score, status),
          color: normalizeHexColor(homeTeam.color, '#2b2c2d'),
          logoUrl: safeEspnLogoUrl(homeTeam.logo),
          isSanDiego: Boolean(homeSdId),
          teamId: homeSdId,
          lineScores: homeLines.length > 0 ? homeLines : undefined,
        },
        periodHeaders: defaultPeriodHeadersForLeague(
          source.league,
          Math.max(awayLines.length, homeLines.length)
        ),
        scoringPlays: [],
        statComparison: [],
        topPerformer: extractedLeader ?? {
          name: status === 'upcoming' ? `${awayCode} at ${homeCode}` : `${homeCode} vs ${awayCode}`,
          teamCode: sanDiegoTeamId ? (homeSdId ? homeCode : awayCode) : homeCode,
          line: rawStatusText,
        },
        scope,
        externalEventId: numericEventId,
      });
    }

    // Prioritize live games first, then upcoming, then final, capped to maxGames
    const priority = { live: 0, upcoming: 1, final: 2 };
    results.sort((a, b) => priority[a.status] - priority[b.status]);
    return results.slice(0, source.maxGames);
  } catch {
    return [];
  }
}

async function getLiveScores(): Promise<LiveScoresPayload> {
  const now = Date.now();
  if (cachedPayload && cachedPayload.expiresAt > now) {
    return cachedPayload.data;
  }
  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    const teamRecords: Record<string, string> = {};
    const settled = await Promise.all(
      FEED_SOURCES.map((source) => fetchSourceGames(source, teamRecords))
    );
    const games = settled.flat();
    const payload: LiveScoresPayload = {
      updatedAt: new Date().toISOString(),
      games,
      teamRecords,
    };
    cachedPayload = {
      expiresAt: Date.now() + CACHE_TTL_MS,
      data: payload,
    };
    return payload;
  })().finally(() => {
    inFlightFetch = null;
  });

  return inFlightFetch;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/live-scores', async (_req, res) => {
    try {
      const payload = await getLiveScores();
      res.setHeader('Cache-Control', 'public, max-age=30');
      res.json(payload);
    } catch {
      res.status(200).json({
        updatedAt: new Date().toISOString(),
        games: [],
        teamRecords: {},
      });
    }
  });

  app.get('/api/boxscore', async (req, res) => {
    const rawLeague = typeof req.query.league === 'string' ? req.query.league.toUpperCase().trim() : '';
    const rawEventId = typeof req.query.eventId === 'string' ? req.query.eventId.trim() : '';

    if (!(rawLeague in SUMMARY_ENDPOINTS) || !/^\d{4,15}$/.test(rawEventId)) {
      res.status(400).json({ error: 'Invalid league or eventId' });
      return;
    }

    const league = rawLeague as LeagueCode;
    const cacheKey = `${league}:${rawEventId}`;
    const now = Date.now();
    const cached = boxscoreCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.setHeader('Cache-Control', 'public, max-age=20');
      res.json(cached.data);
      return;
    }

    try {
      const endpoint = `${SUMMARY_ENDPOINTS[league]}?event=${encodeURIComponent(rawEventId)}`;
      const upstream = await fetch(endpoint, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TheSportsRoute/1.0',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (!upstream.ok) {
        res.status(404).json({ error: 'Boxscore not available' });
        return;
      }

      const rawSummary = (await upstream.json()) as Record<string, unknown>;
      const parsed = parseEspnSummaryToBoxscore(league, rawEventId, rawSummary);

      if (boxscoreCache.size >= 100) {
        const oldestKey = boxscoreCache.keys().next().value;
        if (oldestKey) boxscoreCache.delete(oldestKey);
      }
      boxscoreCache.set(cacheKey, {
        expiresAt: Date.now() + BOXSCORE_CACHE_TTL_MS,
        data: parsed,
      });

      res.setHeader('Cache-Control', 'public, max-age=20');
      res.json(parsed);
    } catch {
      res.status(502).json({ error: 'Unable to load live boxscore' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`The Sports Route server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
