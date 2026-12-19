import { useState } from 'react';
import type { Article, Game, StandingsGroup, TeamId } from '../types';

interface RightRailProps {
  articles: Article[];
  standings: StandingsGroup[];
  upcomingGames: Game[];
  onSelectArticle: (article: Article) => void;
  onSelectGame: (game: Game) => void;
  onSelectTeam: (teamId: TeamId) => void;
  onOpenStandings: () => void;
  onOpenSchedule: () => void;
}

export function RightRail({
  articles,
  standings,
  upcomingGames,
  onSelectArticle,
  onSelectGame,
  onSelectTeam,
  onOpenStandings,
  onOpenSchedule,
}: RightRailProps) {
  const [miniTab, setMiniTab] = useState<'pro' | 'college' | 'arena'>('pro');

  const topHeadlines = articles.slice(0, 7);
  const visibleStandings = standings.filter((s) => s.miniGroup === miniTab).slice(0, 3);
  const bowlGames = upcomingGames.filter((g) => g.isSanDiegoEvent);
  const nextGames = upcomingGames.filter((g) => !g.isSanDiegoEvent).slice(0, 4);

  return (
    <aside className="space-y-4 w-full xl:w-[308px] shrink-0">
      <div className="espn-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e9eaec] flex items-center justify-between">
          <h2 className="text-[14px] font-bold tracking-tight text-[#151617] font-body">
            Top Headlines
          </h2>
          <span className="text-[11px] text-[#767a80]">San Diego</span>
        </div>
        <ul className="divide-y divide-[#e9eaec]">
          {topHeadlines.map((article) => (
            <li key={article.id}>
              <button
                type="button"
                onClick={() => onSelectArticle(article)}
                className="w-full px-4 py-3 text-left hover:bg-[#f7f8f9] transition-colors cursor-pointer group"
              >
                <div className="text-[12.5px] font-medium leading-snug text-[#151617] group-hover:text-[#cc0000] transition-colors">
                  {article.title}
                </div>
                <div className="mt-1 text-[11px] text-[#767a80]">
                  {article.league} · {article.publishedAgo}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {bowlGames.length > 0 && (
        <div className="espn-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[#e9eaec] flex items-center justify-between">
            <h2 className="text-[14px] font-bold tracking-tight text-[#151617] font-body">
              SD Bowl Week
            </h2>
            <span className="text-[11px] font-semibold text-[#cc0000]">Snapdragon Stadium</span>
          </div>
          <ul className="divide-y divide-[#e9eaec]">
            {bowlGames.map((game) => (
              <li key={game.id}>
                <button
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className="w-full px-4 py-3 text-left hover:bg-[#f7f8f9] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#cc0000] truncate">
                      {game.eventName ?? game.statusText}
                    </span>
                    <span className="text-[#595c60] shrink-0">{game.network}</span>
                  </div>
                  <div className="mt-1 text-[13px] font-semibold text-[#151617] group-hover:text-[#cc0000] transition-colors">
                    {game.away.name} vs. {game.home.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#767a80] tabular-nums">
                    {game.dateLabel} · {game.timeLabel}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="espn-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e9eaec] flex items-center justify-between">
          <h2 className="text-[14px] font-bold tracking-tight text-[#151617] font-body">
            SD Standings
          </h2>
          <button
            type="button"
            onClick={onOpenStandings}
            className="text-[11px] font-semibold text-[#cc0000] hover:underline cursor-pointer whitespace-nowrap"
          >
            Full Tables
          </button>
        </div>

        <div className="flex border-b border-[#e9eaec] bg-[#fafafa]" role="tablist" aria-label="Standings snapshot category">
          {(['pro', 'college', 'arena'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={miniTab === tab}
              onClick={() => setMiniTab(tab)}
              className={`flex-1 py-2 text-xs font-semibold capitalize transition-colors cursor-pointer border-b-2 ${
                miniTab === tab
                  ? 'border-[#cc0000] text-[#151617] bg-white'
                  : 'border-transparent text-[#595c60] hover:text-[#151617]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[#e9eaec]">
          {visibleStandings.map((group) => {
            const sdRow = group.rows.find((r) => r.isSanDiego);
            if (!sdRow) return null;
            const summary = (() => {
              const m = sdRow.metrics;
              if (m.pts !== undefined && m.rec !== undefined) return `${m.rec} (${m.pts} pts)`;
              if (m.d !== undefined && m.pts !== undefined) return `${m.w}-${m.l}-${m.d} (${m.pts} pts)`;
              if (m.pct !== undefined) return `${m.w}-${m.l} (${m.pct})`;
              if (m.conf !== undefined && m.ovr !== undefined) return `${m.ovr} (${m.conf})`;
              return `${m.w}-${m.l}`;
            })();
            return (
              <div key={group.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold text-[#595c60] truncate">
                    {group.title}
                  </span>
                  <span className="text-[11px] font-mono-num text-[#767a80] shrink-0">
                    #{sdRow.rank}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => sdRow.teamId && onSelectTeam(sdRow.teamId)}
                  className="w-full flex items-center justify-between text-left hover:text-[#cc0000] transition-colors cursor-pointer"
                >
                  <span className="text-[13px] font-bold text-[#151617] hover:text-[#cc0000] truncate">
                    {sdRow.teamName}
                  </span>
                  <span className="font-mono-num text-[11.5px] font-semibold text-[#151617] shrink-0 ml-2">
                    {summary}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="espn-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e9eaec] flex items-center justify-between">
          <h2 className="text-[14px] font-bold tracking-tight text-[#151617] font-body">
            Coming Up in SD
          </h2>
          <button
            type="button"
            onClick={onOpenSchedule}
            className="text-[11px] font-semibold text-[#cc0000] hover:underline cursor-pointer whitespace-nowrap"
          >
            Schedule
          </button>
        </div>

        <ul className="divide-y divide-[#e9eaec]">
          {nextGames.map((game) => (
            <li key={game.id}>
              <button
                type="button"
                onClick={() => onSelectGame(game)}
                className="w-full px-4 py-3 text-left hover:bg-[#f7f8f9] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] text-[#595c60]">
                  <span className="font-semibold text-[#151617]">
                    {game.dateLabel} · {game.timeLabel}
                  </span>
                  <span>{game.league}</span>
                </div>
                <div className="mt-1 text-[13px] font-semibold text-[#151617]">
                  {game.away.name} at {game.home.name}
                </div>
                <div className="mt-0.5 text-[11px] text-[#767a80]">
                  {game.venueName} · {game.network}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
