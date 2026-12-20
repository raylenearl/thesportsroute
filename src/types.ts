export type TeamId =
  | 'padres'
  | 'sdfc'
  | 'wave'
  | 'sdsu-fb'
  | 'sdsu-mbb'
  | 'sdsu-wbb'
  | 'gulls'
  | 'seals'
  | 'sockers'
  | 'clippers'
  | 'usd-mbb'
  | 'usd-wbb'
  | 'usd-fb'
  | 'ucsd-mbb'
  | 'ucsd-wbb'
  | 'strike-force'
  | 'rebellion'
  | 'swc-fb'
  | 'mesa-fb'
  | 'grossmont-fb'
  | 'palomar-fb'
  | 'sdcc-mbb'
  | 'miramar-mbb'
  | 'miracosta-mbb'
  | 'mesa-mbb'
  | 'palomar-mbb'
  | 'swc-mbb'
  | 'grossmont-mbb'
  | 'cuyamaca-mbb'
  | 'miracosta-wbb'
  | 'palomar-wbb'
  | 'cuyamaca-wbb'
  | 'mesa-wbb'
  | 'swc-wbb'
  | 'sdcc-wbb'
  | 'grossmont-wbb';

export type SportCategory = 'all' | 'pro' | 'college' | 'soccer' | 'arena';

export type LeagueId =
  | 'ALL'
  | 'MLB'
  | 'MLS'
  | 'NWSL'
  | 'NCAAF'
  | 'NCAAM'
  | 'NCAAW'
  | 'AHL'
  | 'NLL'
  | 'MASL'
  | 'GLEAGUE'
  | 'IFL'
  | 'WNFC'
  | 'JUCO'
  | 'PREP'
  | 'NFL'
  | 'NBA'
  | 'WNBA'
  | 'NHL'
  | 'EPL'
  | 'CFP';

export type NavTab = 'home' | 'scores' | 'teams' | 'standings' | 'schedule';

export type TeamSubTab = 'home' | 'schedule' | 'roster' | 'stats' | 'news';

export type GameStatus = 'live' | 'final' | 'upcoming';

export interface Player {
  number: string;
  name: string;
  position: string;
  keyStatLabel: string;
  keyStatValue: string;
  secondaryStatLabel: string;
  secondaryStatValue: string;
  hometown: string;
}

export interface TeamStatLine {
  label: string;
  value: string;
  rank: string;
}

export interface Venue {
  id: string;
  name: string;
  neighborhood: string;
  capacity: string;
  surface: string;
  tenantTeamIds: TeamId[];
}

export interface Team {
  id: TeamId;
  name: string;
  shortName: string;
  monogram: string;
  league: Exclude<LeagueId, 'ALL'>;
  leagueLabel: string;
  sport: string;
  categories: Exclude<SportCategory, 'all'>[];
  city: string;
  record: string;
  conferenceRecord: string;
  standing: string;
  streak: string;
  seasonLabel: string;
  venueId: string;
  venueName: string;
  headCoach: string;
  coachTitle: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textOnPrimary: string;
  summary: string;
  roster: Player[];
  teamStats: TeamStatLine[];
}

export interface GameParticipant {
  code: string;
  name: string;
  record: string;
  score: number | null;
  color: string;
  logoUrl?: string;
  isSanDiego?: boolean;
  teamId?: TeamId;
  lineScores?: (string | number)[];
}

export interface ScoringPlay {
  period: string;
  clock: string;
  teamCode: string;
  description: string;
  scoreAfter: string;
}

export interface StatComparison {
  label: string;
  awayValue: string;
  homeValue: string;
  awayShare: number;
}

export interface Game {
  id: string;
  sanDiegoTeamId?: TeamId;
  eventName?: string;
  isSanDiegoEvent?: boolean;
  league: Exclude<LeagueId, 'ALL'>;
  categories: Exclude<SportCategory, 'all'>[];
  status: GameStatus;
  statusText: string;
  dateLabel: string;
  timeLabel: string;
  isoDate: string;
  venueName: string;
  isHome: boolean;
  network: string;
  headlineNote: string;
  away: GameParticipant;
  home: GameParticipant;
  periodHeaders: string[];
  scoringPlays: ScoringPlay[];
  statComparison: StatComparison[];
  topPerformer: {
    name: string;
    teamCode: string;
    line: string;
  };
  attendance?: string;
  scope?: 'local' | 'national';
  externalEventId?: string;
}

