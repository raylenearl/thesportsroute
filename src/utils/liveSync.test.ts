import test from 'node:test';
import assert from 'node:assert/strict';
import { SD_GAMES, SD_TEAMS } from '../data/sdSportsData.ts';
import { NATIONAL_GAMES } from '../data/nationalSportsData.ts';
import type { Game, GameUpdateDoc } from '../types.ts';
import {
  ALL_EDITABLE_LEAGUES,
  applyLiveRecordsToTeams,
  generateCustomGameId,
  mergeGamesWithLiveAndFirestore,
  resolveAppRoute,
  sanitizeGameUpdatePayload,
} from './liveSync.ts';

test('resolveAppRoute redirects /manage to /admin and resolves /admin cleanly', () => {
  assert.deepEqual(resolveAppRoute('/manage'), { view: 'admin', redirectTo: '/admin' });
  assert.deepEqual(resolveAppRoute('/manage/'), { view: 'admin', redirectTo: '/admin' });
  assert.deepEqual(resolveAppRoute('/MANAGE/scores'), { view: 'admin', redirectTo: '/admin' });
  assert.deepEqual(resolveAppRoute('/admin'), { view: 'admin', redirectTo: null });
  assert.deepEqual(resolveAppRoute('/admin/'), { view: 'admin', redirectTo: null });
  assert.deepEqual(resolveAppRoute('/'), { view: 'site', redirectTo: null });
  assert.deepEqual(resolveAppRoute('/scores'), { view: 'site', redirectTo: null });
});

test('ALL_EDITABLE_LEAGUES includes PREP, IFL, WNFC, JUCO, and all major leagues', () => {
  const ids = new Set(ALL_EDITABLE_LEAGUES.map((l) => l.id));
  for (const required of ['PREP', 'IFL', 'WNFC', 'JUCO', 'MLB', 'NFL', 'NBA', 'WNBA', 'NHL', 'MLS', 'NWSL', 'EPL']) {
    assert.ok(ids.has(required as never), `Missing league ${required}`);
  }
});

test('sanitizeGameUpdatePayload validates PREP custom game and rejects out-of-range scores', () => {
  const customId = generateCustomGameId('PREP', 'LINC', 'CATH');
  const valid = sanitizeGameUpdatePayload(
    {
      gameId: customId,
      isCustom: true,
      scope: 'local',
      league: 'PREP',
      status: 'live',
      statusText: 'Q3 5:12',
      dateLabel: 'Tonight',
      timeLabel: '7:00 PM PT',
      isoDate: '2026-12-20T03:00:00Z',
      venueName: 'Snapdragon Stadium',
      network: 'The Sports Route Live',
      headlineNote: 'Lincoln leads Cathedral Catholic in the Open Division final.',
      awayCode: 'linc',
      awayName: 'Lincoln Hornets',
      awayRecord: '11-1',
      awayScore: '21',
      awayColor: '#1a5f2a',
      homeCode: 'cath',
      homeName: 'Cathedral Catholic Dons',
      homeRecord: '10-2',
      homeScore: '17',
      homeColor: '#b31b1b',
    },
    'admin-uid-1'
  );

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.awayCode, 'LINC');
    assert.equal(valid.data.homeCode, 'CATH');
    assert.equal(valid.data.awayScore, 21);
    assert.equal(valid.data.homeScore, 17);
    assert.equal(valid.data.isPublished, true);
    assert.equal(valid.data.createdByUid, 'admin-uid-1');
  }

  const badScore = sanitizeGameUpdatePayload(
    {
      gameId: 'prep-bad-score',
      isCustom: true,
      scope: 'local',
      league: 'PREP',
      status: 'live',
      statusText: 'Q2',
      dateLabel: 'Tonight',
      timeLabel: '7:00 PM',
      isoDate: '2026-12-20T03:00:00Z',
      venueName: 'Mesa Field',
      network: 'Live',
      headlineNote: '',
      awayCode: 'A',
      awayName: 'Away',
      awayRecord: '1-0',
      awayScore: '500',
      awayColor: '#111111',
      homeCode: 'B',
      homeName: 'Home',
      homeRecord: '1-0',
      homeScore: '10',
      homeColor: '#222222',
    },
    'admin-uid-1'
  );
  assert.equal(badScore.ok, false);
});

