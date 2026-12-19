import { useEffect, useState } from 'react';
import { Bookmark, Star, X } from 'lucide-react';
import type { Article, Team, TeamId } from '../types';
import { TeamLogo } from './TeamLogo';

interface MyTeamsModalProps {
  teams: Team[];
  articles: Article[];
  followedIds: TeamId[];
  savedIds: string[];
  onToggleFollow: (teamId: TeamId) => void;
  onToggleSave: (articleId: string) => void;
  onSelectTeam: (teamId: TeamId) => void;
  onSelectArticle: (article: Article) => void;
  onClose: () => void;
}

type ModalFilter = 'all' | 'pro' | 'd1' | 'juco';

export function MyTeamsModal({
  teams,
  articles,
  followedIds,
  savedIds,
  onToggleFollow,
  onToggleSave,
  onSelectTeam,
  onSelectArticle,
  onClose,
}: MyTeamsModalProps) {
  const [filter, setFilter] = useState<ModalFilter>('all');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const savedArticles = articles.filter((a) => savedIds.includes(a.id));

  const visibleTeams = teams.filter((t) => {
    if (filter === 'all') return true;
    if (filter === 'juco') return t.league === 'JUCO';
    if (filter === 'd1') return t.league === 'NCAAF' || t.league === 'NCAAM' || t.league === 'NCAAW';
    return t.league !== 'JUCO' && t.league !== 'NCAAF' && t.league !== 'NCAAM' && t.league !== 'NCAAW';
  });

  const filterOptions: { id: ModalFilter; label: string }[] = [
    { id: 'all', label: `All (${teams.length})` },
    { id: 'pro', label: 'Pro' },
    { id: 'd1', label: 'College D-I' },
    { id: 'juco', label: 'SD JuCo' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Manage My San Diego Teams and Saved Stories"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#dcdee0] w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white border-b border-[#e9eaec] px-5 py-3.5 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#151617] font-body">
            My San Diego Teams & Saved Stories
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded hover:bg-[#f2f3f5] text-[#595c60] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold text-[#595c60] font-body">
                Pin Your Favorite San Diego Teams ({followedIds.length} selected)
              </h3>
              <div className="flex flex-wrap gap-1">
                {filterOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilter(opt.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                      filter === opt.id
                        ? 'bg-[#2b2c2d] text-white'
                        : 'bg-[#f2f3f5] text-[#45484c] hover:bg-[#e5e7ea]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {visibleTeams.map((team) => {
                const active = followedIds.includes(team.id);
                return (
                  <div
                    key={team.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-[#cc0000]/40 bg-[#fdf6f6]'
                        : 'border-[#e9eaec] hover:bg-[#fafafa]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTeam(team.id);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                      <TeamLogo
                        teamId={team.id}
                        code={team.monogram}
                        color={team.primaryColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#151617] truncate">
                          {team.shortName}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-[#767a80] tabular-nums min-w-0">
                          <span className="truncate">{team.leagueLabel}</span>
                          <span className="shrink-0">· {team.record}</span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFollow(team.id)}
                      aria-label={active ? `Unfollow ${team.name}` : `Follow ${team.name}`}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors shrink-0 inline-flex items-center gap-1 ${
                        active
                          ? 'bg-[#cc0000] text-white'
                          : 'bg-[#f2f3f5] text-[#45484c] hover:bg-[#e5e7ea]'
                      }`}
                    >
                      <Star className={`w-3 h-3 ${active ? 'fill-current' : ''}`} />
                      {active ? 'Pinned' : 'Pin'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="pt-5 border-t border-[#e9eaec]">
            <h3 className="text-xs font-bold text-[#595c60] font-body mb-3 flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-[#cc0000]" aria-hidden="true" />
              Saved Stories ({savedArticles.length})
            </h3>
            {savedArticles.length === 0 ? (
              <p className="text-xs text-[#767a80]">
                Bookmark any story on the front page to save it for later reading.
              </p>
            ) : (
              <ul className="divide-y divide-[#e9eaec] border border-[#e9eaec] rounded-lg">
                {savedArticles.map((article) => (
                  <li key={article.id} className="px-4 py-3 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectArticle(article);
                        onClose();
                      }}
                      className="text-left cursor-pointer group"
                    >
                      <div className="text-[11px] font-semibold text-[#cc0000]">
                        {article.kicker}
                      </div>
                      <div className="text-xs font-semibold text-[#151617] group-hover:text-[#cc0000] mt-0.5">
                        {article.title}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      className="text-[11px] font-medium text-[#767a80] hover:text-[#cc0000] shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
