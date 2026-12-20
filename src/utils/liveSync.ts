import type {
  Game,
  GameStatus,
  GameUpdateDoc,
  LeagueId,
  SportCategory,
  Team,
  TeamId,
} from '../types';

export type EditableLeague = Exclude<LeagueId, 'ALL'>;

export const ALL_EDITABLE_LEAGUES: { id: EditableLeague; label: string; scope: 'local' | 'national' }[] = [
  { id: 'PREP', label: 'SD Prep (CIF-SDS)', scope: 'local' },
  { id: 'JUCO', label: 'SD JuCo (3C2A)', scope: 'local' },
  { id: 'IFL', label: 'IFL (Strike Force)', scope: 'local' },
  { id: 'WNFC', label: 'WNFC (Rebellion)', scope: 'local' },
  { id: 'MLB', label: 'MLB', scope: 'local' },
  { id: 'MLS', label: 'MLS (SDFC)', scope: 'local' },
  { id: 'NWSL', label: 'NWSL (Wave)', scope: 'local' },
  { id: 'NCAAM', label: 'NCAA Men’s Basketball', scope: 'local' },
  { id: 'NCAAW', label: 'NCAA Women’s Basketball', scope: 'local' },
  { id: 'NCAAF', label: 'NCAA Football', scope: 'local' },
  { id: 'AHL', label: 'AHL (Gulls)', scope: 'local' },
  { id: 'NLL', label: 'NLL (Seals)', scope: 'local' },
  { id: 'MASL', label: 'MASL (Sockers)', scope: 'local' },
  { id: 'GLEAGUE', label: 'NBA G League (Clippers)', scope: 'local' },
  { id: 'NFL', label: 'NFL', scope: 'national' },
  { id: 'NBA', label: 'NBA', scope: 'national' },
  { id: 'WNBA', label: 'WNBA', scope: 'national' },
  { id: 'NHL', label: 'NHL', scope: 'national' },
  { id: 'CFP', label: 'CFP Playoff', scope: 'national' },
  { id: 'EPL', label: 'Premier League', scope: 'national' },
];

export interface RouteResolution {
  view: 'site' | 'admin';
  redirectTo: string | null;
}

export function resolveAppRoute(pathname: string): RouteResolution {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (normalized === '/manage' || normalized.startsWith('/manage/')) {
    return { view: 'admin', redirectTo: '/admin' };
  }
  if (normalized === '/admin' || normalized.startsWith('/admin/')) {
    return { view: 'admin', redirectTo: null };
  }
  return { view: 'site', redirectTo: null };
}

export function defaultCategoryForLeague(league: EditableLeague): Exclude<SportCategory, 'all'> {
  if (league === 'MLS' || league === 'NWSL' || league === 'EPL') return 'soccer';
  if (league === 'MASL' || league === 'NLL' || league === 'IFL' || league === 'AHL') return 'arena';
  if (league === 'NCAAM' || league === 'NCAAW' || league === 'NCAAF' || league === 'JUCO' || league === 'CFP' || league === 'PREP') {
    return 'college';
  }
  return 'pro';
}

export function defaultScopeForLeague(league: EditableLeague): 'local' | 'national' {
  if (['NFL', 'NBA', 'WNBA', 'NHL', 'EPL', 'CFP'].includes(league)) {
    return 'national';
  }
  return 'local';
}

export interface GameUpdateFormInput {
  gameId: string;
  isCustom: boolean;
  scope: 'local' | 'national';
  league: EditableLeague;
  category?: Exclude<SportCategory, 'all'>;
  sanDiegoTeamId?: string;
  eventName?: string;
  status: GameStatus;
  statusText: string;
  dateLabel: string;
  timeLabel: string;
  isoDate: string;
  venueName: string;
  network: string;
  headlineNote: string;
  awayCode: string;
  awayName: string;
  awayRecord: string;
  awayScore: string | number | null;
  awayColor: string;
  homeCode: string;
  homeName: string;
  homeRecord: string;
  homeScore: string | number | null;
  homeColor: string;
}

