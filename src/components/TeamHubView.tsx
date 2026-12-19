import { useState } from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import type { Article, Game, Team, TeamSubTab } from '../types';
import { getSanDiegoOutcome } from '../utils/sportsLogic';
import { EditorialVisual } from './EditorialVisual';
import { TeamLogo } from './TeamLogo';

interface TeamHubViewProps {
  team: Team;
  allGames: Game[];
  allArticles: Article[];
  isFollowed: boolean;
  onToggleFollow: () => void;
  onBack: () => void;
  onSelectGame: (game: Game) => void;
  onSelectArticle: (article: Article) => void;
}

const SUB_TABS: { id: TeamSubTab; label: string }[] = [
  { id: 'home', label: 'Overview' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'roster', label: 'Roster' },
  { id: 'stats', label: 'Stats' },
  { id: 'news', label: 'News' },
];

export function TeamHubView({
  team,
  allGames,
  allArticles,
  isFollowed,
  onToggleFollow,
  onBack,
  onSelectGame,
  onSelectArticle,
}: TeamHubViewProps) {
  const [subTab, setSubTab] = useState<TeamSubTab>('home');

  const teamGames = allGames.filter(
    (g) =>
      g.sanDiegoTeamId === team.id ||
      g.home.teamId === team.id ||
      g.away.teamId === team.id
  );
  const teamArticles = allArticles.filter((a) => a.teamId === team.id);

  return (
    <div className="space-y-4">
      <div className="espn-card overflow-hidden">
        <div
          className="px-5 sm:px-7 py-6 text-white"
          style={{
            background: `linear-gradient(125deg, ${team.primaryColor} 0%, #16171a 100%)`,
          }}
        >
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to The Sports Route
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <TeamLogo
                teamId={team.id}
                code={team.monogram}
                color={team.primaryColor}
                size="xl"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white/80">
                  {team.leagueLabel} · {team.venueName}
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold leading-none tracking-tight text-white mt-1">
                  {team.name}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/90 tabular-nums">
                  <span className="font-mono-num font-semibold">{team.record}</span>
                  <span aria-hidden="true">·</span>
                  <span>{team.standing}</span>
                  <span aria-hidden="true">·</span>
                  <span>{team.coachTitle}: {team.headCoach}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleFollow}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isFollowed
                  ? 'bg-white text-[#cc0000] hover:bg-white/90'
                  : 'bg-[#cc0000] text-white hover:bg-[#b00000]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isFollowed ? 'fill-current' : ''}`} />
              {isFollowed ? 'Following' : 'Follow Team'}
            </button>
          </div>
        </div>

        <div
          className="px-4 sm:px-6 bg-white border-t border-[#e9eaec] flex items-center gap-1 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label={`${team.name} sections`}
        >
          {SUB_TABS.map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`relative px-4 py-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'text-[#151617]' : 'text-[#595c60] hover:text-[#151617]'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[3px]"
                    style={{ backgroundColor: '#cc0000' }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'home' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {team.teamStats.slice(0, 4).map((stat) => (
              <div key={stat.label} className="espn-card p-4">
                <div className="text-[11px] text-[#767a80]">{stat.label}</div>
                <div className="mt-1 font-display text-3xl font-bold text-[#151617] tabular-nums leading-none">
                  {stat.value}
                </div>
                <div className="mt-1 text-[11px] font-medium text-[#595c60]">{stat.rank}</div>
              </div>
            ))}
          </div>

          <div className="espn-card p-5">
            <h2 className="text-lg font-bold text-[#151617] font-body">Season Outlook</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#45484c] max-w-3xl">{team.summary}</p>
          </div>

          {teamArticles.length > 0 && (
            <div className="espn-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#e9eaec] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#151617] font-body">Latest Coverage</h2>
                <button
                  type="button"
                  onClick={() => setSubTab('news')}
                  className="text-xs font-semibold text-[#cc0000] hover:underline cursor-pointer"
                >
                  All News
                </button>
              </div>
              <div className="divide-y divide-[#e9eaec]">
                {teamArticles.map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="w-full p-4 flex flex-col sm:flex-row gap-4 text-left hover:bg-[#fafafa] transition-colors cursor-pointer group"
                  >
                    <div className="w-full sm:w-[180px] shrink-0 rounded-md overflow-hidden">
                      <EditorialVisual article={article} team={team} aspectClass="aspect-[16/10]" compact />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-[#cc0000]">{article.kicker}</div>
                      <h3 className="text-xl font-bold text-[#151617] group-hover:text-[#cc0000] leading-tight mt-1">
                        {article.title}
                      </h3>
                      <p className="text-xs text-[#595c60] mt-1.5 leading-relaxed">{article.deck}</p>
                      <div className="text-[11px] text-[#767a80] mt-2">
                        {article.publishedAgo} · {article.readTime}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {teamGames.length > 0 && (
            <div className="espn-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#e9eaec] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#151617] font-body">Recent & Upcoming</h2>
                <button
                  type="button"
                  onClick={() => setSubTab('schedule')}
                  className="text-xs font-semibold text-[#cc0000] hover:underline cursor-pointer"
                >
                  Full Schedule
                </button>
              </div>
              <div className="divide-y divide-[#e9eaec]">
                {teamGames.map((game) => {
                  const outcome = getSanDiegoOutcome(game, team.id);
                  return (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => onSelectGame(game)}
                      className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#fafafa] cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#151617]">
                          {game.dateLabel} · {game.status === 'upcoming' ? game.timeLabel : game.statusText}
                        </div>
                        <div className="text-sm font-semibold text-[#151617] mt-0.5">
                          {game.away.name} at {game.home.name}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-mono-num">
                        {game.away.score !== null && game.home.score !== null ? (
                          <span className="font-semibold text-[#151617]">
                            {outcome ? `${outcome} · ` : ''}
                            {game.away.score}-{game.home.score}
                          </span>
                        ) : (
                          <span className="text-[#595c60]">{game.network}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'schedule' && (
        <div className="espn-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e9eaec]">
            <h2 className="text-base font-bold text-[#151617] font-body">{team.name} Schedule & Results</h2>
          </div>
          {teamGames.length === 0 ? (
            <div className="p-8 text-sm text-[#595c60]">No scheduled fixtures posted yet for this window.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#fafafa] border-b border-[#e9eaec] text-[11px] text-[#595c60]">
                  <tr>
                    <th className="text-left px-5 py-2.5 font-semibold">Date</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Matchup</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Venue</th>
                    <th className="text-right px-4 py-2.5 font-semibold">Status / Score</th>
                    <th className="text-right px-5 py-2.5 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e9eaec]">
                  {teamGames.map((game) => {
                    const outcome = getSanDiegoOutcome(game, team.id);
                    return (
                      <tr key={game.id} className="hover:bg-[#fafafa]">
                        <td className="px-5 py-3 text-xs font-medium text-[#151617] whitespace-nowrap">
                          {game.dateLabel}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#151617]">
                          {game.away.name} at {game.home.name}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#595c60]">{game.venueName}</td>
                        <td className="px-4 py-3 text-right font-mono-num text-xs font-semibold text-[#151617] whitespace-nowrap">
                          {game.away.score !== null && game.home.score !== null
                            ? `${outcome ? `${outcome} ` : ''}${game.away.score}-${game.home.score}`
                            : game.timeLabel}
                        </td>
                        <td className="px-5 py-3 text-right">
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
        </div>
      )}

      {subTab === 'roster' && (
        <div className="espn-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e9eaec]">
            <h2 className="text-base font-bold text-[#151617] font-body">{team.name} Key Roster</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#fafafa] border-b border-[#e9eaec] text-[11px] text-[#595c60]">
                <tr>
                  <th className="text-left px-5 py-2.5 font-semibold">#</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Player</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Pos</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Primary Stat</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Secondary</th>
                  <th className="text-left px-5 py-2.5 font-semibold">Hometown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eaec]">
                {team.roster.map((player) => (
                  <tr key={player.name} className="hover:bg-[#fafafa]">
                    <td className="px-5 py-3 font-mono-num text-xs text-[#767a80]">{player.number}</td>
                    <td className="px-4 py-3 font-semibold text-[#151617]">{player.name}</td>
                    <td className="px-4 py-3 text-xs text-[#595c60]">{player.position}</td>
                    <td className="px-4 py-3 text-right font-mono-num text-xs font-semibold text-[#151617] whitespace-nowrap">
                      {player.keyStatValue} {player.keyStatLabel}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-xs text-[#595c60] whitespace-nowrap">
                      {player.secondaryStatValue} {player.secondaryStatLabel}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#595c60]">{player.hometown}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'stats' && (
        <div className="espn-card p-5">
          <h2 className="text-base font-bold text-[#151617] font-body mb-4">
            {team.seasonLabel} Team Metrics
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {team.teamStats.map((stat) => (
              <div
                key={stat.label}
                className="p-4 border border-[#e9eaec] rounded-lg bg-[#fafafa]"
              >
                <div className="text-xs text-[#595c60]">{stat.label}</div>
                <div className="mt-1 font-display text-3xl font-bold text-[#151617] tabular-nums">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs font-medium text-[#767a80]">{stat.rank}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'news' && (
        <div className="espn-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e9eaec]">
            <h2 className="text-base font-bold text-[#151617] font-body">{team.name} News Archive</h2>
          </div>
          {teamArticles.length === 0 ? (
            <div className="p-8 text-sm text-[#595c60]">No stories filed yet for this team.</div>
          ) : (
            <div className="divide-y divide-[#e9eaec]">
              {teamArticles.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  className="w-full p-5 text-left hover:bg-[#fafafa] cursor-pointer block group"
                >
                  <div className="text-xs font-semibold text-[#cc0000]">{article.kicker}</div>
                  <h3 className="text-2xl font-bold text-[#151617] group-hover:text-[#cc0000] mt-1 leading-tight">
                    {article.title}
                  </h3>
                  <p className="text-sm text-[#595c60] mt-1.5 leading-relaxed">{article.deck}</p>
                  <div className="text-xs text-[#767a80] mt-2">
                    {article.publishedAgo} · {article.readTime}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