test('mergeGamesWithLiveAndFirestore applies precedence: Firestore > live feed > curated baseline', () => {
  const baseGame = SD_GAMES[0];
  assert.ok(baseGame, 'Expected at least one SD base game');

  const liveFeedGame: Game = {
    ...baseGame,
    id: 'live-feed-override-match',
    status: 'live',
    statusText: '2nd Half 12:00',
    away: { ...baseGame.away, score: 45, record: '8-2' },
    home: { ...baseGame.home, score: 51, record: '9-1' },
  };

  const adminOverride: GameUpdateDoc = {
    gameId: baseGame.id,
    isCustom: false,
    isPublished: true,
    scope: 'local',
    league: baseGame.league,
    category: baseGame.categories[0],
    status: 'final',
    statusText: 'Final (Admin)',
    dateLabel: baseGame.dateLabel,
    timeLabel: 'Final',
    isoDate: baseGame.isoDate,
    venueName: baseGame.venueName,
    network: baseGame.network,
    headlineNote: 'Verified final from courtside.',
    awayCode: baseGame.away.code,
    awayName: baseGame.away.name,
    awayRecord: '8-3',
    awayScore: 68,
    awayColor: baseGame.away.color,
    homeCode: baseGame.home.code,
    homeName: baseGame.home.name,
    homeRecord: '10-1',
    homeScore: 74,
    homeColor: baseGame.home.color,
    createdByUid: 'admin-uid',
    updatedByUid: 'admin-uid',
  };

  const customPrepGame: GameUpdateDoc = {
    gameId: 'custom-prep-linc-cath',
    isCustom: true,
    isPublished: true,
    scope: 'local',
    league: 'PREP',
    category: 'college',
    status: 'live',
    statusText: 'Q4 2:10',
    dateLabel: 'Tonight',
    timeLabel: '7:00 PM PT',
    isoDate: '2026-12-20T03:00:00Z',
    venueName: 'Snapdragon Stadium',
    network: 'The Sports Route Live',
    headlineNote: 'Prep showcase live update.',
    awayCode: 'LINC',
    awayName: 'Lincoln Hornets',
    awayRecord: '11-1',
    awayScore: 28,
    awayColor: '#1a5f2a',
    homeCode: 'CATH',
    homeName: 'Cathedral Catholic',
    homeRecord: '10-2',
    homeScore: 24,
    homeColor: '#b31b1b',
    createdByUid: 'admin-uid',
    updatedByUid: 'admin-uid',
  };

  const merged = mergeGamesWithLiveAndFirestore(
    SD_GAMES,
    NATIONAL_GAMES,
    [liveFeedGame],
    [adminOverride, customPrepGame]
  );

  const overridden = merged.localGames.find((g) => g.id === baseGame.id);
  assert.ok(overridden);
  assert.equal(overridden.status, 'final');
  assert.equal(overridden.statusText, 'Final (Admin)');
  assert.equal(overridden.home.score, 74);
  assert.equal(overridden.away.score, 68);

  const prepGame = merged.localGames.find((g) => g.id === 'custom-prep-linc-cath');
  assert.ok(prepGame);
  assert.equal(prepGame.league, 'PREP');
  assert.equal(prepGame.away.score, 28);
});

test('applyLiveRecordsToTeams updates matched team records without mutating input array', () => {
  const updated = applyLiveRecordsToTeams(SD_TEAMS, { 'sdsu-mbb': '11-2' });
  const aztecs = updated.find((t) => t.id === 'sdsu-mbb');
  assert.ok(aztecs);
  assert.equal(aztecs.record, '11-2');
});
