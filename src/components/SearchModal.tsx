import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Article, Game, Team, TeamId, Venue } from '../types';
import { searchSanDiegoSports } from '../utils/sportsLogic';
import { TeamLogo } from './TeamLogo';

interface SearchModalProps {
  teams: Team[];
  articles: Article[];
  games: Game[];
  venues: Venue[];
  onSelectTeam: (teamId: TeamId) => void;
  onSelectArticle: (article: Article) => void;
  onSelectGame: (game: Game) => void;
  onSelectVenue: (venueName: string) => void;
  onClose: () => void;
}

export function SearchModal({
  teams,
  articles,
  games,
  venues,
  onSelectTeam,
  onSelectArticle,
  onSelectGame,
  onSelectVenue,
  onClose,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = searchSanDiegoSports(query, { teams, articles, games, venues });
  const hasAny =
    results.teams.length > 0 ||
    results.players.length > 0 ||
    results.articles.length > 0 ||
    results.games.length > 0 ||
    results.venues.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-start justify-center pt-16 sm:pt-24 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search The Sports Route"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#dcdee0] w-full max-w-2xl max-h-[76vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#e9eaec] flex items-center gap-3">
          <Search className="w-4 h-4 text-[#595c60] shrink-0" aria-hidden="true" />
          <label htmlFor="sd-search-input" className="sr-only">
            Search San Diego teams, players, games, venues, or stories
          </label>
          <input
            ref={inputRef}
            id="sd-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Padres, Snapdragon, Machado, Wave, SDSU..."
            className="flex-1 text-sm text-[#151617] placeholder:text-[#767a80] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[#595c60] hover:text-[#151617] cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded hover:bg-[#f2f3f5] text-[#595c60] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-5">
          {!hasAny ? (
            <div className="py-10 text-center text-sm text-[#595c60]">
              No San Diego teams, players, games, or stories matched “{query}”.
            </div>
          ) : (
            <>
              {results.teams.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold text-[#767a80] mb-2 px-1 font-body">
                    San Diego Teams
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {results.teams.map((team) => (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => {
                          onSelectTeam(team.id);
                          onClose();
                        }}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#f4f5f6] text-left cursor-pointer"
                      >
                        <TeamLogo
                          teamId={team.id}
                          code={team.monogram}
                          color={team.primaryColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#151617] truncate">
                            {team.name}
                          </div>
                          <div className="text-[11px] text-[#767a80] tabular-nums">
                            {team.league} · {team.record}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.players.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold text-[#767a80] mb-2 px-1 font-body">
                    Players
                  </h3>
                  <div className="divide-y divide-[#e9eaec] border border-[#e9eaec] rounded-lg">
                    {results.players.map(({ player, team }) => (
                      <button
                        key={`${team.id}-${player.name}`}
                        type="button"
                        onClick={() => {
                          onSelectTeam(team.id);
                          onClose();
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-[#fafafa] cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#151617]">
                            {player.name} <span className="font-normal text-[#767a80]">#{player.number} · {player.position}</span>
                          </div>
                          <div className="text-[11px] text-[#595c60]">{team.name}</div>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-[#151617]">
                          {player.keyStatValue} {player.keyStatLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.games.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold text-[#767a80] mb-2 px-1 font-body">
                    Games & Scores
                  </h3>
                  <div className="divide-y divide-[#e9eaec] border border-[#e9eaec] rounded-lg">
                    {results.games.map((game) => (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => {
                          onSelectGame(game);
                          onClose();
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#fafafa] cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#151617] truncate">
                            {game.away.name} at {game.home.name}
                          </div>
                          <div className="text-[11px] text-[#767a80]">
                            {game.dateLabel} · {game.venueName}
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-[#151617] shrink-0">
                          {game.away.score !== null && game.home.score !== null
                            ? `${game.away.score}-${game.home.score}`
                            : game.timeLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.articles.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold text-[#767a80] mb-2 px-1 font-body">
                    Stories
                  </h3>
                  <div className="divide-y divide-[#e9eaec] border border-[#e9eaec] rounded-lg">
                    {results.articles.map((article) => (
                      <button
                        key={article.id}
                        type="button"
                        onClick={() => {
                          onSelectArticle(article);
                          onClose();
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#fafafa] cursor-pointer"
                      >
                        <div className="text-[11px] font-semibold text-[#cc0000]">
                          {article.kicker}
                        </div>
                        <div className="text-xs font-semibold text-[#151617] mt-0.5">
                          {article.title}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.venues.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold text-[#767a80] mb-2 px-1 font-body">
                    San Diego Venues
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {results.venues.map((venue) => (
                      <button
                        key={venue.id}
                        type="button"
                        onClick={() => {
                          onSelectVenue(venue.name);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-md bg-[#f2f3f5] hover:bg-[#2b2c2d] hover:text-white text-xs font-medium text-[#151617] transition-colors cursor-pointer"
                      >
                        {venue.name} · {venue.neighborhood}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
