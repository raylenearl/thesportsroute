import { useMemo, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAuthorizedAdmin,
  OperationType,
} from '../firebase';
import type { Game, GameStatus, GameUpdateDoc } from '../types';
import {
  ALL_EDITABLE_LEAGUES,
  defaultCategoryForLeague,
  defaultScopeForLeague,
  generateCustomGameId,
  sanitizeGameUpdatePayload,
  type EditableLeague,
} from '../utils/liveSync';

interface AdminViewProps {
  authReady: boolean;
  user: User | null;
  accessDenied: boolean;
  onAccessDeniedChange: (denied: boolean) => void;
  allGames: Game[];
  firestoreUpdates: GameUpdateDoc[];
  onBackToSite: () => void;
}

interface EditDraft {
  status: GameStatus;
  statusText: string;
  dateLabel: string;
  timeLabel: string;
  venueName: string;
  network: string;
  headlineNote: string;
  awayScore: string;
  awayRecord: string;
  homeScore: string;
  homeRecord: string;
}

interface CreateDraft {
  league: EditableLeague;
  scope: 'local' | 'national';
  status: GameStatus;
  statusText: string;
  dateLabel: string;
  timeLabel: string;
  venueName: string;
  network: string;
  eventName: string;
  headlineNote: string;
  awayCode: string;
  awayName: string;
  awayRecord: string;
  awayScore: string;
  awayColor: string;
  homeCode: string;
  homeName: string;
  homeRecord: string;
  homeScore: string;
  homeColor: string;
}

const INITIAL_CREATE_DRAFT: CreateDraft = {
  league: 'PREP',
  scope: 'local',
  status: 'live',
  statusText: 'Q1 8:00',
  dateLabel: 'Tonight',
  timeLabel: '7:00 PM PT',
  venueName: 'San Diego, CA',
  network: 'The Sports Route Live',
  eventName: '',
  headlineNote: '',
  awayCode: '',
  awayName: '',
  awayRecord: '0-0',
  awayScore: '0',
  awayColor: '#2b2c2d',
  homeCode: '',
  homeName: '',
  homeRecord: '0-0',
  homeScore: '0',
  homeColor: '#cc0000',
};

