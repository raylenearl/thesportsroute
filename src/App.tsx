import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Instagram } from 'lucide-react';
import {
  DEFAULT_FOLLOWED_TEAM_IDS,
  SD_ARTICLES,
  SD_GAMES,
  SD_STANDINGS,
  SD_TEAMS,
  SD_VENUES,
} from './data/sdSportsData';
import {
  NATIONAL_ARTICLES,
  NATIONAL_GAMES,
  NATIONAL_STANDINGS,
} from './data/nationalSportsData';
import {
  auth,
  db,
  handleFirestoreError,
  isAuthorizedAdmin,
  OperationType,
} from './firebase';
import type {
  Article,
  Game,
  GameUpdateDoc,
  LeagueId,
  LiveScoresResponse,
  NavTab,
  SportCategory,
  TeamId,
} from './types';
import {
  applyLiveRecordsToTeams,
  mergeGamesWithLiveAndFirestore,
  resolveAppRoute,
} from './utils/liveSync';
import {
  filterArticles,
  filterGames,
  getRelatedArticles,
  safeReadStorage,
  safeWriteStorage,
  toggleIdInList,
} from './utils/sportsLogic';
import { AdminView } from './components/AdminView';
import { ArticleModal } from './components/ArticleModal';
import { GamecastModal } from './components/GamecastModal';
import { HomeFeed } from './components/HomeFeed';
import { LeftRail } from './components/LeftRail';
import { MyTeamsModal } from './components/MyTeamsModal';
import { RightRail } from './components/RightRail';
import { ScheduleView } from './components/ScheduleView';
import { ScoreboardStrip } from './components/ScoreboardStrip';
import { ScoresView } from './components/ScoresView';
import { SearchModal } from './components/SearchModal';
import { StandingsView } from './components/StandingsView';
import { TeamHubView } from './components/TeamHubView';
import { TeamsView } from './components/TeamsView';
import { TopNav } from './components/TopNav';

