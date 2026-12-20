import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import type { Article, Game, LeagueId, SportCategory, Team, TeamId } from '../types';
import { EditorialVisual } from './EditorialVisual';

interface HomeFeedProps {
  articles: Article[];
  nationalArticles?: Article[];
  teams: Team[];
  liveGames: Game[];
  tonightGames: Game[];
  recentFinals: Game[];
  category: SportCategory;
  savedIds: string[];
  onCategoryChange: (category: SportCategory) => void;
  onSelectArticle: (article: Article) => void;
  onToggleSave: (articleId: string) => void;
  onSelectTeam: (teamId: TeamId) => void;
  onSelectGame: (game: Game) => void;
  onOpenNationalScores?: () => void;
}

const CATEGORY_TABS: { id: SportCategory; label: string }[] = [
  { id: 'all', label: 'All SD Sports' },
  { id: 'pro', label: 'Pro' },
  { id: 'college', label: 'College' },
  { id: 'soccer', label: 'Soccer' },
  { id: 'arena', label: 'Arena & Ice' },
];

const NATIONAL_LEAGUE_PILLS: { id: LeagueId; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'NFL', label: 'NFL' },
  { id: 'NBA', label: 'NBA' },
  { id: 'NHL', label: 'NHL' },
  { id: 'MLB', label: 'MLB' },
  { id: 'WNBA', label: 'WNBA' },
  { id: 'CFP', label: 'CFP' },
  { id: 'EPL', label: 'EPL' },
];

