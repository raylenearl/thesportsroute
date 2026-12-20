import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Game, TeamId } from '../types';
import { TeamLogo } from './TeamLogo';

interface GamecastModalProps {
  game: Game;
  onClose: () => void;
  onSelectTeam: (teamId: TeamId) => void;
}

export function GamecastModal({ game, onClose, onSelectTeam }: GamecastModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isLive = game.status === 'live';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${game.away.name} at ${game.home.name} Gamecast`}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#dcdee0] w-full max-w-2xl max-h-[88vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#2b2c2d] text-white px-5 py-3 flex items-center justify-between gap-3">
          <div className="text-xs font-semibold flex items-center gap-2">
            <span className={isLive ? 'text-[#ff453a]' : 'text-white/90'}>
              {isLive
                ? `LIVE · ${game.statusText}`
                : game.eventName
                  ? `${game.eventName} · ${game.dateLabel}`
                  : `${game.statusText} · ${game.dateLabel}`}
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
              <div className="text-xs text-[#767a80] tabular-nums">{game.away.record}</div>
            </div>

            <div className="text-center px-2">
              {game.away.score !== null && game.home.score !== null ? (
                <div className="font-display text-4xl sm:text-5xl font-bold tabular-nums text-[#151617] leading-none flex items-center gap-3">
                  <span>{game.away.score}</span>
                  <span className="text-xl text-[#9ca0a6]">–</span>
                  <span>{game.home.score}</span>
                </div>
              ) : (
                <div className="text-sm font-bold text-[#151617]">{game.timeLabel}</div>
              )}
              <div className="text-[11px] text-[#767a80] mt-1.5">{game.venueName}</div>
              <div className="text-[11px] text-[#767a80]">
                {game.network}
                {game.attendance ? ` · Att. ${game.attendance}` : ''}
              </div>
            </div>

            <div className="flex flex-col items-center text-center">
              <TeamLogo
                teamId={game.home.teamId}
                code={game.home.code}
                color={game.home.color}
                league={game.league}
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
              <div className="text-xs text-[#767a80] tabular-nums">{game.home.record}</div>
            </div>
          </div>

          {game.away.lineScores && game.home.lineScores && (
            <div>
              <h3 className="text-xs font-bold text-[#595c60] font-body mb-2">Line Score</h3>
              <div className="overflow-x-auto border border-[#e9eaec] rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-[#fafafa] border-b border-[#e9eaec] text-[#595c60]">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Team</th>
                      {game.periodHeaders.map((hdr) => (
                        <th key={hdr} className="text-center px-2 py-2 font-semibold w-9">
                          {hdr}
                        </th>
                      ))}
                      <th className="text-right px-3 py-2 font-bold text-[#151617]">T</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9eaec] font-mono-num">
                    {[game.away, game.home].map((p) => (
                      <tr key={p.code}>
                        <td className="px-3 py-2 font-semibold text-[#151617] font-body">
                          {p.code}
                        </td>
                        {p.lineScores?.map((val, idx) => (
                          <td key={`${p.code}-${idx}`} className="text-center px-2 py-2 text-[#45484c]">
                            {val}
                          </td>
                        ))}
                        <td className="text-right px-3 py-2 font-bold text-[#151617]">
                          {p.score}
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

          <div className="p-3.5 rounded-lg bg-[#f7f8f9] border border-[#e9eaec]">
            <div className="text-[11px] font-semibold text-[#595c60]">
              {game.status === 'upcoming'
                ? 'Player to Watch'
                : game.isSanDiegoEvent || game.scope === 'national'
                  ? 'Top Performer'
                  : 'Top San Diego Performer'}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-[#151617]">
                {game.topPerformer.name} · {game.topPerformer.teamCode}
              </span>
              <span className="font-mono-num text-xs font-semibold text-[#151617]">
                {game.topPerformer.line}
              </span>
            </div>
          </div>

          {game.statComparison.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#595c60] font-body mb-2.5">
                {game.status === 'upcoming' ? 'Season Comparison' : 'Team Stats'}
              </h3>
              <div className="space-y-3">
                {game.statComparison.map((row) => (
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

          {game.scoringPlays.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#595c60] font-body mb-2">
                Scoring Summary
              </h3>
              <ul className="divide-y divide-[#e9eaec] border border-[#e9eaec] rounded-lg">
                {game.scoringPlays.map((play, idx) => (
                  <li key={`${play.period}-${play.clock}-${idx}`} className="px-4 py-2.5 flex items-start justify-between gap-3 text-xs">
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
        </div>
      </div>
    </div>
  );
}