export type SanitizeResult =
  | { ok: true; data: Omit<GameUpdateDoc, 'createdAt' | 'updatedAt'> }
  | { ok: false; error: string };

const GAME_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const TEAM_CODE_RE = /^[A-Z0-9]{1,8}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const SD_TEAM_ID_RE = /^[a-z0-9-]{0,64}$/;

function parseOptionalScore(raw: string | number | null, status: GameStatus): number | null | 'INVALID' {
  if (raw === null || raw === '') {
    return status === 'upcoming' ? null : 0;
  }
  const n = typeof raw === 'number' ? raw : Number.parseInt(String(raw).trim(), 10);
  if (!Number.isInteger(n) || n < 0 || n > 300) {
    return 'INVALID';
  }
  return n;
}

export function sanitizeGameUpdatePayload(
  input: GameUpdateFormInput,
  adminUid: string,
  existingCreatedByUid?: string
): SanitizeResult {
  const gameId = input.gameId.trim();
  if (!GAME_ID_RE.test(gameId)) {
    return { ok: false, error: 'Game ID must use letters, numbers, hyphens, or underscores only.' };
  }

  const awayCode = input.awayCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const homeCode = input.homeCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (!TEAM_CODE_RE.test(awayCode) || !TEAM_CODE_RE.test(homeCode)) {
    return { ok: false, error: 'Away and home team codes must be 1–8 letters or numbers.' };
  }

  const awayName = input.awayName.trim().slice(0, 80);
  const homeName = input.homeName.trim().slice(0, 80);
  if (!awayName || !homeName) {
    return { ok: false, error: 'Away and home team names are required.' };
  }

  const awayScore = parseOptionalScore(input.awayScore, input.status);
  const homeScore = parseOptionalScore(input.homeScore, input.status);
  if (awayScore === 'INVALID' || homeScore === 'INVALID') {
    return { ok: false, error: 'Scores must be whole numbers between 0 and 300.' };
  }

  const awayColor = HEX_COLOR_RE.test(input.awayColor.trim()) ? input.awayColor.trim() : '#2b2c2d';
  const homeColor = HEX_COLOR_RE.test(input.homeColor.trim()) ? input.homeColor.trim() : '#cc0000';

  const statusText = (input.statusText.trim() || (input.status === 'final' ? 'Final' : input.status === 'live' ? 'Live' : 'Scheduled')).slice(0, 60);
  const dateLabel = (input.dateLabel.trim() || 'Today').slice(0, 40);
  const timeLabel = (input.timeLabel.trim() || statusText).slice(0, 40);
  const isoDate = (input.isoDate.trim().length >= 10 ? input.isoDate.trim() : new Date().toISOString()).slice(0, 40);
  const venueName = (input.venueName.trim() || 'San Diego, CA').slice(0, 120);
  const network = (input.network.trim() || 'Local Coverage').slice(0, 60);
  const headlineNote = input.headlineNote.trim().slice(0, 240);
  const awayRecord = input.awayRecord.trim().slice(0, 32);
  const homeRecord = input.homeRecord.trim().slice(0, 32);

  const category = input.category ?? defaultCategoryForLeague(input.league);
  const payload: Omit<GameUpdateDoc, 'createdAt' | 'updatedAt'> = {
    gameId,
    isCustom: Boolean(input.isCustom),
    isPublished: true,
    scope: input.scope,
    league: input.league,
    category,
    status: input.status,
    statusText,
    dateLabel,
    timeLabel,
    isoDate,
    venueName,
    network,
    headlineNote,
    awayCode,
    awayName,
    awayRecord,
    awayScore,
    awayColor,
    homeCode,
    homeName,
    homeRecord,
    homeScore,
    homeColor,
    createdByUid: (existingCreatedByUid || adminUid).slice(0, 128),
    updatedByUid: adminUid.slice(0, 128),
  };

  const sdTeamId = input.sanDiegoTeamId?.trim().toLowerCase() ?? '';
  if (sdTeamId && SD_TEAM_ID_RE.test(sdTeamId)) {
    payload.sanDiegoTeamId = sdTeamId;
  }

  const eventName = input.eventName?.trim().slice(0, 100) ?? '';
  if (eventName) {
    payload.eventName = eventName;
  }

  return { ok: true, data: payload };
}