export function HomeFeed({
  articles,
  nationalArticles = [],
  teams,
  liveGames,
  tonightGames,
  recentFinals,
  category,
  savedIds,
  onCategoryChange,
  onSelectArticle,
  onToggleSave,
  onSelectTeam,
  onSelectGame,
  onOpenNationalScores,
}: HomeFeedProps) {
  const [natLeague, setNatLeague] = useState<LeagueId>('ALL');

  const leadArticle = articles[0];
  const secondaryArticles = articles.slice(1, 3);
  const feedArticles = articles.slice(3);

  const visibleNationalArticles = nationalArticles.filter(
    (a) => natLeague === 'ALL' || a.league === natLeague
  );

  const findTeam = (id?: TeamId) => (id ? teams.find((t) => t.id === id) : undefined);

  return (
    <div className="w-full flex-1 min-w-0 max-w-full space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#dcdee0] rounded-[10px] px-3 sm:px-4 py-2 overflow-hidden">
        <div
          className="flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Filter San Diego news feed"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(tab.id)}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#2b2c2d] text-white'
                    : 'text-[#595c60] hover:bg-[#f2f3f5] hover:text-[#151617]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-medium text-[#767a80] whitespace-nowrap">
          San Diego first · {articles.length} local stories
        </span>
      </div>

      {liveGames.length > 0 && category === 'all' ? (
        <div className="bg-white border border-[#dcdee0] rounded-[10px] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#cc0000] shrink-0">
            <span>LIVE IN SAN DIEGO</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {liveGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game)}
                className="inline-flex items-center gap-1.5 text-[#151617] hover:text-[#cc0000] transition-colors cursor-pointer font-medium tabular-nums"
              >
                <span className="font-bold">
                  {game.away.code} {game.away.score} – {game.home.code} {game.home.score}
                </span>
                <span className="text-[#595c60]">{game.statusText}</span>
              </button>
            ))}
          </div>
        </div>
      ) : tonightGames.length > 0 && category === 'all' ? (
        <div className="bg-white border border-[#dcdee0] rounded-[10px] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#cc0000] shrink-0">
            <span>TODAY IN SAN DIEGO</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {tonightGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game)}
                className="inline-flex items-center gap-1.5 text-[#151617] hover:text-[#cc0000] transition-colors cursor-pointer font-medium tabular-nums"
              >
                <span className="font-bold">
                  {game.away.code} vs. {game.home.code}
                </span>
                <span className="text-[#595c60]">{game.timeLabel}</span>
              </button>
            ))}
          </div>
        </div>
      ) : recentFinals.length > 0 && category === 'all' ? (
        <div className="bg-white border border-[#dcdee0] rounded-[10px] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#cc0000] shrink-0">
            <span>SAT, DEC 19 FINALS</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {recentFinals.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game)}
                className="inline-flex items-center gap-1.5 text-[#151617] hover:text-[#cc0000] transition-colors cursor-pointer font-medium tabular-nums"
              >
                <span className="font-bold">
                  {game.away.code} {game.away.score}, {game.home.code} {game.home.score}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {!leadArticle ? (
        <div className="espn-card p-10 text-center">
          <h2 className="text-xl font-bold text-[#151617]">No stories match this filter</h2>
          <p className="mt-1 text-sm text-[#595c60]">
            Switch back to All SD Sports to browse the full San Diego front page.
          </p>
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className="mt-4 px-4 py-2 bg-[#cc0000] text-white text-xs font-semibold rounded-md hover:bg-[#a60000] cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <>
          <article className="espn-card overflow-hidden group">
            <button
              type="button"
              onClick={() => onSelectArticle(leadArticle)}
              className="w-full text-left block cursor-pointer"
            >
              <EditorialVisual
                article={leadArticle}
                team={findTeam(leadArticle.teamId)}
                aspectClass="aspect-[16/9]"
                priority
              />
            </button>
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    leadArticle.teamId
                      ? onSelectTeam(leadArticle.teamId)
                      : onSelectArticle(leadArticle)
                  }
                  className="min-w-0 text-left truncate text-xs font-semibold text-[#cc0000] hover:underline cursor-pointer"
                >
                  {leadArticle.kicker}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(leadArticle.id)}
                  aria-label={savedIds.includes(leadArticle.id) ? 'Remove bookmark' : 'Save story'}
                  className={`shrink-0 p-1.5 rounded hover:bg-[#f2f3f5] transition-colors cursor-pointer ${
                    savedIds.includes(leadArticle.id) ? 'text-[#cc0000]' : 'text-[#595c60]'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${savedIds.includes(leadArticle.id) ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectArticle(leadArticle)}
                className="block text-left mt-2 cursor-pointer"
              >
                <h1 className="text-[28px] sm:text-[36px] font-bold leading-[1.08] tracking-tight text-[#151617] group-hover:text-[#cc0000] transition-colors text-balance">
                  {leadArticle.title}
                </h1>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#45484c] max-w-3xl">
                  {leadArticle.deck}
                </p>
              </button>

              <div className="mt-4 pt-3.5 border-t border-[#e9eaec] flex flex-wrap items-center gap-2 text-xs text-[#595c60]">
                <span>{leadArticle.publishedAgo}</span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.readTime}</span>
              </div>
            </div>
          </article>

          {secondaryArticles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {secondaryArticles.map((article) => {
                const isSaved = savedIds.includes(article.id);
                return (
                  <article
                    key={article.id}
                    className="espn-card overflow-hidden flex flex-col group"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectArticle(article)}
                      className="block w-full text-left cursor-pointer"
                    >
                      <EditorialVisual
                        article={article}
                        team={findTeam(article.teamId)}
                        aspectClass="aspect-[4/3]"
                      />
                    </button>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            article.teamId
                              ? onSelectTeam(article.teamId)
                              : onSelectArticle(article)
                          }
                          className="text-[11px] font-semibold text-[#cc0000] hover:underline cursor-pointer truncate"
                        >
                          {article.kicker}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSave(article.id)}
                          aria-label={isSaved ? 'Remove bookmark' : 'Save story'}
                          className={`p-1 rounded hover:bg-[#f2f3f5] cursor-pointer shrink-0 ${
                            isSaved ? 'text-[#cc0000]' : 'text-[#595c60]'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectArticle(article)}
                        className="mt-1.5 text-left cursor-pointer flex-1"
                      >
                        <h2 className="text-[21px] font-bold leading-[1.15] text-[#151617] group-hover:text-[#cc0000] transition-colors">
                          {article.title}
                        </h2>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#595c60]">
                          {article.deck}
                        </p>
                      </button>
                      <div className="mt-3 pt-2.5 border-t border-[#e9eaec] flex items-center gap-2 text-[11px] text-[#767a80]">
                        <span>{article.publishedAgo}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.readTime}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {feedArticles.length > 0 && (
            <section className="espn-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#e9eaec] flex items-center justify-between">
                <h2 className="text-[15px] font-bold tracking-tight text-[#151617] font-body">
                  More Around San Diego
                </h2>
                <span className="text-xs text-[#767a80]">Latest San Diego coverage</span>
              </div>

              <div className="divide-y divide-[#e9eaec]">
                {feedArticles.map((article) => {
                  const isSaved = savedIds.includes(article.id);
                  return (
                    <article
                      key={article.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 group hover:bg-[#fafafa] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArticle(article)}
                        className="w-full sm:w-[196px] shrink-0 rounded-md overflow-hidden cursor-pointer"
                      >
                        <EditorialVisual
                          article={article}
                          team={findTeam(article.teamId)}
                          aspectClass="aspect-[16/10]"
                          compact
                        />
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                article.teamId
                                  ? onSelectTeam(article.teamId)
                                  : onSelectArticle(article)
                              }
                              className="text-[11px] font-semibold text-[#cc0000] hover:underline cursor-pointer truncate"
                            >
                              {article.kicker}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleSave(article.id)}
                              aria-label={isSaved ? 'Remove bookmark' : 'Save story'}
                              className={`p-1 rounded hover:bg-[#eaecef] cursor-pointer shrink-0 ${
                                isSaved ? 'text-[#cc0000]' : 'text-[#595c60]'
                              }`}
                            >
                              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectArticle(article)}
                            className="mt-1 text-left block cursor-pointer"
                          >
                            <h3 className="text-[20px] font-bold leading-[1.15] text-[#151617] group-hover:text-[#cc0000] transition-colors">
                              {article.title}
                            </h3>
                            <p className="mt-1.5 text-[13px] leading-relaxed text-[#595c60]">
                              {article.deck}
                            </p>
                          </button>
                        </div>

                        <div className="mt-3 flex items-center gap-2 text-[11px] text-[#767a80]">
                          <span>{article.publishedAgo}</span>
                          <span aria-hidden="true">·</span>
                          <span>{article.readTime}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {nationalArticles.length > 0 && category === 'all' && (
            <section className="espn-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#e9eaec] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-bold tracking-tight text-[#151617] font-body">
                    Around the Leagues
                  </h2>
                  <p className="text-[11px] text-[#767a80]">
                    Major national stories · NFL, MLB, NBA, WNBA, NHL, CFP &amp; EPL
                  </p>
                </div>
                {onOpenNationalScores && (
                  <button
                    type="button"
                    onClick={onOpenNationalScores}
                    className="text-xs font-semibold text-[#cc0000] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    National Scores
                  </button>
                )}
              </div>

              <div className="px-4 sm:px-5 py-2.5 border-b border-[#e9eaec] bg-[#fafafa] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {NATIONAL_LEAGUE_PILLS.map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setNatLeague(pill.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      natLeague === pill.id
                        ? 'bg-[#2b2c2d] text-white'
                        : 'bg-white border border-[#dcdee0] text-[#45484c] hover:bg-[#f2f3f5]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-white">
                {visibleNationalArticles.map((article) => {
                  const isSaved = savedIds.includes(article.id);
                  return (
                    <article
                      key={article.id}
                      className="bg-white rounded-lg border border-[#e9eaec] p-3.5 flex flex-col justify-between group hover:border-[#cfd2d6] hover:bg-[#fafafa] transition-colors"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="w-full rounded-md overflow-hidden mb-3 block cursor-pointer"
                        >
                          <EditorialVisual
                            article={article}
                            aspectClass="aspect-[16/9]"
                          />
                        </button>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#595c60] truncate">
                            {article.kicker}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleSave(article.id)}
                            aria-label={isSaved ? 'Remove bookmark' : 'Save story'}
                            className={`p-1 rounded hover:bg-[#eaecef] cursor-pointer shrink-0 ${
                              isSaved ? 'text-[#cc0000]' : 'text-[#595c60]'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="mt-1 text-left block cursor-pointer"
                        >
                          <h3 className="text-[16px] font-bold leading-snug text-[#151617] group-hover:text-[#cc0000] transition-colors">
                            {article.title}
                          </h3>
                          <p className="mt-1 text-[12.5px] leading-relaxed text-[#595c60] line-clamp-2">
                            {article.deck}
                          </p>
                        </button>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] text-[#767a80]">
                        <span className="font-semibold text-[#151617]">{article.league}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.publishedAgo}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.readTime}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
