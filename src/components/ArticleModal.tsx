import { useEffect } from 'react';
import { Bookmark, X } from 'lucide-react';
import type { Article, Team, TeamId } from '../types';
import { EditorialVisual } from './EditorialVisual';

interface ArticleModalProps {
  article: Article;
  team?: Team;
  related: Article[];
  teams: Team[];
  isSaved: boolean;
  onToggleSave: (articleId: string) => void;
  onSelectArticle: (article: Article) => void;
  onSelectTeam: (teamId: TeamId) => void;
  onClose: () => void;
}

export function ArticleModal({
  article,
  team,
  related,
  teams,
  isSaved,
  onToggleSave,
  onSelectArticle,
  onSelectTeam,
  onClose,
}: ArticleModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#dcdee0] w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#e9eaec] px-5 py-3 flex items-center justify-between gap-3">
          {article.teamId ? (
            <button
              type="button"
              onClick={() => {
                onSelectTeam(article.teamId!);
                onClose();
              }}
              className="text-xs font-bold text-[#cc0000] hover:underline cursor-pointer truncate"
            >
              {article.kicker}
            </button>
          ) : (
            <span className="text-xs font-bold text-[#cc0000] truncate">
              {article.kicker}
            </span>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(article.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#cc0000] text-white'
                  : 'bg-[#f2f3f5] text-[#151617] hover:bg-[#e5e7ea]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Saved' : 'Save Story'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close article"
              className="p-1.5 rounded hover:bg-[#f2f3f5] text-[#595c60] hover:text-[#151617] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <article className="p-5 sm:p-8">
          <h1 className="text-3xl sm:text-[42px] font-bold leading-[1.06] tracking-tight text-[#151617] text-balance">
            {article.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#45484c] max-w-2xl">
            {article.deck}
          </p>

          <div className="mt-4 pb-5 border-b border-[#e9eaec] flex flex-wrap items-center gap-2 text-xs text-[#595c60]">
            <span>{article.publishedAgo}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTime}</span>
          </div>

          <figure className="mt-5">
            <div className="rounded-lg overflow-hidden">
              <EditorialVisual article={article} team={team} aspectClass="aspect-[16/9]" priority />
            </div>
            <figcaption className="mt-2 text-xs text-[#767a80]">{article.caption}</figcaption>
          </figure>

          {article.keyNumbers && article.keyNumbers.length > 0 && (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-[#e9eaec]">
              {article.keyNumbers.map((item) => (
                <div key={item.label}>
                  <div className="text-[11px] text-[#767a80]">{item.label}</div>
                  <div className="font-display text-2xl font-bold text-[#151617] tabular-nums leading-tight">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 space-y-4 text-[15.5px] leading-[1.7] text-[#222427] max-w-2xl">
            {article.body.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {article.pullQuote && (
            <blockquote className="my-7 py-5 border-y border-[#dcdee0] max-w-2xl">
              <p className="text-xl sm:text-2xl font-display font-bold leading-snug text-[#151617]">
                {article.pullQuote}
              </p>
            </blockquote>
          )}

          {related.length > 0 && (
            <section className="mt-8 pt-6 border-t border-[#e9eaec]">
              <h2 className="text-base font-bold text-[#151617] font-body mb-3">
                More from The Sports Route
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {related.map((rel) => {
                  const relTeam = teams.find((t) => t.id === rel.teamId);
                  return (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectArticle(rel)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="rounded-md overflow-hidden">
                        <EditorialVisual
                          article={rel}
                          team={relTeam}
                          aspectClass="aspect-[16/10]"
                          compact
                        />
                      </div>
                      <div className="mt-2 text-[11px] font-semibold text-[#cc0000]">
                        {rel.league}
                      </div>
                      <h3 className="text-sm font-bold leading-snug text-[#151617] group-hover:text-[#cc0000] mt-0.5 line-clamp-2 font-body">
                        {rel.title}
                      </h3>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </article>
      </div>
    </div>
  );
}