export function generateCustomGameId(league: EditableLeague, awayCode: string, homeCode: string): string {
  const cleanAway = awayCode.toLowerCase().replace(/[^a-z0-9]/g, '') || 'awy';
  const cleanHome = homeCode.toLowerCase().replace(/[^a-z0-9]/g, '') || 'hom';
  const stamp = Date.now().toString(36);
  return `custom-${league.toLowerCase()}-${cleanAway}-${cleanHome}-${stamp}`.slice(0, 128);
}

export function gameUpdateToGame(update: GameUpdateDoc, baseGame?: Game): Game {
  if (baseGame) {
    return {
      ...baseGame,
      league: update.league,
      scope: update.scope,
      status: update.status,
      statusText: update.statusText,
      dateLabel: update.dateLabel,
      timeLabel: update.timeLabel,
      isoDate: update.isoDate,
      venueName: update.venueName,
      network: update.network,
      headlineNote: update.headlineNote || baseGame.headlineNote,
      eventName: update.eventName ?? baseGame.eventName,
      away: {
        ...baseGame.away,
        code: update.awayCode,
        name: update.awayName,
        record: update.awayRecord,
        score: update.awayScore,
        color: update.awayColor,
      },
      home: {
        ...baseGame.home,
        code: update.homeCode,
        name: update.homeName,
        record: update.homeRecord,
        score: update.homeScore,
        color: update.homeColor,
      },
    };
  }

  const sdTeamId = update.sanDiegoTeamId as TeamId | undefined;
  return {
    id: update.gameId,
    sanDiegoTeamId: sdTeamId,
    eventName: update.eventName,
    league: update.league,
    categories: [update.category],
    status: update.status,
    statusText: update.statusText,
    dateLabel: update.dateLabel,
    timeLabel: update.timeLabel,
    isoDate: update.isoDate,
    venueName: update.venueName,
    isHome: true,
    network: update.network,
    headlineNote:
      update.headlineNote ||
      `${update.awayName} at ${update.homeName} · ${update.statusText}.`,
    away: {
      code: update.awayCode,
      name: update.awayName,
      record: update.awayRecord,
      score: update.awayScore,
      color: update.awayColor,
    },
    home: {
      code: update.homeCode,
      name: update.homeName,
      record: update.homeRecord,
      score: update.homeScore,
      color: update.homeColor,
      isSanDiego: update.scope === 'local',
      teamId: sdTeamId,
    },
    periodHeaders: update.league === 'MLB' ? ['1', '2', '3', '4', '5', '6', '7', '8', '9'] : ['1', '2', '3', '4'],
    scoringPlays: [],
    statComparison: [],
    topPerformer: {
      name: `${update.awayCode} vs ${update.homeCode}`,
      teamCode: update.homeCode,
      line: update.statusText,
    },
    scope: update.scope,
  };
}

function matchupFingerprint(game: Game): string {
  return `${game.league}:${game.away.code.toUpperCase()}@${game.home.code.toUpperCase()}`;
}