export function AdminView({
  authReady,
  user,
  accessDenied,
  onAccessDeniedChange,
  allGames,
  firestoreUpdates,
  onBackToSite,
}: AdminViewProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [panelTab, setPanelTab] = useState<'edit' | 'add'>('edit');
  const [leagueFilter, setLeagueFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [createDraft, setCreateDraft] = useState<CreateDraft>(INITIAL_CREATE_DRAFT);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const authorized = authReady && isAuthorizedAdmin(user);

  const updatesById = useMemo(() => {
    const map = new Map<string, GameUpdateDoc>();
    for (const u of firestoreUpdates) {
      map.set(u.gameId, u);
    }
    return map;
  }, [firestoreUpdates]);

  const filteredGames = useMemo(() => {
    if (!authorized) return [];
    const q = searchQuery.trim().toLowerCase();
    return allGames.filter((g) => {
      if (leagueFilter !== 'ALL' && g.league !== leagueFilter) return false;
      if (!q) return true;
      return (
        g.away.name.toLowerCase().includes(q) ||
        g.home.name.toLowerCase().includes(q) ||
        g.away.code.toLowerCase().includes(q) ||
        g.home.code.toLowerCase().includes(q) ||
        g.venueName.toLowerCase().includes(q) ||
        g.league.toLowerCase().includes(q)
      );
    });
  }, [authorized, allGames, leagueFilter, searchQuery]);

  const selectedGame = useMemo(
    () => (selectedGameId ? allGames.find((g) => g.id === selectedGameId) ?? null : null),
    [allGames, selectedGameId]
  );

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    onAccessDeniedChange(false);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdmin(result.user)) {
        await signOut(auth);
        onAccessDeniedChange(true);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError('Sign-in did not complete. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setFeedback(null);
    setSelectedGameId(null);
    setEditDraft(null);
    await signOut(auth);
  };

  const handleSelectGameToEdit = (game: Game) => {
    setSelectedGameId(game.id);
    setFeedback(null);
    setEditDraft({
      status: game.status,
      statusText: game.statusText,
      dateLabel: game.dateLabel,
      timeLabel: game.timeLabel,
      venueName: game.venueName,
      network: game.network,
      headlineNote: game.headlineNote,
      awayScore: game.away.score !== null ? String(game.away.score) : '',
      awayRecord: game.away.record,
      homeScore: game.home.score !== null ? String(game.home.score) : '',
      homeRecord: game.home.record,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorized || !user || !selectedGame || !editDraft) return;

    const existingUpdate = updatesById.get(selectedGame.id);
    const sanitized = sanitizeGameUpdatePayload(
      {
        gameId: selectedGame.id,
        isCustom: existingUpdate ? existingUpdate.isCustom : false,
        scope: selectedGame.scope ?? defaultScopeForLeague(selectedGame.league),
        league: selectedGame.league,
        category: selectedGame.categories[0] ?? defaultCategoryForLeague(selectedGame.league),
        sanDiegoTeamId: selectedGame.sanDiegoTeamId,
        eventName: selectedGame.eventName,
        status: editDraft.status,
        statusText: editDraft.statusText,
        dateLabel: editDraft.dateLabel,
        timeLabel: editDraft.timeLabel,
        isoDate: selectedGame.isoDate,
        venueName: editDraft.venueName,
        network: editDraft.network,
        headlineNote: editDraft.headlineNote,
        awayCode: selectedGame.away.code,
        awayName: selectedGame.away.name,
        awayRecord: editDraft.awayRecord,
        awayScore: editDraft.awayScore,
        awayColor: selectedGame.away.color,
        homeCode: selectedGame.home.code,
        homeName: selectedGame.home.name,
        homeRecord: editDraft.homeRecord,
        homeScore: editDraft.homeScore,
        homeColor: selectedGame.home.color,
      },
      user.uid,
      existingUpdate?.createdByUid
    );

    if (!sanitized.ok) {
      setFeedback({ type: 'error', message: sanitized.error });
      return;
    }

    setSaving(true);
    setFeedback(null);
    const path = `gameUpdates/${sanitized.data.gameId}`;
    try {
      const ref = doc(db, 'gameUpdates', sanitized.data.gameId);
      const writePayload = existingUpdate?.createdAt
        ? {
            ...sanitized.data,
            createdAt: existingUpdate.createdAt,
            updatedAt: serverTimestamp(),
          }
        : {
            ...sanitized.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

      await setDoc(ref, writePayload);
      setFeedback({
        type: 'success',
        message: 'Score update published live for all visitors.',
      });
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          existingUpdate ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      } catch {
        setFeedback({
          type: 'error',
          message: 'Unable to save this update. Please check your connection and try again.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRevertOrDelete = async (gameId: string, isCustom: boolean) => {
    if (!authorized) return;
    setSaving(true);
    setFeedback(null);
    const path = `gameUpdates/${gameId}`;
    try {
      await deleteDoc(doc(db, 'gameUpdates', gameId));
      if (isCustom && selectedGameId === gameId) {
        setSelectedGameId(null);
        setEditDraft(null);
      }
      setFeedback({
        type: 'success',
        message: isCustom
          ? 'Custom game removed from live scoreboard.'
          : 'Game reverted to automatic feed / baseline data.',
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        setFeedback({
          type: 'error',
          message: 'Unable to remove this entry right now.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorized || !user) return;

    const newId = generateCustomGameId(
      createDraft.league,
      createDraft.awayCode,
      createDraft.homeCode
    );

    const sanitized = sanitizeGameUpdatePayload(
      {
        gameId: newId,
        isCustom: true,
        scope: createDraft.scope,
        league: createDraft.league,
        category: defaultCategoryForLeague(createDraft.league),
        eventName: createDraft.eventName,
        status: createDraft.status,
        statusText: createDraft.statusText,
        dateLabel: createDraft.dateLabel,
        timeLabel: createDraft.timeLabel,
        isoDate: new Date().toISOString(),
        venueName: createDraft.venueName,
        network: createDraft.network,
        headlineNote: createDraft.headlineNote,
        awayCode: createDraft.awayCode,
        awayName: createDraft.awayName,
        awayRecord: createDraft.awayRecord,
        awayScore: createDraft.awayScore,
        awayColor: createDraft.awayColor,
        homeCode: createDraft.homeCode,
        homeName: createDraft.homeName,
        homeRecord: createDraft.homeRecord,
        homeScore: createDraft.homeScore,
        homeColor: createDraft.homeColor,
      },
      user.uid
    );

    if (!sanitized.ok) {
      setFeedback({ type: 'error', message: sanitized.error });
      return;
    }

    setSaving(true);
    setFeedback(null);
    const path = `gameUpdates/${sanitized.data.gameId}`;
    try {
      await setDoc(doc(db, 'gameUpdates', sanitized.data.gameId), {
        ...sanitized.data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCreateDraft({
        ...INITIAL_CREATE_DRAFT,
        league: createDraft.league,
        scope: createDraft.scope,
      });
      setFeedback({
        type: 'success',
        message: 'New game added and published live to the scoreboard.',
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setFeedback({
          type: 'error',
          message: 'Unable to publish the new game. Please try again.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  // Locked sign-in screen for signed-out or unauthorized visitors (zero editor controls or admin email exposed)
  if (!authorized) {
    return (
      <div className="max-w-md mx-auto py-12 px-2">
        <div className="espn-card p-6 sm:p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#2b2c2d] text-white flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#151617]">
              Admin Access
            </h1>
            <p className="text-sm text-[#595c60]">
              Sign in with an authorized Google account to manage live scores and custom matchups.
            </p>
          </div>

          {accessDenied && (
            <div
              role="alert"
              className="rounded-md border border-[#cc0000]/30 bg-[#cc0000]/5 px-4 py-3 text-xs font-medium text-[#a30000] text-left"
            >
              Access denied. That Google account is not authorized for Admin access and has been signed out.
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-md border border-[#dcdee0] bg-[#f7f8f9] px-4 py-3 text-xs text-[#45484c] text-left"
            >
              {authError}
            </div>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="button"
              disabled={!authReady || signingIn}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-md bg-[#cc0000] hover:bg-[#b00000] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {!authReady
                ? 'Checking access...'
                : signingIn
                  ? 'Signing in...'
                  : 'Sign in with Google'}
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#595c60] hover:text-[#151617] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to The Sports Route</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="espn-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#cc0000]">
            The Sports Route · Scoreboard Control
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#151617] mt-0.5">
            Admin Score Editor
          </h1>
          <p className="text-xs sm:text-sm text-[#595c60] mt-1">
            Edit live scores, add Prep, IFL, WNFC, JuCo, or national games, or revert overrides. Changes publish live immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#dcdee0] bg-white hover:bg-[#f4f5f6] text-xs font-semibold text-[#151617] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Site</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#2b2c2d] hover:bg-[#151617] text-white text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-lg border border-[#dcdee0] bg-white p-1"
          role="tablist"
          aria-label="Admin sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'edit'}
            onClick={() => {
              setPanelTab('edit');
              setFeedback(null);
            }}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              panelTab === 'edit'
                ? 'bg-[#2b2c2d] text-white'
                : 'text-[#595c60] hover:text-[#151617]'
            }`}
          >
            Edit Scores ({allGames.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'add'}
            onClick={() => {
              setPanelTab('add');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              panelTab === 'add'
                ? 'bg-[#cc0000] text-white'
                : 'text-[#595c60] hover:text-[#151617]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add New Game</span>
          </button>
        </div>

        {firestoreUpdates.length > 0 && (
          <div className="text-xs font-medium text-[#595c60]">
            {firestoreUpdates.length} active live{' '}
            {firestoreUpdates.length === 1 ? 'override' : 'overrides & custom games'}
          </div>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-md border px-4 py-3 text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-[#cc0000]/30 bg-[#cc0000]/5 text-[#a30000]'
          }`}
        >
          {feedback.type === 'success' && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {panelTab === 'edit' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 espn-card p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#767a80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search team, code, league, or venue..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-[#dcdee0] bg-white focus:outline-none focus:ring-2 focus:ring-[#cc0000]/30"
                />
              </div>
              <select
                value={leagueFilter}
                onChange={(e) => setLeagueFilter(e.target.value)}
                aria-label="Filter games by league"
                className="px-3 py-2 text-xs font-semibold rounded-md border border-[#dcdee0] bg-white focus:outline-none focus:ring-2 focus:ring-[#cc0000]/30 cursor-pointer"
              >
                <option value="ALL">All Leagues</option>
                {ALL_EDITABLE_LEAGUES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-[#e9eaec] max-h-[600px] overflow-y-auto">
              {filteredGames.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#595c60]">
                  No matchups match that filter.
                </div>
              ) : (
                filteredGames.map((game) => {
                  const override = updatesById.get(game.id);
                  const isSelected = selectedGameId === game.id;
                  return (
                    <div
                      key={game.id}
                      className={`py-3 px-2.5 flex items-center justify-between gap-3 transition-colors rounded ${
                        isSelected ? 'bg-[#f4f5f6]' : 'hover:bg-[#fafafa]'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                          <span className="text-[#595c60]">{game.league}</span>
                          <span
                            className={
                              game.status === 'live' ? 'text-[#cc0000]' : 'text-[#595c60]'
                            }
                          >
                            {game.status.toUpperCase()} · {game.statusText}
                          </span>
                          {override && (
                            <span className="px-1.5 py-0.5 rounded bg-[#2b2c2d] text-white text-[10px]">
                              {override.isCustom ? 'Custom' : 'Live Override'}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-bold text-[#151617] truncate">
                          {game.away.name}{' '}
                          <span className="font-mono-num">
                            {game.away.score !== null ? game.away.score : '—'}
                          </span>{' '}
                          @ {game.home.name}{' '}
                          <span className="font-mono-num">
                            {game.home.score !== null ? game.home.score : '—'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#767a80] truncate">
                          {game.dateLabel} · {game.venueName}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSelectGameToEdit(game)}
                          className="px-3 py-1.5 rounded-md bg-[#f2f3f5] hover:bg-[#2b2c2d] hover:text-white text-xs font-semibold text-[#151617] transition-colors cursor-pointer"
                        >
                          Edit
                        </button>
                        {override && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleRevertOrDelete(game.id, override.isCustom)}
                            title={override.isCustom ? 'Delete custom game' : 'Revert override'}
                            className="p-1.5 rounded-md border border-[#dcdee0] hover:border-[#cc0000] hover:text-[#cc0000] text-[#595c60] transition-colors cursor-pointer"
                          >
                            {override.isCustom ? (
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-5 espn-card p-5">
            {!selectedGame || !editDraft ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#151617]">Select a game to edit</p>
                <p className="text-xs text-[#595c60]">
                  Choose any matchup from the list to update live scores, clock, status, records, or summary note.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="border-b border-[#e9eaec] pb-3">
                  <div className="text-[11px] font-bold uppercase text-[#cc0000]">
                    {selectedGame.league}
                  </div>
                  <h2 className="text-lg font-bold text-[#151617]">
                    {selectedGame.away.name} at {selectedGame.home.name}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs font-semibold text-[#45484c]">
                    <span>Status</span>
                    <select
                      value={editDraft.status}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, status: e.target.value as GameStatus })
                      }
                      className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white font-medium text-[#151617]"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="live">Live</option>
                      <option value="final">Final</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#45484c]">
                    <span>Clock / Status Label</span>
                    <input
                      type="text"
                      maxLength={60}
                      value={editDraft.statusText}
                      onChange={(e) => setEditDraft({ ...editDraft, statusText: e.target.value })}
                      placeholder="Q3 4:12 or Final"
                      className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white font-medium text-[#151617]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#e9eaec]">
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#151617] truncate">
                      Away · {selectedGame.away.code}
                    </div>
                    <label className="block space-y-1 text-[11px] font-medium text-[#595c60]">
                      <span>Score</span>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={editDraft.awayScore}
                        onChange={(e) => setEditDraft({ ...editDraft, awayScore: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white text-sm font-bold text-[#151617]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#595c60]">
                      <span>Record</span>
                      <input
                        type="text"
                        maxLength={32}
                        value={editDraft.awayRecord}
                        onChange={(e) => setEditDraft({ ...editDraft, awayRecord: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-md border border-[#dcdee0] bg-white text-xs text-[#151617]"
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#151617] truncate">
                      Home · {selectedGame.home.code}
                    </div>
                    <label className="block space-y-1 text-[11px] font-medium text-[#595c60]">
                      <span>Score</span>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={editDraft.homeScore}
                        onChange={(e) => setEditDraft({ ...editDraft, homeScore: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white text-sm font-bold text-[#151617]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#595c60]">
                      <span>Record</span>
                      <input
                        type="text"
                        maxLength={32}
                        value={editDraft.homeRecord}
                        onChange={(e) => setEditDraft({ ...editDraft, homeRecord: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-md border border-[#dcdee0] bg-white text-xs text-[#151617]"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs font-semibold text-[#45484c]">
                    <span>Date Label</span>
                    <input
                      type="text"
                      maxLength={40}
                      value={editDraft.dateLabel}
                      onChange={(e) => setEditDraft({ ...editDraft, dateLabel: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#dcdee0] bg-white text-xs text-[#151617]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#45484c]">
                    <span>Time Label</span>
                    <input
                      type="text"
                      maxLength={40}
                      value={editDraft.timeLabel}
                      onChange={(e) => setEditDraft({ ...editDraft, timeLabel: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#dcdee0] bg-white text-xs text-[#151617]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs font-semibold text-[#45484c]">
                    <span>Venue</span>
                    <input
                      type="text"
                      maxLength={120}
                      value={editDraft.venueName}
                      onChange={(e) => setEditDraft({ ...editDraft, venueName: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#dcdee0] bg-white text-xs text-[#151617]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#45484c]">
                    <span>Broadcast / Network</span>
                    <input
                      type="text"
                      maxLength={60}
                      value={editDraft.network}
                      onChange={(e) => setEditDraft({ ...editDraft, network: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#dcdee0] bg-white text-xs text-[#151617]"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-semibold text-[#45484c]">
                  <span>Game Note</span>
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={editDraft.headlineNote}
                    onChange={(e) => setEditDraft({ ...editDraft, headlineNote: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white text-xs text-[#151617]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-md bg-[#cc0000] hover:bg-[#b00000] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Live'}
                  </button>

                  {updatesById.has(selectedGame.id) && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleRevertOrDelete(
                          selectedGame.id,
                          Boolean(updatesById.get(selectedGame.id)?.isCustom)
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#dcdee0] hover:border-[#cc0000] hover:text-[#cc0000] text-xs font-semibold text-[#45484c] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {updatesById.get(selectedGame.id)?.isCustom
                          ? 'Delete Custom Game'
                          : 'Revert Override'}
                      </span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreateGame} className="espn-card p-5 sm:p-6 space-y-5 max-w-3xl">
          <div>
            <h2 className="text-lg font-bold text-[#151617]">Add Custom Matchup</h2>
            <p className="text-xs text-[#595c60] mt-0.5">
              Publish a new game for San Diego Prep (CIF-SDS), JuCo, IFL, WNFC, local college, or any major national league.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>League</span>
              <select
                value={createDraft.league}
                onChange={(e) => {
                  const nextLeague = e.target.value as EditableLeague;
                  setCreateDraft({
                    ...createDraft,
                    league: nextLeague,
                    scope: defaultScopeForLeague(nextLeague),
                  });
                }}
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white text-xs font-medium text-[#151617]"
              >
                {ALL_EDITABLE_LEAGUES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Scoreboard Section</span>
              <select
                value={createDraft.scope}
                onChange={(e) =>
                  setCreateDraft({
                    ...createDraft,
                    scope: e.target.value as 'local' | 'national',
                  })
                }
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white text-xs font-medium text-[#151617]"
              >
                <option value="local">San Diego Local</option>
                <option value="national">National Major Sports</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Status</span>
              <select
                value={createDraft.status}
                onChange={(e) =>
                  setCreateDraft({ ...createDraft, status: e.target.value as GameStatus })
                }
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] bg-white text-xs font-medium text-[#151617]"
              >
                <option value="live">Live</option>
                <option value="final">Final</option>
                <option value="upcoming">Upcoming</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#e9eaec]">
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wide text-[#595c60]">
                Away Team
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  maxLength={8}
                  placeholder="Code (e.g. LINC)"
                  value={createDraft.awayCode}
                  onChange={(e) =>
                    setCreateDraft({ ...createDraft, awayCode: e.target.value.toUpperCase() })
                  }
                  className="px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs font-semibold uppercase"
                />
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Team Name (e.g. Lincoln Hornets)"
                  value={createDraft.awayName}
                  onChange={(e) => setCreateDraft({ ...createDraft, awayName: e.target.value })}
                  className="col-span-2 px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  max={300}
                  placeholder="Score"
                  value={createDraft.awayScore}
                  onChange={(e) => setCreateDraft({ ...createDraft, awayScore: e.target.value })}
                  className="px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs font-bold"
                />
                <input
                  type="text"
                  maxLength={32}
                  placeholder="Record (e.g. 9-2)"
                  value={createDraft.awayRecord}
                  onChange={(e) => setCreateDraft({ ...createDraft, awayRecord: e.target.value })}
                  className="px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
                />
                <input
                  type="color"
                  aria-label="Away team color"
                  value={createDraft.awayColor}
                  onChange={(e) => setCreateDraft({ ...createDraft, awayColor: e.target.value })}
                  className="h-9 w-full rounded-md border border-[#dcdee0] p-1 cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wide text-[#595c60]">
                Home Team
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  maxLength={8}
                  placeholder="Code (e.g. CATH)"
                  value={createDraft.homeCode}
                  onChange={(e) =>
                    setCreateDraft({ ...createDraft, homeCode: e.target.value.toUpperCase() })
                  }
                  className="px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs font-semibold uppercase"
                />
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Team Name (e.g. Cathedral Catholic)"
                  value={createDraft.homeName}
                  onChange={(e) => setCreateDraft({ ...createDraft, homeName: e.target.value })}
                  className="col-span-2 px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  max={300}
                  placeholder="Score"
                  value={createDraft.homeScore}
                  onChange={(e) => setCreateDraft({ ...createDraft, homeScore: e.target.value })}
                  className="px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs font-bold"
                />
                <input
                  type="text"
                  maxLength={32}
                  placeholder="Record (e.g. 10-1)"
                  value={createDraft.homeRecord}
                  onChange={(e) => setCreateDraft({ ...createDraft, homeRecord: e.target.value })}
                  className="px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
                />
                <input
                  type="color"
                  aria-label="Home team color"
                  value={createDraft.homeColor}
                  onChange={(e) => setCreateDraft({ ...createDraft, homeColor: e.target.value })}
                  className="h-9 w-full rounded-md border border-[#dcdee0] p-1 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#e9eaec]">
            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Clock / Status Text</span>
              <input
                type="text"
                maxLength={60}
                value={createDraft.statusText}
                onChange={(e) => setCreateDraft({ ...createDraft, statusText: e.target.value })}
                placeholder="Q3 5:40 or Final"
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Date Label</span>
              <input
                type="text"
                maxLength={40}
                value={createDraft.dateLabel}
                onChange={(e) => setCreateDraft({ ...createDraft, dateLabel: e.target.value })}
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Start Time</span>
              <input
                type="text"
                maxLength={40}
                value={createDraft.timeLabel}
                onChange={(e) => setCreateDraft({ ...createDraft, timeLabel: e.target.value })}
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Venue</span>
              <input
                type="text"
                maxLength={120}
                value={createDraft.venueName}
                onChange={(e) => setCreateDraft({ ...createDraft, venueName: e.target.value })}
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Broadcast / Coverage</span>
              <input
                type="text"
                maxLength={60}
                value={createDraft.network}
                onChange={(e) => setCreateDraft({ ...createDraft, network: e.target.value })}
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-[#45484c]">
              <span>Event Name (Optional)</span>
              <input
                type="text"
                maxLength={100}
                value={createDraft.eventName}
                onChange={(e) => setCreateDraft({ ...createDraft, eventName: e.target.value })}
                placeholder="CIF-SDS Open Division Final"
                className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-semibold text-[#45484c]">
            <span>Headline Note</span>
            <textarea
              rows={2}
              maxLength={240}
              value={createDraft.headlineNote}
              onChange={(e) => setCreateDraft({ ...createDraft, headlineNote: e.target.value })}
              placeholder="Short matchup summary or live scoring update..."
              className="w-full px-2.5 py-2 rounded-md border border-[#dcdee0] text-xs"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-md bg-[#cc0000] hover:bg-[#b00000] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {saving ? 'Publishing...' : 'Publish Game Live'}
          </button>
        </form>
      )}
    </div>
  );
}
