import { useState } from 'react';
import { Star } from 'lucide-react';
import type { SportCategory, Team, TeamId } from '../types';
import { filterTeamsByCategory } from '../utils/sportsLogic';
import { TeamLogo } from './TeamLogo';

interface TeamsViewProps {
  teams: Team[];
  followedIds: TeamId[];
  onSelectTeam: (teamId: TeamId) => void;
  onToggleFollow: (teamId: TeamId) => void;
}

const FILTERS: { id: SportCategory; label: string }[] = [
  { id: 'all', label: 'All Teams' },
  { id: 'pro', label: 'Pro' },
  { id: 'college', label: 'College & JuCo' },
  { id: 'soccer', label: 'Soccer' },
  { id: 'arena', label: 'Arena & Ice' },
];

export function TeamsView({
  teams,
  followedIds,
  onSelectTeam,
  onToggleFollow,
}: TeamsViewProps) {
  const [category, setCategory] = useState<SportCategory>('all');
  const filtered = filterTeamsByCategory(teams, category);

  return (
    <div className="space-y-5">
      <div className="espn-card p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#151617]">
            San Diego Teams Directory
          </h1>
          <p className="text-sm text-[#595c60] mt-1">
            Every pro franchise, Division I squad, and local JuCo program representing San Diego County.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setCategory(opt.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === opt.id
                  ? 'bg-[#2b2c2d] text-white'
                  : 'bg-[#f2f3f5] text-[#45484c] hover:bg-[#e5e7ea]'
              }`}
            >
              {opt.id === 'all' ? `All ${teams.length} Teams` : opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
        {filtered.map((team) => {
          const isFollowed = followedIds.includes(team.id);
          return (
            <article
              key={team.id}
              className="espn-card overflow-hidden flex flex-col justify-between hover:border-[#b7bbc0] transition-colors"
            >
              <div>
                <div
                  className="px-5 py-4 text-white flex items-center justify-between gap-3"
                  style={{
                    background: `linear-gradient(135deg, ${team.primaryColor} 0%, #1b1c1f 100%)`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTeam(team.id)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <TeamLogo
                      teamId={team.id}
                      code={team.monogram}
                      color={team.primaryColor}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold leading-tight truncate text-white">
                        {team.name}
                      </h2>
                      <div className="text-xs text-white/80 mt-0.5 truncate">
                        {team.leagueLabel}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFollow(team.id)}
                    aria-label={isFollowed ? `Unfollow ${team.name}` : `Follow ${team.name}`}
                    className={`p-2 rounded-md transition-colors cursor-pointer shrink-0 ${
                      isFollowed
                        ? 'bg-white text-[#cc0000]'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${isFollowed ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="p-5">
                  <div className="grid grid-cols-2 gap-3 pb-3.5 border-b border-[#e9eaec]">
                    <div>
                      <div className="text-[11px] text-[#767a80]">Record</div>
                      <div className="font-mono-num text-base font-semibold text-[#151617]">
                        {team.record}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#767a80]">Standing</div>
                      <div className="text-xs font-semibold text-[#151617] mt-0.5">
                        {team.standing}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-[13px] leading-relaxed text-[#595c60] line-clamp-3">
                    {team.summary}
                  </p>

                  <div className="mt-3.5 space-y-1 text-xs text-[#595c60]">
                    <div>
                      <span className="font-semibold text-[#151617]">Venue:</span> {team.venueName}
                    </div>
                    <div>
                      <span className="font-semibold text-[#151617]">{team.coachTitle}:</span> {team.headCoach}
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 border-t border-[#e9eaec] bg-[#fafafa] flex items-center justify-between">
                <span className="text-[11px] text-[#767a80]">{team.seasonLabel}</span>
                <button
                  type="button"
                  onClick={() => onSelectTeam(team.id)}
                  className="text-xs font-semibold text-[#cc0000] hover:underline cursor-pointer"
                >
                  Open Team Hub
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