export function mergeGamesWithLiveAndFirestore(
  baseLocal: Game[],
  baseNational: Game[],
  liveFeedGames: Game[],
  firestoreUpdates: GameUpdateDoc[]
): { localGames: Game[]; nationalGames: Game[]; allGames: Game[] } {
  const localMap = new Map<string, Game>();
  const nationalMap = new Map<string, Game>();
  const fingerprintToLocation = new Map<string, { scope: 'local' | 'national'; id: string }>();

  for (const g of baseLocal) {
    const normalized: Game = { ...g, scope: 'local' };
    localMap.set(g.id, normalized);
    fingerprintToLocation.set(matchupFingerprint(normalized), { scope: 'local', id: g.id });
  }
  for (const g of baseNational) {
    const normalized: Game = { ...g, scope: 'national' };
    nationalMap.set(g.id, normalized);
    fingerprintToLocation.set(matchupFingerprint(normalized), { scope: 'national', id: g.id });
  }

  // Layer 2: Merge auto-synced live server feed games
  for (const liveGame of liveFeedGames) {
    const scope: 'local' | 'national' =
      liveGame.scope === 'local' || Boolean(liveGame.sanDiegoTeamId) ? 'local' : 'national';
    const fp = matchupFingerprint(liveGame);
    const matched = fingerprintToLocation.get(fp);

    if (matched) {
      const targetMap = matched.scope === 'local' ? localMap : nationalMap;
      const existing = targetMap.get(matched.id);
      if (existing) {
        targetMap.set(matched.id, {
          ...existing,
          status: liveGame.status,
          statusText: liveGame.statusText,
          timeLabel: liveGame.timeLabel,
          dateLabel: liveGame.dateLabel,
          isoDate: liveGame.isoDate,
          venueName: liveGame.venueName || existing.venueName,
          network: liveGame.network || existing.network,
          headlineNote: liveGame.headlineNote || existing.headlineNote,
          away: {
            ...existing.away,
            record: liveGame.away.record || existing.away.record,
            score: liveGame.away.score,
            lineScores: liveGame.away.lineScores ?? existing.away.lineScores,
          },
          home: {
            ...existing.home,
            record: liveGame.home.record || existing.home.record,
            score: liveGame.home.score,
            lineScores: liveGame.home.lineScores ?? existing.home.lineScores,
          },
        });
        continue;
      }
    }

    const targetMap = scope === 'local' ? localMap : nationalMap;
    targetMap.set(liveGame.id, { ...liveGame, scope });
  }

  // Layer 3: Apply Firestore admin overrides and custom games (highest precedence)
  for (const update of firestoreUpdates) {
    if (!update.isPublished) continue;

    if (localMap.has(update.gameId)) {
      const merged = gameUpdateToGame(update, localMap.get(update.gameId));
      if (update.scope === 'national') {
        localMap.delete(update.gameId);
        nationalMap.set(update.gameId, merged);
      } else {
        localMap.set(update.gameId, merged);
      }
      continue;
    }

    if (nationalMap.has(update.gameId)) {
      const merged = gameUpdateToGame(update, nationalMap.get(update.gameId));
      if (update.scope === 'local') {
        nationalMap.delete(update.gameId);
        localMap.set(update.gameId, merged);
      } else {
        nationalMap.set(update.gameId, merged);
      }
      continue;
    }

    const customGame = gameUpdateToGame(update);
    if (update.scope === 'local') {
      localMap.set(customGame.id, customGame);
    } else {
      nationalMap.set(customGame.id, customGame);
    }
  }

  const localGames = Array.from(localMap.values());
  const nationalGames = Array.from(nationalMap.values());
  return {
    localGames,
    nationalGames,
    allGames: [...localGames, ...nationalGames],
  };
}

export function applyLiveRecordsToTeams(
  teams: Team[],
  liveTeamRecords: Record<string, string>
): Team[] {
  if (!liveTeamRecords || Object.keys(liveTeamRecords).length === 0) {
    return teams;
  }
  return teams.map((team) => {
    const nextRecord = liveTeamRecords[team.id];
    if (!nextRecord || nextRecord === team.record) return team;
    return { ...team, record: nextRecord };
  });
}
