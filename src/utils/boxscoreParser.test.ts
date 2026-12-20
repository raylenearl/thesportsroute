import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAwayShare,
  defaultPeriodHeadersForLeague,
  extractScoreboardTopPerformer,
  parseEspnSummaryToBoxscore,
} from './boxscoreParser.ts';
import { mergeGamesWithLiveAndFirestore } from './liveSync.ts';
import { SD_GAMES } from '../data/sdSportsData.ts';
import { NATIONAL_GAMES } from '../data/nationalSportsData.ts';
import type { Game } from '../types.ts';

test('computeAwayShare parses ratios, times, percentages, and raw numbers accurately', () => {
  assert.equal(computeAwayShare('300', '300'), 50);
  assert.equal(computeAwayShare('36:00', '24:00'), 60);
  assert.equal(computeAwayShare('50%', '50%'), 50);
  assert.equal(computeAwayShare('5-10', '1-10') > 70, true);
  assert.equal(computeAwayShare('—', '10'), 50);
});

test('defaultPeriodHeadersForLeague handles basketball quarters, halves, overtime, hockey, and baseball', () => {
  assert.deepEqual(defaultPeriodHeadersForLeague('NFL', 5), ['Q1', 'Q2', 'Q3', 'Q4', 'OT']);
  assert.deepEqual(defaultPeriodHeadersForLeague('NCAAW', 4), ['Q1', 'Q2', 'Q3', 'Q4']);
  assert.deepEqual(defaultPeriodHeadersForLeague('NCAAM', 2), ['1H', '2H']);
  assert.deepEqual(defaultPeriodHeadersForLeague('NHL', 4), ['P1', 'P2', 'P3', 'OT']);
  assert.equal(defaultPeriodHeadersForLeague('MLB', 9).length, 9);
});

test('extractScoreboardTopPerformer extracts real player leader from ESPN competitor leaders', () => {
  const leader = extractScoreboardTopPerformer(
    {
      competitors: [
        {
          homeAway: 'away',
          team: { abbreviation: 'SDSU' },
          leaders: [
            {
              shortDisplayName: 'PTS',
              leaders: [{ displayValue: '22', athlete: { displayName: 'Natalia Martinez' } }],
            },
          ],
        },
      ],
    },
    'SDSU',
    'IUIN',
    'away'
  );
  assert.deepEqual(leader, {
    name: 'Natalia Martinez',
    teamCode: 'SDSU',
    line: '22 PTS',
  });
});

test('parseEspnSummaryToBoxscore parses NFL live team stats, players, scoring plays, and line scores', () => {
  const detail = parseEspnSummaryToBoxscore('NFL', '401873128', {
    header: {
      competitions: [
        {
          status: { type: { state: 'in', shortDetail: '4:59 - OT' } },
          competitors: [
            {
              homeAway: 'away',
              score: '13',
              team: { abbreviation: 'BAL', displayName: 'Baltimore Ravens' },
              record: [{ type: 'total', summary: '8-5' }],
              linescores: [
                { displayValue: '0' },
                { displayValue: '7' },
                { displayValue: '0' },
                { displayValue: '6' },
                { displayValue: '0' },
              ],
            },
            {
              homeAway: 'home',
              score: '13',
              team: { abbreviation: 'PIT', displayName: 'Pittsburgh Steelers' },
              record: [{ type: 'total', summary: '9-4' }],
              linescores: [
                { displayValue: '0' },
                { displayValue: '10' },
                { displayValue: '0' },
                { displayValue: '3' },
                { displayValue: '0' },
              ],
            },
          ],
        },
      ],
    },
    boxscore: {
      teams: [
        {
          homeAway: 'away',
          team: { abbreviation: 'BAL' },
          statistics: [
            { name: 'totalYards', label: 'Total Yards', displayValue: '235' },
            { name: 'netPassingYards', label: 'Passing Yards', displayValue: '163' },
            { name: 'rushingYards', label: 'Rushing Yards', displayValue: '72' },
          ],
        },
        {
          homeAway: 'home',
          team: { abbreviation: 'PIT' },
          statistics: [
            { name: 'totalYards', label: 'Total Yards', displayValue: '248' },
            { name: 'netPassingYards', label: 'Passing Yards', displayValue: '180' },
            { name: 'rushingYards', label: 'Rushing Yards', displayValue: '68' },
          ],
        },
      ],
      players: [
        {
          team: { abbreviation: 'BAL', displayName: 'Baltimore Ravens' },
          statistics: [
            {
              name: 'passing',
              labels: ['C/ATT', 'YDS', 'AVG', 'TD', 'INT', 'SACKS', 'RTG'],
              athletes: [
                {
                  athlete: { shortName: 'J. Brissett', position: { abbreviation: 'QB' } },
                  stats: ['23/37', '181', '4.9', '0', '1', '3-18', '63.0'],
                },
              ],
            },
          ],
        },
        {
          team: { abbreviation: 'PIT', displayName: 'Pittsburgh Steelers' },
          statistics: [
            {
              name: 'passing',
              labels: ['C/ATT', 'YDS', 'AVG', 'TD', 'INT', 'SACKS', 'RTG'],
              athletes: [
                {
                  athlete: { shortName: 'M. Rudolph', position: { abbreviation: 'QB' } },
                  stats: ['23/34', '180', '5.3', '1', '0', '2-10', '90.2'],
                },
              ],
            },
          ],
        },
      ],
    },
    scoringPlays: [
      {
        period: { number: 2 },
        clock: { displayValue: '3:34' },
        team: { abbreviation: 'BAL' },
        text: 'Derrick Henry 12 Yd Rush',
        awayScore: 7,
        homeScore: 3,
      },
    ],
    leaders: [
      {
        team: { abbreviation: 'PIT' },
        leaders: [
          {
            displayName: 'Passing Yards',
            leaders: [
              { displayValue: '23/34, 180 YDS', athlete: { displayName: 'Mason Rudolph' } },
            ],
          },
        ],
      },
    ],
    gameInfo: { attendance: 66412 },
  });

  assert.equal(detail.status, 'live');
  assert.equal(detail.awayScore, 13);
  assert.equal(detail.homeScore, 13);
  assert.deepEqual(detail.periodHeaders, ['Q1', 'Q2', 'Q3', 'Q4', 'OT']);
  assert.equal(detail.statComparison.length, 3);
  assert.equal(detail.statComparison[0].label, 'Total Yards');
  assert.equal(detail.scoringPlays.length, 1);
  assert.equal(detail.leaders[0].playerName, 'Mason Rudolph');
  assert.equal(detail.attendance, '66,412');
  assert.ok(detail.playerBoxscores);
  assert.equal(detail.playerBoxscores?.away.groups[0].title, 'Passing');
  assert.equal(detail.playerBoxscores?.away.groups[0].players[0].name, 'J. Brissett');
});

