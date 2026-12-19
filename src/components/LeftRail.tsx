import { Bookmark, MapPin, Star } from 'lucide-react';
import type { Team, TeamId, Venue } from '../types';
import { TeamLogo } from './TeamLogo';

interface LeftRailProps {
  teams: Team[];
  venues: Venue[];
  followedIds: TeamId[];
  savedCount: number;
  selectedTeamId: TeamId | null;
  onSelectTeam: (teamId: TeamId) => void;
  onToggleFollow: (teamId: TeamId) => void;
  onOpenMyTeams: () => void;
  onSelectVenue: (venueName: string) => void;
}

export function LeftRail({
  teams,
  venues,
  followedIds,
  savedCount,
  selectedTeamId,
  onSelectTeam,
  onToggleFollow,
  onOpenMyTeams,
  onSelectVenue,
}: LeftRailProps) {
  const followedTeams = followedIds
    .map((id) => teams.find((t) => t.id === id))
    .filter((t): t is Team => Boolean(t));

  const otherTeams = teams.filter((t) => !followedIds.includes(t.id));

  return (
    <aside className="space-y-4 w-full lg:w-[228px] shrink-0">
      <div className="espn-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e9eaec] flex items-center justify-between">
          <h2 className="text-[13px] font-bold tracking-tight text-[#151617] font-body">
            My SD Teams
          </h2>
          <button
            type="button"
            onClick={onOpenMyTeams}
            className="text-[11px] font-semibold text-[#cc0000] hover:underline cursor-pointer whitespace-nowrap"
          >
            Manage
          </button>
        </div>

        <ul className="divide-y divide-[#e9eaec]">
          {followedTeams.length === 0 ? (
            <li className="px-4 py-4 text-xs text-[#595c60]">
              Star any San Diego team below to pin it here.
            </li>
          ) : (
            followedTeams.map((team) => {
              const isSelected = selectedTeamId === team.id;
              return (
                <li
                  key={team.id}
                  className={`flex items-center justify-between pr-2 transition-colors ${isSelected ? 'bg-[#f6f1f1]' : 'hover:bg-[#f7f8f9]'}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTeam(team.id)}
                    className="flex-1 flex items-center gap-2.5 px-3.5 py-2.5 text-left min-w-0 cursor-pointer"
                  >
                    <TeamLogo
                      teamId={team.id}
                      code={team.monogram}
                      color={team.primaryColor}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[#151617] truncate">
                        {team.shortName}
                      </div>
                      <div className="text-[11px] text-[#595c60] truncate tabular-nums">
                        {team.league} · {team.record}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFollow(team.id)}
                    aria-label={`Unfollow ${team.name}`}
                    className="p-1.5 text-[#cc0000] hover:text-[#a60000] cursor-pointer shrink-0"
                  >
                    <Star className="w-3.5 h-3.5 fill-current" />
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <button
          type="button"
          onClick={onOpenMyTeams}
          className="w-full px-4 py-2.5 border-t border-[#e9eaec] bg-[#fafafa] hover:bg-[#f2f3f5] transition-colors flex items-center justify-between text-xs font-medium text-[#151617] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Bookmark className="w-3.5 h-3.5 text-[#cc0000]" aria-hidden="true" />
            Saved Stories
          </span>
          <span className="font-mono-num text-[11px] text-[#595c60]">{savedCount}</span>
        </button>
      </div>

      {otherTeams.length > 0 && (
        <div className="espn-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[#e9eaec]">
            <h2 className="text-[13px] font-bold tracking-tight text-[#151617] font-body">
              More SD Teams
            </h2>
          </div>
          <ul className="divide-y divide-[#e9eaec]">
            {otherTeams.map((team) => (
              <li
                key={team.id}
                className="flex items-center justify-between pr-2 hover:bg-[#f7f8f9] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectTeam(team.id)}
                  className="flex-1 flex items-center gap-2.5 px-3.5 py-2 text-left min-w-0 cursor-pointer"
                >
                  <TeamLogo
                    teamId={team.id}
                    code={team.monogram}
                    color={team.primaryColor}
                    size="xs"
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-[#151617] truncate">
                      {team.shortName}
                    </div>
                    <div className="text-[10.5px] text-[#767a80] truncate tabular-nums">
                      {team.league} · {team.record}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFollow(team.id)}
                  aria-label={`Follow ${team.name}`}
                  className="p-1.5 text-[#9ca0a6] hover:text-[#cc0000] cursor-pointer shrink-0"
                >
                  <Star className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="espn-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e9eaec]">
          <h2 className="text-[13px] font-bold tracking-tight text-[#151617] font-body">
            SD Venues
          </h2>
        </div>
        <ul className="divide-y divide-[#e9eaec]">
          {venues.map((venue) => (
            <li key={venue.id}>
              <button
                type="button"
                onClick={() => onSelectVenue(venue.name)}
                className="w-full px-4 py-2.5 flex items-start gap-2 text-left hover:bg-[#f7f8f9] transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#767a80] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-[#151617] truncate">
                    {venue.name}
                  </div>
                  <div className="text-[10.5px] text-[#767a80] truncate">
                    {venue.neighborhood}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