const FOLLOWED_STORAGE_KEY = 'espn-sd-followed-teams-v1';
const SAVED_STORAGE_KEY = 'espn-sd-saved-articles-v1';
const LIVE_POLL_INTERVAL_MS = 60_000;

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    const resolved = resolveAppRoute(window.location.pathname);
    if (resolved.redirectTo) {
      window.history.replaceState({}, '', resolved.redirectTo);
    }
    return resolved.view === 'admin';
  });

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedTeamId, setSelectedTeamId] = useState<TeamId | null>(null);
  const [homeCategory, setHomeCategory] = useState<SportCategory>('all');
  const [scoreboardLeague, setScoreboardLeague] = useState<string>('ALL');
  const [scoresScope, setScoresScope] = useState<'local' | 'national' | 'all'>('local');
  const [scheduleVenue, setScheduleVenue] = useState<string>('ALL');

  const [followedIds, setFollowedIds] = useState<TeamId[]>(() =>
    safeReadStorage<TeamId[]>(FOLLOWED_STORAGE_KEY, DEFAULT_FOLLOWED_TEAM_IDS)
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    safeReadStorage<string[]>(SAVED_STORAGE_KEY, [])
  );

  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [myTeamsOpen, setMyTeamsOpen] = useState(false);

  // Live 60-second server feed state
  const [liveFeedGames, setLiveFeedGames] = useState<Game[]>([]);
  const [liveTeamRecords, setLiveTeamRecords] = useState<Record<string, string>>({});

  // Firebase Auth & Firestore live updates state
  const [authReady, setAuthReady] = useState(false);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [adminAccessDenied, setAdminAccessDenied] = useState(false);
  const [firestoreUpdates, setFirestoreUpdates] = useState<GameUpdateDoc[]>([]);

  useEffect(() => {
    safeWriteStorage(FOLLOWED_STORAGE_KEY, followedIds);
  }, [followedIds]);

  useEffect(() => {
    safeWriteStorage(SAVED_STORAGE_KEY, savedIds);
  }, [savedIds]);

  // Keep browser history navigation (/admin and /manage -> /admin) synchronized
  useEffect(() => {
    const handlePopState = () => {
      const resolved = resolveAppRoute(window.location.pathname);
      if (resolved.redirectTo) {
        window.history.replaceState({}, '', resolved.redirectTo);
      }
      setIsAdminRoute(resolved.view === 'admin');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Auth listener: immediately sign out any Google account other than the authorized admin
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (nextUser && !isAuthorizedAdmin(nextUser)) {
        setAdminAccessDenied(true);
        setAdminUser(null);
        setAuthReady(true);
        void signOut(auth);
        return;
      }
      if (nextUser && isAuthorizedAdmin(nextUser)) {
        setAdminAccessDenied(false);
      }
      setAdminUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener for published admin overrides and custom games
  useEffect(() => {
    const updatesQuery = query(
      collection(db, 'gameUpdates'),
      where('isPublished', '==', true),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      updatesQuery,
      (snapshot) => {
        const docs: GameUpdateDoc[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as GameUpdateDoc;
          if (data && data.isPublished === true && typeof data.gameId === 'string') {
            docs.push(data);
          }
        });
        setFirestoreUpdates(docs);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'gameUpdates');
        } catch {
          // Keep public scoreboard usable with server feed & curated games if offline
        }
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-sync live scores from built-in server feed every 60 seconds
  useEffect(() => {
    let active = true;

    const syncLiveFeed = async () => {
      try {
        const res = await fetch('/api/live-scores', {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const contentType = res.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) return;
        const payload = (await res.json()) as LiveScoresResponse;
        if (!active) return;
        if (Array.isArray(payload.games)) {
          setLiveFeedGames(payload.games);
        }
        if (payload.teamRecords && typeof payload.teamRecords === 'object') {
          setLiveTeamRecords(payload.teamRecords);
        }
      } catch {
        // Silent fallback on static hosts or transient network issues
      }
    };

    void syncLiveFeed();
    const timer = window.setInterval(() => {
      void syncLiveFeed();
    }, LIVE_POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const syncedTeams = useMemo(
    () => applyLiveRecordsToTeams(SD_TEAMS, liveTeamRecords),
    [liveTeamRecords]
  );

  const { localGames, nationalGames, allGames } = useMemo(
    () =>
      mergeGamesWithLiveAndFirestore(
        SD_GAMES,
        NATIONAL_GAMES,
        liveFeedGames,
        firestoreUpdates
      ),
    [liveFeedGames, firestoreUpdates]
  );

  const allArticles = useMemo(() => [...SD_ARTICLES, ...NATIONAL_ARTICLES], []);
  const allStandings = useMemo(() => [...SD_STANDINGS, ...NATIONAL_STANDINGS], []);

  const activeGame = useMemo(
    () => (activeGameId ? allGames.find((g) => g.id === activeGameId) ?? null : null),
    [activeGameId, allGames]
  );

  const scoreboardGames = useMemo(() => {
    if (scoreboardLeague === 'NATIONAL') return nationalGames;
    if (scoreboardLeague === 'NAT_MLB') {
      return nationalGames.filter((g) => g.league === 'MLB');
    }
    if (['NFL', 'NBA', 'NHL', 'WNBA', 'CFP', 'EPL'].includes(scoreboardLeague)) {
      return nationalGames.filter((g) => g.league === scoreboardLeague);
    }
    return filterGames(localGames, { league: scoreboardLeague as LeagueId });
  }, [scoreboardLeague, localGames, nationalGames]);

  const homeArticles = useMemo(
    () => filterArticles(SD_ARTICLES, { category: homeCategory }),
    [homeCategory]
  );

  const liveGames = useMemo(
    () => localGames.filter((g) => g.status === 'live'),
    [localGames]
  );

  const upcomingGames = useMemo(
    () =>
      localGames
        .filter((g) => g.status === 'upcoming')
        .sort((a, b) => a.isoDate.localeCompare(b.isoDate)),
    [localGames]
  );

  const tonightGames = useMemo(
    () => upcomingGames.slice(0, 6),
    [upcomingGames]
  );

  const recentFinals = useMemo(
    () => localGames.filter((g) => g.status === 'final').slice(0, 8),
    [localGames]
  );

  const selectedTeam = selectedTeamId
    ? syncedTeams.find((t) => t.id === selectedTeamId) ?? null
    : null;

  const handleToggleFollow = (teamId: TeamId) => {
    setFollowedIds((prev) => toggleIdInList(prev, teamId) as TeamId[]);
  };

  const handleToggleSave = (articleId: string) => {
    setSavedIds((prev) => toggleIdInList(prev, articleId));
  };

  const navigateToSite = (tab: NavTab) => {
    if (isAdminRoute) {
      window.history.pushState({}, '', '/');
      setIsAdminRoute(false);
    }
    setSelectedTeamId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToAdmin = () => {
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    setSelectedTeamId(null);
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTeam = (teamId: TeamId) => {
    if (isAdminRoute) {
      window.history.pushState({}, '', '/');
      setIsAdminRoute(false);
    }
    setSelectedTeamId(teamId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectVenue = (venueName: string) => {
    if (isAdminRoute) {
      window.history.pushState({}, '', '/');
      setIsAdminRoute(false);
    }
    setSelectedTeamId(null);
    setScheduleVenue(venueName);
    setActiveTab('schedule');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGame = (game: Game) => {
    setActiveGameId(game.id);
  };

  const relatedArticles = useMemo(
    () => (activeArticle ? getRelatedArticles(allArticles, activeArticle, 3) : []),
    [activeArticle, allArticles]
  );

  const handleOpenScores = (scope: 'local' | 'national' | 'all' = 'local') => {
    setScoresScope(scope);
    navigateToSite('scores');
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#edeef0] text-[#151617]">
      {!isAdminRoute && (
        <ScoreboardStrip
          games={scoreboardGames}
          leagueFilter={scoreboardLeague}
          onLeagueFilterChange={setScoreboardLeague}
          onSelectGame={handleSelectGame}
          onOpenScores={handleOpenScores}
        />
      )}

      <TopNav
        activeTab={isAdminRoute ? null : selectedTeam ? 'teams' : activeTab}
        onSelectTab={navigateToSite}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-5 overflow-x-clip">
        {isAdminRoute ? (
          <AdminView
            authReady={authReady}
            user={adminUser}
            accessDenied={adminAccessDenied}
            onAccessDeniedChange={setAdminAccessDenied}
            allGames={allGames}
            firestoreUpdates={firestoreUpdates}
            onBackToSite={() => navigateToSite('home')}
          />
        ) : selectedTeam ? (
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            <div className="hidden lg:block">
              <LeftRail
                teams={syncedTeams}
                venues={SD_VENUES}
                followedIds={followedIds}
                savedCount={savedIds.length}
                selectedTeamId={selectedTeamId}
                onSelectTeam={handleSelectTeam}
                onToggleFollow={handleToggleFollow}
                onOpenMyTeams={() => setMyTeamsOpen(true)}
                onSelectVenue={handleSelectVenue}
              />
            </div>
            <div className="flex-1 min-w-0 w-full">
              <TeamHubView
                team={selectedTeam}
                allGames={localGames}
                allArticles={SD_ARTICLES}
                isFollowed={followedIds.includes(selectedTeam.id)}
                onToggleFollow={() => handleToggleFollow(selectedTeam.id)}
                onBack={() => setSelectedTeamId(null)}
                onSelectGame={handleSelectGame}
                onSelectArticle={setActiveArticle}
              />
            </div>
          </div>
        ) : activeTab === 'home' ? (
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            <div className="hidden lg:block">
              <LeftRail
                teams={syncedTeams}
                venues={SD_VENUES}
                followedIds={followedIds}
                savedCount={savedIds.length}
                selectedTeamId={selectedTeamId}
                onSelectTeam={handleSelectTeam}
                onToggleFollow={handleToggleFollow}
                onOpenMyTeams={() => setMyTeamsOpen(true)}
                onSelectVenue={handleSelectVenue}
              />
            </div>

            <HomeFeed
              articles={homeArticles}
              nationalArticles={NATIONAL_ARTICLES}
              teams={syncedTeams}
              liveGames={liveGames}
              tonightGames={tonightGames}
              recentFinals={recentFinals}
              category={homeCategory}
              savedIds={savedIds}
              onCategoryChange={setHomeCategory}
              onSelectArticle={setActiveArticle}
              onToggleSave={handleToggleSave}
              onSelectTeam={handleSelectTeam}
              onSelectGame={handleSelectGame}
              onOpenNationalScores={() => handleOpenScores('national')}
            />

            <RightRail
              articles={SD_ARTICLES}
              standings={SD_STANDINGS}
              upcomingGames={upcomingGames}
              nationalGames={nationalGames}
              onSelectArticle={setActiveArticle}
              onSelectGame={handleSelectGame}
              onSelectTeam={handleSelectTeam}
              onOpenStandings={() => navigateToSite('standings')}
              onOpenSchedule={() => navigateToSite('schedule')}
              onOpenNationalScores={() => handleOpenScores('national')}
            />
          </div>
        ) : activeTab === 'scores' ? (
          <ScoresView
            games={localGames}
            nationalGames={nationalGames}
            initialScope={scoresScope}
            onSelectGame={handleSelectGame}
            onSelectTeam={handleSelectTeam}
          />
        ) : activeTab === 'teams' ? (
          <TeamsView
            teams={syncedTeams}
            followedIds={followedIds}
            onSelectTeam={handleSelectTeam}
            onToggleFollow={handleToggleFollow}
          />
        ) : activeTab === 'standings' ? (
          <StandingsView
            standings={allStandings}
            onSelectTeam={handleSelectTeam}
          />
        ) : (
          <ScheduleView
            games={localGames}
            teams={syncedTeams}
            venues={SD_VENUES}
            initialVenueFilter={scheduleVenue}
            onSelectGame={handleSelectGame}
            onSelectTeam={handleSelectTeam}
          />
        )}
      </main>

      <footer className="bg-[#2b2c2d] text-[#c9cccf] border-t border-black/20 mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="espn-wordmark text-2xl leading-none text-white flex items-baseline gap-1.5">
              <span className="text-[#ff2d20]">THE SPORTS</span>
              <span className="text-white">ROUTE</span>
            </div>
            <p className="mt-2 text-xs text-[#a6abb1] max-w-md">
              Built for San Diego County first — covering all {syncedTeams.length} local pro and college teams alongside major NFL, MLB, NBA, WNBA, NHL, CFP, and Premier League scores and stories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium">
            <button
              type="button"
              onClick={() => navigateToSite('home')}
              className="hover:text-white cursor-pointer"
            >
              Front Page
            </button>
            <button
              type="button"
              onClick={() => navigateToSite('scores')}
              className="hover:text-white cursor-pointer"
            >
              Scores
            </button>
            <button
              type="button"
              onClick={() => navigateToSite('teams')}
              className="hover:text-white cursor-pointer"
            >
              Teams
            </button>
            <button
              type="button"
              onClick={() => navigateToSite('standings')}
              className="hover:text-white cursor-pointer"
            >
              Standings
            </button>
            <button
              type="button"
              onClick={() => navigateToSite('schedule')}
              className="hover:text-white cursor-pointer"
            >
              Schedule
            </button>
            <button
              type="button"
              onClick={() => setMyTeamsOpen(true)}
              className="hover:text-white cursor-pointer"
            >
              My SD Teams
            </button>
            <a
              href="https://www.instagram.com/thesportsroute/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-white/90 hover:text-white transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-[#ff2d20]" aria-hidden="true" />
              <span>@thesportsroute</span>
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigateToAdmin();
              }}
              className="text-[#8e939a] hover:text-white transition-colors"
            >
              Admin
            </a>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8e939a]">
            <span>© 2026 The Sports Route</span>
            <span>All {syncedTeams.length} San Diego Teams + Major Leagues</span>
          </div>
        </div>
      </footer>

      {activeGame && (
        <GamecastModal
          game={activeGame}
          onClose={() => setActiveGameId(null)}
          onSelectTeam={handleSelectTeam}
        />
      )}

      {activeArticle && (
        <ArticleModal
          article={activeArticle}
          team={
            activeArticle.teamId
              ? syncedTeams.find((t) => t.id === activeArticle.teamId)
              : undefined
          }
          related={relatedArticles}
          teams={syncedTeams}
          isSaved={savedIds.includes(activeArticle.id)}
          onToggleSave={handleToggleSave}
          onSelectArticle={setActiveArticle}
          onSelectTeam={handleSelectTeam}
          onClose={() => setActiveArticle(null)}
        />
      )}

      {searchOpen && (
        <SearchModal
          teams={syncedTeams}
          articles={allArticles}
          games={allGames}
          venues={SD_VENUES}
          onSelectTeam={handleSelectTeam}
          onSelectArticle={setActiveArticle}
          onSelectGame={handleSelectGame}
          onSelectVenue={handleSelectVenue}
          onClose={() => setSearchOpen(false)}
        />
      )}

      {myTeamsOpen && (
        <MyTeamsModal
          teams={syncedTeams}
          articles={allArticles}
          followedIds={followedIds}
          savedIds={savedIds}
          onToggleFollow={handleToggleFollow}
          onToggleSave={handleToggleSave}
          onSelectTeam={handleSelectTeam}
          onSelectArticle={setActiveArticle}
          onClose={() => setMyTeamsOpen(false)}
        />
      )}
    </div>
  );
}