test('mergeGamesWithLiveAndFirestore merges SDSU vs IUI with ESPN SDSU @ IUIN without duplicates and keeps externalEventId', () => {
  const liveSdsuWbb: Game = {
    id: 'live-ncaaw-401915897',
    externalEventId: '401915897',
    sanDiegoTeamId: 'sdsu-wbb',
    league: 'NCAAW',
    categories: ['college'],
    scope: 'local',
    status: 'live',
    statusText: '4:12 - 1st',
    dateLabel: 'Dec 20',
    timeLabel: '4:12 - 1st',
    isoDate: '2026-12-20T21:10:00.000Z',
    venueName: 'West Palm Beach',
    isHome: false,
    network: 'ESPN+',
    headlineNote: 'SDSU leads IU Indy early in West Palm Beach.',
    away: {
      code: 'SDSU',
      name: 'San Diego State Aztecs',
      record: '6-6',
      score: 12,
      color: '#A6192E',
      isSanDiego: true,
      teamId: 'sdsu-wbb',
      lineScores: [12],
    },
    home: {
      code: 'IUIN',
      name: 'IU Indy Jaguars',
      record: '5-6',
      score: 4,
      color: '#990000',
      logoUrl: 'https://a.espncdn.com/i/teamlogos/ncaa/500/85.png',
      lineScores: [4],
    },
    periodHeaders: ['Q1', 'Q2', 'Q3', 'Q4'],
    scoringPlays: [],
    statComparison: [],
    topPerformer: { name: 'Natalia Martinez', teamCode: 'SDSU', line: '8 PTS' },
  };

  const merged = mergeGamesWithLiveAndFirestore(SD_GAMES, NATIONAL_GAMES, [liveSdsuWbb], []);
  const sdsuIuiGames = merged.localGames.filter(
    (g) =>
      g.league === 'NCAAW' &&
      (g.home.code === 'IUI' || g.home.code === 'IUIN' || g.away.code === 'IUIN')
  );
  assert.equal(sdsuIuiGames.length, 1, 'Expected SDSU vs IU Indy to be deduplicated into one live game');
  assert.equal(sdsuIuiGames[0].status, 'live');
  assert.equal(sdsuIuiGames[0].away.score, 12);
  assert.equal(sdsuIuiGames[0].home.score, 4);
  assert.equal(sdsuIuiGames[0].externalEventId, '401915897');
  assert.equal(sdsuIuiGames[0].home.logoUrl, 'https://a.espncdn.com/i/teamlogos/ncaa/500/85.png');
});
