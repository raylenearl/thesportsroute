import { useEffect, useState } from 'react';
import type { Game, LeagueId, TeamId } from '../types';
import { filterGames, groupGamesByStatus } from '../utils/sportsLogic';
import { TeamLogo } from './TeamLogo';

interface ScoresViewProps {
  games: Game[];
  nationalGames?: Game[];
  initialScope?: 'local' | 'national' | 'all';
  onSelectGame: (game: Game) => void;
  onSelectTeam: (teamId: TeamId) => void;
}

const LOCAL_LEAGUES: { id: LeagueId; label: string }[] = [
  { id: 'ALL', label: 'All Leagues' },
  { id: 'MLB', label: 'MLB' },
  { id: 'MLS', label: 'MLS' },
  { id: 'NWSL', label: 'NWSL' },
  { id: 'NCAAM', label: 'NCAA MBB' },
  { id: 'NCAAW', label: 'NCAA WBB' },
  { id: 'NCAAF', label: 'NCAA FB' },
  { id: 'AHL', label: 'AHL' },
  { id: 'NLL', label: 'NLL' },
  { id: 'MASL', label: 'MASL' },
  { id: 'GLEAGUE', label: 'G League' },
  { id: 'IFL', label: 'IFL' },
  { id: 'WNFC', label: 'WNFC' },
  { id: 'JUCO', label: 'SD JuCo' },
  { id: 'PREP', label: 'SD Prep' },
];

const NATIONAL_LEAGUES: { id: LeagueId; label: string }[] = [
  { id: 'ALL', label: 'All Major Sports' },
  { id: 'NFL', label: 'NFL' },
  { id: 'NBA', label: 'NBA' },
  { id: 'NHL', label: 'NHL' },
  { id: 'CFP', label: 'CFP Playoff' },
  { id: 'MLB', label: 'MLB' },
  { id: 'WNBA', label: 'WNBA' },
  { id: 'EPL', label: 'Premier League' },
];

const ALL_LEAGUES: { id: LeagueId; label: string }[] = [
  { id: 'ALL', label: 'All Sports' },
  { id: 'NFL', label: 'NFL' },
  { id: 'MLB', label: 'MLB' },
  { id: 'NBA', label: 'NBA' },
  { id: 'WNBA', label: 'WNBA' },
  { id: 'NHL', label: 'NHL' },
  { id: 'CFP', label: 'CFP' },
  { id: 'EPL', label: 'EPL' },
  { id: 'MLS', label: 'MLS' },
  { id: 'NWSL', label: 'NWSL' },
  { id: 'NCAAM', label: 'NCAA MBB' },
  { id: 'NCAAW', label: 'NCAA WBB' },
  { id: 'NCAAF', label: 'NCAA FB' },
  { id: 'AHL', label: 'AHL' },
  { id: 'NLL', label: 'NLL' },
  { id: 'MASL', label: 'MASL' },
  { id: 'GLEAGUE', label: 'G League' },
  { id: 'IFL', label: 'IFL' },
  { id: 'WNFC', label: 'WNFC' },
  { id: 'JUCO', label: 'SD JuCo' },
  { id: 'PREP', label: 'SD Prep' },
];