export type ArticleVisualKey =
  | 'hero-padres'
  | 'sdfc-night'
  | 'wave-action'
  | 'gulls-hockey'
  | 'sockers-arena'
  | 'graphic-sdsu-mbb'
  | 'graphic-sdsu-wbb'
  | 'graphic-sdsu-fb'
  | 'graphic-seals'
  | 'graphic-clippers'
  | 'graphic-usd'
  | 'graphic-usd-fb'
  | 'graphic-usd-wbb'
  | 'graphic-ucsd'
  | 'graphic-ucsd-wbb'
  | 'graphic-sd-bowls'
  | 'graphic-strike-force'
  | 'graphic-rebellion'
  | 'graphic-juco-fb'
  | 'graphic-juco-mbb'
  | 'nat-nfl-bills'
  | 'nat-nfl-seahawks'
  | 'nat-nba-lakers'
  | 'nat-nhl-oilers'
  | 'nat-mlb-brewers'
  | 'nat-wnba-valkyries'
  | 'nat-cfp-playoff'
  | 'nat-epl-liverpool';

export interface Article {
  id: string;
  teamId?: TeamId;
  league: Exclude<LeagueId, 'ALL'>;
  categories: Exclude<SportCategory, 'all'>[];
  kicker: string;
  title: string;
  deck: string;
  publishedAgo: string;
  readTime: string;
  visualKey: ArticleVisualKey;
  imageAlt: string;
  caption: string;
  isLead?: boolean;
  isSecondary?: boolean;
  body: string[];
  pullQuote?: string;
  keyNumbers?: { label: string; value: string }[];
  scope?: 'local' | 'national';
}

export interface StandingsRow {
  rank: number;
  teamName: string;
  code: string;
  isSanDiego?: boolean;
  teamId?: TeamId;
  metrics: Record<string, string | number>;
}

export interface StandingsGroup {
  id: string;
  title: string;
  subtitle: string;
  league: Exclude<LeagueId, 'ALL'>;
  miniGroup: 'pro' | 'college' | 'arena' | 'national';
  columns: { key: string; label: string; align?: 'left' | 'right' }[];
  rows: StandingsRow[];
}

export interface SearchResult {
  teams: Team[];
  articles: Article[];
  games: Game[];
  venues: Venue[];
  players: { player: Player; team: Team }[];
}

export interface GameUpdateDoc {
  gameId: string;
  isCustom: boolean;
  isPublished: boolean;
  scope: 'local' | 'national';
  league: Exclude<LeagueId, 'ALL'>;
  category: Exclude<SportCategory, 'all'>;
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
  awayScore: number | null;
  awayColor: string;
  homeCode: string;
  homeName: string;
  homeRecord: string;
  homeScore: number | null;
  homeColor: string;
  createdByUid: string;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LiveScoresResponse {
  updatedAt: string;
  games: Game[];
  teamRecords: Record<string, string>;
}

export interface BoxscorePlayerRow {
  name: string;
  position?: string;
  starter?: boolean;
  stats: string[];
}

export interface BoxscoreStatGroup {
  title: string;
  labels: string[];
  players: BoxscorePlayerRow[];
}

export interface TeamBoxscore {
  teamCode: string;
  teamName: string;
  groups: BoxscoreStatGroup[];
}

export interface GameLeaderEntry {
  category: string;
  playerName: string;
  teamCode: string;
  displayValue: string;
}

export interface LiveBoxscoreDetail {
  eventId: string;
  league: Exclude<LeagueId, 'ALL'>;
  updatedAt: string;
  status?: GameStatus;
  statusText?: string;
  attendance?: string;
  awayScore?: number | null;
  homeScore?: number | null;
  awayRecord?: string;
  homeRecord?: string;
  awayLineScores?: (string | number)[];
  homeLineScores?: (string | number)[];
  periodHeaders?: string[];
  headlineNote?: string;
  topPerformer?: {
    name: string;
    teamCode: string;
    line: string;
  };
  leaders: GameLeaderEntry[];
  statComparison: StatComparison[];
  scoringPlays: ScoringPlay[];
  playerBoxscores: {
    away: TeamBoxscore;
    home: TeamBoxscore;
  } | null;
}


