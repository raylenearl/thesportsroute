import type {
  Article,
  Game,
  LeagueId,
  Player,
  SearchResult,
  SportCategory,
  StandingsGroup,
  Team,
  TeamId,
  Venue,
} from '../types';

export function filterTeamsByCategory(teams: Team[], category: SportCategory): Team[] {
  if (category === 'all') return teams;
  return teams.filter((team) => team.categories.includes(category));
}

export function filterGames(
  games: Game[],
  options: {
    league?: LeagueId;
    category?: SportCategory;
    teamId?: TeamId | 'ALL';
    venueName?: string | 'ALL';
    location?: 'all' | 'home' | 'away';
    status?: Game['status'] | 'all';
  }
): Game[] {
  const {
    league = 'ALL',
    category = 'all',
    teamId = 'ALL',
    venueName = 'ALL',
    location = 'all',
    status = 'all',
  } = options;

  return games.filter((game) => {
    if (league !== 'ALL' && game.league !== league) return false;
    if (category !== 'all' && !game.categories.includes(category)) return false;
    if (
      teamId !== 'ALL' &&
      game.sanDiegoTeamId !== teamId &&
      game.home.teamId !== teamId &&
      game.away.teamId !== teamId
    ) {
      return false;
    }
    if (venueName !== 'ALL' && game.venueName !== venueName) return false;
    if (location === 'home' && !game.isHome) return false;
    if (location === 'away' && game.isHome) return false;
    if (status !== 'all' && game.status !== status) return false;
    return true;
  });
}

export function filterArticles(
  articles: Article[],
  options: {
    category?: SportCategory;
    league?: LeagueId;
    teamId?: TeamId | 'ALL';
    savedIds?: string[];
    onlySaved?: boolean;
  }
): Article[] {
  const {
    category = 'all',
    league = 'ALL',
    teamId = 'ALL',
    savedIds = [],
    onlySaved = false,
  } = options;

  return articles.filter((article) => {
    if (category !== 'all' && !article.categories.includes(category)) return false;
    if (league !== 'ALL' && article.league !== league) return false;
    if (teamId !== 'ALL' && article.teamId !== teamId) return false;
    if (onlySaved && !savedIds.includes(article.id)) return false;
    return true;
  });
}

export function groupGamesByStatus(games: Game[]): {
  live: Game[];
  upcoming: Game[];
  final: Game[];
} {
  return {
    live: games.filter((g) => g.status === 'live'),
    upcoming: games
      .filter((g) => g.status === 'upcoming')
      .sort((a, b) => a.isoDate.localeCompare(b.isoDate)),
    final: games
      .filter((g) => g.status === 'final')
      .sort((a, b) => b.isoDate.localeCompare(a.isoDate)),
  };
}

export function toggleIdInList(list: string[], id: string): string[] {
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  return [...list, id];
}

export function getFollowedTeams(teams: Team[], followedIds: TeamId[]): Team[] {
  return followedIds
    .map((id) => teams.find((t) => t.id === id))
    .filter((t): t is Team => Boolean(t));
}

export function isSanDiegoGame(game: Game): boolean {
  return Boolean(game.home.isSanDiego || game.away.isSanDiego || game.isSanDiegoEvent);
}

export function getSanDiegoOutcome(
  game: Game,
  forTeamId?: TeamId
): 'W' | 'L' | 'D' | null {
  if (game.status !== 'final') return null;
  if (game.home.score === null || game.away.score === null) return null;
  const targetTeamId = forTeamId ?? game.sanDiegoTeamId;
  if (!targetTeamId && !game.home.isSanDiego && !game.away.isSanDiego) return null;
  const targetIsHome =
    (targetTeamId && game.home.teamId === targetTeamId) ||
    (!game.away.teamId && Boolean(game.home.isSanDiego));
  const sdScore = targetIsHome ? game.home.score : game.away.score;
  const oppScore = targetIsHome ? game.away.score : game.home.score;
  if (sdScore > oppScore) return 'W';
  if (sdScore < oppScore) return 'L';
  return 'D';
}

export function searchSanDiegoSports(
  query: string,
  data: {
    teams: Team[];
    articles: Article[];
    games: Game[];
    venues: Venue[];
  }
): SearchResult {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return {
      teams: data.teams.slice(0, 6),
      articles: data.articles.slice(0, 4),
      games: data.games.slice(0, 4),
      venues: data.venues.slice(0, 4),
      players: [],
    };
  }

  const teams = data.teams.filter((t) =>
    `${t.name} ${t.shortName} ${t.league} ${t.leagueLabel} ${t.sport} ${t.venueName} ${t.headCoach} ${t.monogram}`
      .toLowerCase()
      .includes(normalized)
  );

  const articles = data.articles.filter((a) =>
    `${a.title} ${a.deck} ${a.kicker} ${a.league}`
      .toLowerCase()
      .includes(normalized)
  );

  const games = data.games.filter((g) =>
    `${g.eventName ?? ''} ${g.away.name} ${g.away.code} ${g.home.name} ${g.home.code} ${g.league} ${g.venueName} ${g.headlineNote} ${g.topPerformer.name}`
      .toLowerCase()
      .includes(normalized)
  );

  const venues = data.venues.filter((v) =>
    `${v.name} ${v.neighborhood} ${v.surface}`.toLowerCase().includes(normalized)
  );

  const players: { player: Player; team: Team }[] = [];
  for (const team of data.teams) {
    for (const player of team.roster) {
      if (
        `${player.name} ${player.position} ${player.hometown} ${team.name}`
          .toLowerCase()
          .includes(normalized)
      ) {
        players.push({ player, team });
      }
    }
  }

  return { teams, articles, games, venues, players: players.slice(0, 8) };
}

export function getStandingsHighlight(group: StandingsGroup) {
  return group.rows.find((row) => row.isSanDiego) ?? null;
}

export function formatScoreboardOrder(games: Game[]): Game[] {
  const rank: Record<Game['status'], number> = {
    live: 0,
    final: 1,
    upcoming: 2,
  };
  return [...games].sort((a, b) => {
    const statusDiff = rank[a.status] - rank[b.status];
    if (statusDiff !== 0) return statusDiff;
    if (a.status === 'upcoming') return a.isoDate.localeCompare(b.isoDate);
    return b.isoDate.localeCompare(a.isoDate);
  });
}

export function getRelatedArticles(articles: Article[], current: Article, limit = 3): Article[] {
  const sameTeam = current.teamId
    ? articles.filter((a) => a.id !== current.id && a.teamId === current.teamId)
    : [];
  const sameCategory = articles.filter(
    (a) =>
      a.id !== current.id &&
      !sameTeam.includes(a) &&
      a.categories.some((c) => current.categories.includes(c))
  );
  const rest = articles.filter(
    (a) =>
      a.id !== current.id &&
      !sameTeam.includes(a) &&
      !sameCategory.includes(a)
  );
  return [...sameTeam, ...sameCategory, ...rest].slice(0, limit);
}

export function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWriteStorage<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}