export function ScoresView({
  games,
  nationalGames = [],
  initialScope = 'local',
  onSelectGame,
  onSelectTeam,
}: ScoresViewProps) {
  const [scope, setScope] = useState<'local' | 'national' | 'all'>(initialScope);
  const [league, setLeague] = useState<LeagueId>('ALL');

  useEffect(() => {
    setScope(initialScope);
    setLeague('ALL');
  }, [initialScope]);

  const activePool =
    scope === 'local'
      ? games
      : scope === 'national'
        ? nationalGames
        : [...games, ...nationalGames];

  const leagueOptions =
    scope === 'local'
      ? LOCAL_LEAGUES
      : scope === 'national'
        ? NATIONAL_LEAGUES
        : ALL_LEAGUES;

  const filtered = filterGames(activePool, { league });
  const grouped = groupGamesByStatus(filtered);

  const sections: { key: string; title: string; items: Game[] }[] = [
    { key: 'live', title: 'Live Now', items: grouped.live },
    {
      key: 'upcoming',
      title:
        scope === 'local'
          ? 'Upcoming San Diego Matchups'
          : scope === 'national'
            ? 'Upcoming Major Matchups'
            : 'Upcoming Matchups',
      items: grouped.upcoming,
    },
    {
      key: 'final',
      title:
        scope === 'local'
          ? 'Recent Finals & 2026 Highlights'
          : scope === 'national'
            ? 'Recent National Finals & 2026 Champions'
            : 'Recent Finals & 2026 Highlights',
      items: grouped.final,
    },
  ].filter((section) => section.items.length > 0);

  return (
    <div className="space-y-5">
      <div className="espn-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#151617]">
              {scope === 'local'
                ? 'San Diego Scoreboard'
                : scope === 'national'
                  ? 'Major Sports Scoreboard'
                  : 'All Sports Scoreboard'}
            </h1>
            <p className="text-sm text-[#595c60] mt-1">
              {scope === 'local'
                ? 'Live scores, final box scores, and upcoming tipoffs across every San Diego pro and college team.'
                : scope === 'national'
                  ? 'NFL, NBA, NHL, CFP Playoff, MLB, WNBA, and Premier League scores and key results.'
                  : 'San Diego local teams alongside major national and international sports.'}
            </p>
          </div>

          {nationalGames.length > 0 && (
            <div
              className="inline-flex rounded-lg border border-[#dcdee0] bg-[#f4f5f6] p-1 self-start sm:self-auto"
              role="tablist"
              aria-label="Scoreboard scope"
            >
              {(
                [
                  { id: 'local', label: 'San Diego' },
                  { id: 'national', label: 'National' },
                  { id: 'all', label: 'All Sports' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={scope === item.id}
                  onClick={() => {
                    setScope(item.id);
                    setLeague('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    scope === item.id
                      ? 'bg-white text-[#151617] shadow-sm'
                      : 'text-[#595c60] hover:text-[#151617]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#e9eaec]">
          {leagueOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLeague(opt.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                league === opt.id
                  ? 'bg-[#2b2c2d] text-white'
                  : 'bg-[#f2f3f5] text-[#45484c] hover:bg-[#e5e7ea]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="espn-card p-10 text-center">
          <p className="text-sm text-[#595c60]">No games found for this league filter.</p>
          <button
            type="button"
            onClick={() => setLeague('ALL')}
            className="mt-3 px-4 py-2 bg-[#cc0000] text-white text-xs font-semibold rounded-md cursor-pointer"
          >
            Show All Games
          </button>
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.key} className="space-y-3">
            <h2 className="text-xl font-bold tracking-tight text-[#151617] px-1">
              {section.title}
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {section.items.map((game) => {
                const isLive = game.status === 'live';
                const awayWon =
                  game.status === 'final' &&
                  game.away.score !== null &&
                  game.home.score !== null &&
                  game.away.score > game.home.score;
                const homeWon =
                  game.status === 'final' &&
                  game.away.score !== null &&
                  game.home.score !== null &&
                  game.home.score > game.away.score;

                return (
                  <div
                    key={game.id}
                    className="espn-card p-4 flex flex-col justify-between hover:border-[#b7bbc0] transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e9eaec] text-xs">
                        <span
                          className={`font-bold ${
                            isLive || game.eventName ? 'text-[#cc0000]' : 'text-[#151617]'
                          }`}
                        >
                          {isLive
                            ? `LIVE · ${game.statusText}`
                            : game.eventName
                              ? `${game.eventName} · ${game.dateLabel} · ${game.timeLabel}`
                              : `${game.statusText} · ${game.dateLabel}`}
                        </span>
                        <span className="text-[#595c60]">
                          {game.league} · {game.network}
                        </span>
                      </div>

                      <div className="py-3 space-y-2.5">
                        {[
                          { p: game.away, won: awayWon },
                          { p: game.home, won: homeWon },
                        ].map(({ p, won }) => (
                          <div
                            key={p.code}
                            className="flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <TeamLogo
                                teamId={p.teamId}
                                code={p.code}
                                color={p.color}
                                league={game.league}
                                logoUrl={p.logoUrl}
                                size="md"
                              />
                              <div className="min-w-0">
                                {p.teamId ? (
                                  <button
                                    type="button"
                                    onClick={() => onSelectTeam(p.teamId!)}
                                    className={`text-sm hover:text-[#cc0000] transition-colors cursor-pointer truncate block text-left ${
                                      won || p.isSanDiego
                                        ? 'font-bold text-[#151617]'
                                        : 'font-medium text-[#45484c]'
                                    }`}
                                  >
                                    {p.name}
                                  </button>
                                ) : (
                                  <div
                                    className={`text-sm truncate ${
                                      won ? 'font-bold text-[#151617]' : 'font-medium text-[#45484c]'
                                    }`}
                                  >
                                    {p.name}
                                  </div>
                                )}
                                <div className="text-[11px] text-[#767a80] tabular-nums">
                                  {p.record}
                                  {p.isSanDiego ? ' · San Diego' : ''}
                                </div>
                              </div>
                            </div>

                            <div
                              className={`font-display text-3xl font-bold tabular-nums leading-none ${
                                won
                                  ? 'text-[#151617]'
                                  : game.status === 'final'
                                    ? 'text-[#767a80]'
                                    : 'text-[#151617]'
                              }`}
                            >
                              {p.score !== null ? p.score : '—'}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="text-xs text-[#595c60] pt-2.5 border-t border-[#e9eaec]">
                        {game.headlineNote}
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#e9eaec] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#767a80] truncate">{game.venueName}</span>
                      <button
                        type="button"
                        onClick={() => onSelectGame(game)}
                        className="px-3 py-1.5 rounded-md bg-[#f2f3f5] hover:bg-[#2b2c2d] hover:text-white text-[#151617] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {game.status === 'upcoming' ? 'Game Preview' : 'Box Score'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
