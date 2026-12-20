import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Game, LeagueId } from '../types';
import { formatScoreboardOrder } from '../utils/sportsLogic';
import { TeamLogo } from './TeamLogo';

interface ScoreboardStripProps {
  games: Game[];
  leagueFilter: string;
  onLeagueFilterChange: (league: string) => void;
  onSelectGame: (game: Game) => void;
  onOpenScores: (scope?: 'local' | 'national' | 'all') => void;
}

const LOCAL_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'All SD Teams' },
  { value: 'MLB', label: 'MLB · Padres' },
  { value: 'MLS', label: 'MLS · SDFC' },
  { value: 'NWSL', label: 'NWSL · Wave' },
  { value: 'NCAAM', label: 'NCAA Men’s Hoops' },
  { value: 'NCAAW', label: 'NCAA Women’s Hoops' },
  { value: 'NCAAF', label: 'NCAA Football' },
  { value: 'AHL', label: 'AHL · Gulls' },
  { value: 'NLL', label: 'NLL · Seals' },
  { value: 'MASL', label: 'MASL · Sockers' },
  { value: 'GLEAGUE', label: 'G League · Clippers' },
  { value: 'IFL', label: 'IFL · Strike Force' },
  { value: 'WNFC', label: 'WNFC · Rebellion' },
  { value: 'JUCO', label: '3C2A · SD JuCo' },
  { value: 'PREP', label: 'CIF-SDS · SD Prep' },
];

const NATIONAL_OPTIONS: { value: string; label: string }[] = [
  { value: 'NATIONAL', label: 'All Major Sports' },
  { value: 'NFL', label: 'NFL' },
  { value: 'NBA', label: 'NBA' },
  { value: 'NHL', label: 'NHL' },
  { value: 'CFP', label: 'CFP Playoff' },
  { value: 'WNBA', label: 'WNBA' },
  { value: 'NAT_MLB', label: 'MLB · Around League' },
  { value: 'EPL', label: 'Premier League' },
];

export function ScoreboardStrip({
  games,
  leagueFilter,
  onLeagueFilterChange,
  onSelectGame,
  onOpenScores,
}: ScoreboardStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const ordered = formatScoreboardOrder(games);

  const scrollBy = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="San Diego Scoreboard"
      className="bg-white border-b border-[#dcdee0] relative"
    >
      <div className="max-w-[1440px] mx-auto flex items-stretch min-h-[96px]">
        <div className="shrink-0 flex flex-col justify-center gap-1.5 px-3 sm:px-4 py-2.5 border-r border-[#e9eaec] bg-[#fafafa] w-[132px] sm:w-[162px]">
          <label htmlFor="sd-league-select" className="sr-only">
            Filter San Diego scoreboard by league
          </label>
          <select
            id="sd-league-select"
            value={leagueFilter}
            onChange={(e) => onLeagueFilterChange(e.target.value)}
            className="text-xs font-semibold text-[#151617] bg-white border border-[#dcdee0] rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#cc0000]/30 cursor-pointer"
          >
            <optgroup label="San Diego Local">
              {LOCAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Around Sports">
              {NATIONAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
          </select>
          <button
            type="button"
            onClick={() => {
              const isNational = NATIONAL_OPTIONS.some((o) => o.value === leagueFilter);
              onOpenScores(isNational ? 'national' : 'local');
            }}
            className="text-[11px] font-semibold text-[#cc0000] hover:underline text-left px-0.5 cursor-pointer whitespace-nowrap"
          >
            Full Scoreboard
          </button>
        </div>

        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label="Scroll scoreboard left"
          className="hidden md:flex items-center justify-center w-8 shrink-0 border-r border-[#e9eaec] text-[#595c60] hover:text-[#151617] hover:bg-[#f4f5f6] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollRef}
          className="flex-1 min-w-0 flex items-stretch overflow-x-auto no-scrollbar divide-x divide-[#e9eaec]"
        >
          {ordered.length === 0 ? (
            <div className="flex items-center justify-center px-6 text-xs text-[#595c60] w-full">
              No San Diego games match this league filter right now.
            </div>
          ) : (
            ordered.map((game) => {
              const isLive = game.status === 'live';
              const leagueShort = game.league === 'GLEAGUE' ? 'G LG' : game.league;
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
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className="shrink-0 w-[166px] sm:w-[180px] px-3 py-2.5 flex flex-col justify-between gap-1.5 text-left hover:bg-[#f7f8f9] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#cc0000]"
                  aria-label={`${game.eventName ? `${game.eventName}: ` : ''}${game.away.name} vs ${game.home.name}, ${game.statusText}`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-semibold tracking-tight leading-tight">
                    <span
                      className={
                        isLive ? 'text-[#cc0000]' : 'text-[#595c60]'
                      }
                    >
                      {isLive ? `LIVE · ${game.statusText.split('·')[0].trim()}` : game.status === 'final' ? 'FINAL' : game.dateLabel}
                    </span>
                    <span className="text-[#767a80] shrink-0">{leagueShort}</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs leading-tight">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <TeamLogo
                          teamId={game.away.teamId}
                          code={game.away.code}
                          color={game.away.color}
                          league={game.league}
                          logoUrl={game.away.logoUrl}
                          size="xs"
                        />
                        <span
                          className={`truncate ${awayWon ? 'font-bold text-[#151617]' : game.status === 'final' ? 'text-[#595c60]' : 'font-semibold text-[#151617]'}`}
                        >
                          {game.away.code}
                        </span>
                      </span>
                      <span
                        className={`font-mono-num text-xs ${awayWon ? 'font-bold text-[#151617]' : game.status === 'final' ? 'text-[#595c60]' : 'font-semibold text-[#151617]'}`}
                      >
                        {game.away.score !== null ? game.away.score : game.away.record}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs leading-tight">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <TeamLogo
                          teamId={game.home.teamId}
                          code={game.home.code}
                          color={game.home.color}
                          league={game.league}
                          logoUrl={game.home.logoUrl}
                          size="xs"
                        />
                        <span
                          className={`truncate ${homeWon ? 'font-bold text-[#151617]' : game.status === 'final' ? 'text-[#595c60]' : 'font-semibold text-[#151617]'}`}
                        >
                          {game.home.code}
                        </span>
                      </span>
                      <span
                        className={`font-mono-num text-xs ${homeWon ? 'font-bold text-[#151617]' : game.status === 'final' ? 'text-[#595c60]' : 'font-semibold text-[#151617]'}`}
                      >
                        {game.home.score !== null ? game.home.score : game.home.record}
                      </span>
                    </div>
                  </div>

                  <div className="text-[10.5px] text-[#767a80] truncate leading-tight">
                    {game.eventName
                      ? `${game.eventName} · ${game.network}`
                      : game.status === 'upcoming'
                        ? `${game.timeLabel} · ${game.network}`
                        : game.venueName}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label="Scroll scoreboard right"
          className="hidden md:flex items-center justify-center w-8 shrink-0 border-l border-[#e9eaec] text-[#595c60] hover:text-[#151617] hover:bg-[#f4f5f6] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
