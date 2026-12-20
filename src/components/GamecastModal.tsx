import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Game, LiveBoxscoreDetail, TeamBoxscore, TeamId } from '../types';
import { TeamLogo } from './TeamLogo';

interface GamecastModalProps {
  game: Game;
  onClose: () => void;
  onSelectTeam: (teamId: TeamId) => void;
}

const LIVE_BOXSCORE_REFRESH_MS = 30_000;

export function GamecastModal({ game, onClose, onSelectTeam }: GamecastModalProps) {
  const [liveDetail, setLiveDetail] = useState<LiveBoxscoreDetail | null>(null);
  const [loadingBoxscore, setLoadingBoxscore] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'boxscore'>('summary');
  const [boxscoreTeam, setBoxscoreTeam] = useState<'away' | 'home'>(
    game.home.isSanDiego ? 'home' : 'away'
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    setLiveDetail(null);
    setActiveTab('summary');
    setBoxscoreTeam(game.home.isSanDiego ? 'home' : 'away');

    if (!game.externalEventId) {
      setLoadingBoxscore(false);
      return;
    }

    let cancelled = false;
    const eventId = game.externalEventId;
    const league = game.league;

    const loadDetail = async (isInitial: boolean) => {
      if (isInitial) setLoadingBoxscore(true);
      try {
        const res = await fetch(
          `/api/boxscore?league=${encodeURIComponent(league)}&eventId=${encodeURIComponent(eventId)}`,
          { headers: { Accept: 'application/json' } }
        );
        if (!res.ok) return;
        const ct = res.headers.get('content-type') ?? '';
        if (!ct.includes('application/json')) return;
        const data = (await res.json()) as LiveBoxscoreDetail;
        if (!cancelled && data && data.eventId === eventId) {
          setLiveDetail(data);
        }
      } catch {
        // Fallback smoothly to base game data on static hosts or transient errors
      } finally {
        if (!cancelled && isInitial) setLoadingBoxscore(false);
      }
    };

    void loadDetail(true);

    const timer =
      game.status === 'live'
        ? window.setInterval(() => {
            void loadDetail(false);
          }, LIVE_BOXSCORE_REFRESH_MS)
        : null;

    return () => {
      cancelled = true;
      if (timer !== null) window.clearInterval(timer);
    };
  }, [game.id, game.externalEventId, game.league, game.status, game.home.isSanDiego]);

  const effectiveStatus = liveDetail?.status ?? game.status;
  const effectiveStatusText = liveDetail?.statusText ?? game.statusText;
  const isLive = effectiveStatus === 'live';

  const awayScore =
    liveDetail && liveDetail.awayScore !== undefined ? liveDetail.awayScore : game.away.score;
  const homeScore =
    liveDetail && liveDetail.homeScore !== undefined ? liveDetail.homeScore : game.home.score;
  const awayRecord = liveDetail?.awayRecord || game.away.record;
  const homeRecord = liveDetail?.homeRecord || game.home.record;

  const awayLineScores = liveDetail?.awayLineScores ?? game.away.lineScores;
  const homeLineScores = liveDetail?.homeLineScores ?? game.home.lineScores;
  const periodHeaders = liveDetail?.periodHeaders ?? game.periodHeaders;
  const hasLineScores =
    Boolean(awayLineScores && awayLineScores.length > 0) ||
    Boolean(homeLineScores && homeLineScores.length > 0);

  const statComparison =
    liveDetail && liveDetail.statComparison.length > 0
      ? liveDetail.statComparison
      : game.statComparison;

  const scoringPlays =
    liveDetail && liveDetail.scoringPlays.length > 0
      ? liveDetail.scoringPlays
      : game.scoringPlays;

  const topPerformer = liveDetail?.topPerformer ?? game.topPerformer;
  const leaders = liveDetail?.leaders ?? [];
  const attendance = liveDetail?.attendance ?? game.attendance;
  const playerBoxscores = liveDetail?.playerBoxscores ?? null;
  const activeTeamBox: TeamBoxscore | null = playerBoxscores
    ? boxscoreTeam === 'away'
      ? playerBoxscores.away
      : playerBoxscores.home
    : null;

  const showTopPerformerCard =
    Boolean(topPerformer?.name) &&
    !topPerformer.name.includes(' vs ') &&
    !topPerformer.name.includes(' at ');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${game.away.name} at ${game.home.name} Gamecast`}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#dcdee0] w-full max-w-3xl max-h-[88vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 bg-[#2b2c2d] text-white px-5 py-3 flex items-center justify-between gap-3">
          <div className="text-xs font-semibold flex items-center gap-2">
            <span className={isLive ? 'text-[#ff453a]' : 'text-white/90'}>
              {isLive
                ? `LIVE · ${effectiveStatusText}`
                : game.eventName
                  ? `${game.eventName} · ${game.dateLabel}`
                  : `${effectiveStatusText} · ${game.dateLabel}`}
            </span>
            <span className="text-white/50">·</span>
            <span className="text-white/80">{game.league}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gamecast"
            className="p-1.5 rounded hover:bg-white/10 text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 pb-5 border-b border-[#e9eaec]">
            <div className="flex flex-col items-center text-center">
              <TeamLogo
                teamId={game.away.teamId}
                code={game.away.code}
                color={game.away.color}
                league={game.league}
                logoUrl={game.away.logoUrl}
                size="lg"
              />
              {game.away.teamId ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectTeam(game.away.teamId!);
                    onClose();
                  }}
                  className="mt-2 font-bold text-sm text-[#151617] hover:text-[#cc0000] cursor-pointer"
                >
                  {game.away.name}
                </button>
              ) : (
                <div className="mt-2 font-bold text-sm text-[#151617]">{game.away.name}</div>
              )}
              <div className="text-xs text-[#767a80] tabular-nums">{awayRecord}</div>
            </div>

            <div className="text-center px-2">
              {awayScore !== null && homeScore !== null ? (
                <div className="font-display text-4xl sm:text-5xl font-bold tabular-nums text-[#151617] leading-none flex items-center gap-3">
                  <span>{awayScore}</span>
                  <span className="text-xl text-[#9ca0a6]">–</span>
                  <span>{homeScore}</span>
                </div>
              ) : (
                <div className="text-sm font-bold text-[#151617]">{game.timeLabel}</div>
              )}
              <div className="text-[11px] text-[#767a80] mt-1.5">{game.venueName}</div>
              <div className="text-[11px] text-[#767a80]">
                {game.network}
                {attendance ? ` · Att. ${attendance}` : ''}
              </div>
            </div>

            <div className="flex flex-col items-center text-center">
              <TeamLogo
                teamId={game.home.teamId}
                code={game.home.code}
                color={game.home.color}
                league={game.league}
                logoUrl={game.home.logoUrl}
                size="lg"
              />
              {game.home.teamId ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectTeam(game.home.teamId!);
                    onClose();
                  }}
                  className="mt-2 font-bold text-sm text-[#151617] hover:text-[#cc0000] cursor-pointer"
                >
                  {game.home.name}
                </button>
              ) : (
                <div className="mt-2 font-bold text-sm text-[#151617]">{game.home.name}</div>
              )}
              <div className="text-xs text-[#767a80] tabular-nums">{homeRecord}</div>
            </div>
          </div>

          {playerBoxscores && (
            <div
              className="inline-flex rounded-lg border border-[#dcdee0] bg-[#f4f5f6] p-1"
              role="tablist"
              aria-label="Gamecast views"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'summary'}
                onClick={() => setActiveTab('summary')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'summary'
                    ? 'bg-white text-[#151617] shadow-sm'
                    : 'text-[#595c60] hover:text-[#151617]'
                }`}
              >
                Summary &amp; Team Stats
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'boxscore'}
                onClick={() => setActiveTab('boxscore')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'boxscore'
                    ? 'bg-white text-[#151617] shadow-sm'
                    : 'text-[#595c60] hover:text-[#151617]'
                }`}
              >
                Player Box Score
              </button>
            </div>
          )}

          {loadingBoxscore && !liveDetail && (
            <div className="rounded-lg border border-[#e9eaec] bg-[#fafafa] px-4 py-3 text-xs text-[#595c60]">
              Loading live box score and stats...
            </div>
          )}

          {activeTab === 'boxscore' && playerBoxscores && activeTeamBox ? (
            <div className="space-y-4">
              <div
                className="flex items-center gap-2"
                role="tablist"
                aria-label="Select team box score"
              >
                {(
                  [
                    { key: 'away', team: game.away },
                    { key: 'home', team: game.home },
                  ] as const
                ).map(({ key, team }) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={boxscoreTeam === key}
                    onClick={() => setBoxscoreTeam(key)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      boxscoreTeam === key
                        ? 'bg-[#2b2c2d] text-white border-[#2b2c2d]'
                        : 'bg-white text-[#45484c] border-[#dcdee0] hover:bg-[#f4f5f6]'
                    }`}
                  >
                    <TeamLogo
                      teamId={team.teamId}
                      code={team.code}
                      color={team.color}
                      league={game.league}
                      logoUrl={team.logoUrl}
                      size="xs"
                    />
                    <span>{team.name}</span>
                  </button>
                ))}
              </div>

              {activeTeamBox.groups.length === 0 ? (
                <div className="rounded-lg border border-[#e9eaec] bg-[#fafafa] p-5 text-center text-xs text-[#595c60]">
                  Player statistics will appear once play is underway.
                </div>
              ) : (
                activeTeamBox.groups.map((group) => (
                  <div key={`${activeTeamBox.teamCode}-${group.title}`} className="space-y-2">
                    <h3 className="text-xs font-bold text-[#595c60] font-body">
                      {activeTeamBox.teamName} · {group.title}
                    </h3>
                    <div className="overflow-x-auto border border-[#e9eaec] rounded-lg">
                      <table className="w-full text-xs">
                        <thead className="bg-[#fafafa] border-b border-[#e9eaec] text-[#595c60]">
                          <tr>
                            <th className="text-left px-3 py-2 font-semibold sticky left-0 bg-[#fafafa] min-w-[140px]">
                              Player
                            </th>
                            {group.labels.map((lbl) => (
                              <th
                                key={lbl}
                                className="text-right px-2.5 py-2 font-semibold whitespace-nowrap"
                              >
                                {lbl}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e9eaec]">
                          {group.players.map((row, idx) => (
                            <tr
                              key={`${row.name}-${idx}`}
                              className="hover:bg-[#fafafa] transition-colors"
                            >
                              <td className="px-3 py-2 font-medium text-[#151617] sticky left-0 bg-white whitespace-nowrap">
                                <span className={row.starter ? 'font-bold' : 'font-medium'}>
                                  {row.name}
                                </span>
                                {row.position && (
                                  <span className="ml-1.5 text-[10px] text-[#767a80]">
                                    {row.position}
                                  </span>
                                )}
                              </td>
                              {group.labels.map((lbl, cIdx) => (
                                <td
                                  key={`${row.name}-${lbl}-${cIdx}`}
                                  className={`text-right px-2.5 py-2 font-mono-num whitespace-nowrap ${
                                    cIdx === 0 || lbl === 'PTS' || lbl === 'YDS' || lbl === 'G'
                                      ? 'font-semibold text-[#151617]'
                                      : 'text-[#45484c]'
                                  }`}
                                >
                                  {row.stats[cIdx] ?? '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              {hasLineScores && periodHeaders.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#595c60] font-body mb-2">Line Score</h3>
                  <div className="overflow-x-auto border border-[#e9eaec] rounded-lg">
                    <table className="w-full text-xs">
                      <thead className="bg-[#fafafa] border-b border-[#e9eaec] text-[#595c60]">
                        <tr>
                          <th className="text-left px-3 py-2 font-semibold">Team</th>
                          {periodHeaders.map((hdr) => (
                            <th key={hdr} className="text-center px-2 py-2 font-semibold w-10">
                              {hdr}
                            </th>
                          ))}
                          <th className="text-right px-3 py-2 font-bold text-[#151617]">T</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e9eaec] font-mono-num">
                        {[
                          { p: game.away, lines: awayLineScores, total: awayScore },
                          { p: game.home, lines: homeLineScores, total: homeScore },
                        ].map(({ p, lines, total }) => (
                          <tr key={p.code}>
                            <td className="px-3 py-2 font-semibold text-[#151617] font-body">
                              {p.code}
                            </td>
                            {periodHeaders.map((hdr, idx) => (
                              <td
                                key={`${p.code}-${hdr}-${idx}`}
                                className="text-center px-2 py-2 text-[#45484c]"
                              >
                                {lines && idx < lines.length ? lines[idx] : '—'}
                              </td>
                            ))}
                            <td className="text-right px-3 py-2 font-bold text-[#151617]">
                              {total !== null ? total : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {game.headlineNote && (
                <p className="text-xs leading-relaxed text-[#45484c] bg-[#fafafa] border border-[#e9eaec] rounded-lg px-3.5 py-2.5">
                  {game.headlineNote}
                </p>
              )}

              {leaders.length > 0 ? (
                <div>
                  <h3 className="text-xs font-bold text-[#595c60] font-body mb-2">Game Leaders</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {leaders.map((leader, idx) => (
                      <div
                        key={`${leader.teamCode}-${leader.category}-${idx}`}
                        className="p-3 rounded-lg bg-[#f7f8f9] border border-[#e9eaec] flex items-baseline justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#595c60]">
                            {leader.category} · {leader.teamCode}
                          </div>
                          <div className="text-sm font-bold text-[#151617] truncate">
                            {leader.playerName}
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-[#151617] shrink-0">
                          {leader.displayValue}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                showTopPerformerCard && (
                  <div className="p-3.5 rounded-lg bg-[#f7f8f9] border border-[#e9eaec]">
                    <div className="text-[11px] font-semibold text-[#595c60]">
                      {effectiveStatus === 'upcoming'
                        ? 'Player to Watch'
                        : game.isSanDiegoEvent || game.scope === 'national'
                          ? 'Top Performer'
                          : 'Top San Diego Performer'}
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-[#151617]">
                        {topPerformer.name} · {topPerformer.teamCode}
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-[#151617]">
                        {topPerformer.line}
                      </span>
                    </div>
                  </div>
                )
              )}

              {statComparison.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#595c60] font-body mb-2.5">
                    {effectiveStatus === 'upcoming' ? 'Season Comparison' : 'Team Stats'}
                  </h3>
                  <div className="space-y-3">
                    {statComparison.map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-num font-semibold text-[#151617]">
                            {row.awayValue}
                          </span>
                          <span className="text-[#595c60]">{row.label}</span>
                          <span className="font-mono-num font-semibold text-[#151617]">
                            {row.homeValue}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden bg-[#e9eaec] flex">
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${row.awayShare}%`,
                              backgroundColor: game.away.color,
                            }}
                          />
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${100 - row.awayShare}%`,
                              backgroundColor: game.home.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {scoringPlays.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#595c60] font-body mb-2">
                    Scoring Summary
                  </h3>
                  <ul className="divide-y divide-[#e9eaec] border border-[#e9eaec] rounded-lg">
                    {scoringPlays.map((play, idx) => (
                      <li
                        key={`${play.period}-${play.clock}-${idx}`}
                        className="px-4 py-2.5 flex items-start justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-mono-num font-semibold text-[#595c60]">
                            {play.period} {play.clock}
                          </span>
                          <span className="mx-1.5 text-[#b7bbc0]">·</span>
                          <span className="font-bold text-[#151617]">{play.teamCode}</span>
                          <p className="text-[#45484c] mt-0.5">{play.description}</p>
                        </div>
                        <span className="font-mono-num font-bold text-[#151617] shrink-0">
                          {play.scoreAfter}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
