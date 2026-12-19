import { useEffect, useState } from 'react';
import type { Game, Team, TeamId, Venue } from '../types';
import { filterGames, getSanDiegoOutcome } from '../utils/sportsLogic';
import { TeamLogo } from './TeamLogo';

interface ScheduleViewProps {
  games: Game[];
  teams: Team[];
  venues: Venue[];
  initialVenueFilter?: string;
  onSelectGame: (game: Game) => void;
  onSelectTeam: (teamId: TeamId) => void;
}

export function ScheduleView({
  games,
  teams,
  venues,
  initialVenueFilter = 'ALL',
  onSelectGame,
  onSelectTeam,
}: ScheduleViewProps) {
  const [venueName, setVenueName] = useState<string>(initialVenueFilter);
  const [teamId, setTeamId] = useState<TeamId | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | Game['status']>('all');

  useEffect(() => {
    setVenueName(initialVenueFilter);
  }, [initialVenueFilter]);

  const filtered = filterGames(games, {
    venueName,
    teamId,
    status: statusFilter,
  }).sort((a, b) => b.isoDate.localeCompare(a.isoDate));

  return (
    <div className="space-y-5">
      <div className="espn-card p-5 space-y-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#151617]">
            San Diego Schedule & Venues
          </h1>
          <p className="text-sm text-[#595c60] mt-1">
            Filter upcoming games and 2026 results across Petco Park, Snapdragon Stadium, Viejas Arena, Pechanga Arena, Frontwave Arena, and local college courts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#e9eaec]">
          <label className="block">
            <span className="text-[11px] font-semibold text-[#595c60]">Venue</span>
            <select
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#dcdee0] bg-white px-3 py-2 text-xs font-medium text-[#151617] focus:outline-none focus:ring-2 focus:ring-[#cc0000]/30"
            >
              <option value="ALL">All San Diego Venues</option>
              {venues.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name} ({v.neighborhood})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold text-[#595c60]">Team</span>
            <select
              value={teamId}
              onChange={(e) => setTeamId(e.target.value as TeamId | 'ALL')}
              className="mt-1 w-full rounded-md border border-[#dcdee0] bg-white px-3 py-2 text-xs font-medium text-[#151617] focus:outline-none focus:ring-2 focus:ring-[#cc0000]/30"
            >
              <option value="ALL">All San Diego Teams</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold text-[#595c60]">Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | Game['status'])}
              className="mt-1 w-full rounded-md border border-[#dcdee0] bg-white px-3 py-2 text-xs font-medium text-[#151617] focus:outline-none focus:ring-2 focus:ring-[#cc0000]/30"
            >
              <option value="all">All Statuses</option>
              <option value="live">Live Now</option>
              <option value="upcoming">Upcoming</option>
              <option value="final">Final Results</option>
            </select>
          </label>
        </div>
      </div>

      <section className="espn-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[#595c60]">No games match the selected venue and team filters.</p>
            <button
              type="button"
              onClick={() => {
                setVenueName('ALL');
                setTeamId('ALL');
                setStatusFilter('all');
              }}
              className="mt-3 px-4 py-2 bg-[#cc0000] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#fafafa] border-b border-[#e9eaec] text-[11px] text-[#595c60]">
                <tr>
                  <th className="text-left px-5 py-2.5 font-semibold">Date / Time</th>
                  <th className="text-left px-4 py-2.5 font-semibold">League</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Matchup</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Venue</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Result / Broadcast</th>
                  <th className="text-right px-5 py-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eaec]">
                {filtered.map((game) => {
                  const outcome = getSanDiegoOutcome(
                    game,
                    teamId !== 'ALL' ? teamId : undefined
                  );
                  return (
                    <tr key={game.id} className="hover:bg-[#fafafa]">
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        <div className="font-semibold text-[#151617]">{game.dateLabel}</div>
                        <div
                          className={
                            game.status === 'live'
                              ? 'text-[#cc0000] font-semibold'
                              : 'text-[#767a80]'
                          }
                        >
                          {game.status === 'live' ? `LIVE · ${game.statusText}` : game.timeLabel}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#595c60]">
                        {game.league}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <TeamLogo
                            teamId={game.home.teamId}
                            code={game.home.code}
                            color={game.home.color}
                            size="xs"
                          />
                          <div className="min-w-0">
                            {game.eventName && (
                              <div className="text-[10.5px] font-bold text-[#cc0000] leading-tight">
                                {game.eventName}
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                game.sanDiegoTeamId
                                  ? onSelectTeam(game.sanDiegoTeamId)
                                  : onSelectGame(game)
                              }
                              className="font-semibold text-[#151617] hover:text-[#cc0000] cursor-pointer text-left text-[13px]"
                            >
                              {game.away.name} {game.isSanDiegoEvent ? 'vs.' : 'at'} {game.home.name}
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#595c60] whitespace-nowrap">
                        {game.venueName}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-xs whitespace-nowrap">
                        {game.away.score !== null && game.home.score !== null ? (
                          <span className="font-semibold text-[#151617]">
                            {outcome ? `${outcome} · ` : ''}
                            {game.away.score}-{game.home.score}
                          </span>
                        ) : (
                          <span className="text-[#595c60]">{game.network}</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectGame(game)}
                          className="text-xs font-semibold text-[#cc0000] hover:underline cursor-pointer"
                        >
                          {game.status === 'upcoming' ? 'Preview' : 'Box Score'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
