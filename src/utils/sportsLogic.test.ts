import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARTICLE_IMAGE_PATHS,
  SD_ARTICLES,
  SD_GAMES,
  SD_STANDINGS,
  SD_TEAMS,
  SD_VENUES,
} from '../data/sdSportsData';
import {
  NATIONAL_ARTICLES,
  NATIONAL_GAMES,
  NATIONAL_STANDINGS,
} from '../data/nationalSportsData';
import type { Game } from '../types';
import {
  filterArticles,
  filterGames,
  filterTeamsByCategory,
  formatScoreboardOrder,
  getRelatedArticles,
  getSanDiegoOutcome,
  getStandingsHighlight,
  groupGamesByStatus,
  isSanDiegoGame,
  searchSanDiegoSports,
  toggleIdInList,
} from './sportsLogic';

test('all 36 San Diego teams include Toreros Football and every SD County JuCo football & basketball team', () => {
  assert.equal(SD_TEAMS.length, 36);
  for (const id of ['sdsu-wbb', 'usd-wbb', 'ucsd-wbb'] as const) {
    const team = SD_TEAMS.find((t) => t.id === id);
    assert.ok(team, `Expected ${id} in SD_TEAMS`);
    assert.equal(team.league, 'NCAAW');
  }
  assert.equal(SD_TEAMS.find((t) => t.id === 'usd-fb')?.league, 'NCAAF');
  assert.equal(SD_TEAMS.find((t) => t.id === 'strike-force')?.league, 'IFL');
  assert.equal(SD_TEAMS.find((t) => t.id === 'rebellion')?.league, 'WNFC');
  for (const id of [
    'swc-fb',
    'mesa-fb',
    'grossmont-fb',
    'palomar-fb',
    'sdcc-mbb',
    'miramar-mbb',
    'miracosta-mbb',
    'mesa-mbb',
    'palomar-mbb',
    'swc-mbb',
    'grossmont-mbb',
    'cuyamaca-mbb',
    'miracosta-wbb',
    'palomar-wbb',
    'cuyamaca-wbb',
    'mesa-wbb',
    'swc-wbb',
    'sdcc-wbb',
    'grossmont-wbb',
  ] as const) {
    const team = SD_TEAMS.find((t) => t.id === id);
    assert.ok(team, `Expected ${id} in SD_TEAMS`);
    assert.equal(team.league, 'JUCO');
  }
});

test('Toreros Football, Strike Force, Rebellion, and all local JuCo games verify accurately', () => {
  const usdFbGames = filterGames(SD_GAMES, { teamId: 'usd-fb' });
  assert.equal(usdFbGames.length, 3);
  assert.equal(getSanDiegoOutcome(usdFbGames.find((g) => g.id === 'g-usd-fb-stetson-2026')!, 'usd-fb'), 'W');
  assert.equal(getSanDiegoOutcome(usdFbGames.find((g) => g.id === 'g-usd-fb-marist-2026')!, 'usd-fb'), 'W');

  const palomarFbGames = filterGames(SD_GAMES, { teamId: 'palomar-fb' });
  assert.equal(palomarFbGames.length, 2);
  assert.equal(getSanDiegoOutcome(palomarFbGames.find((g) => g.id === 'g-palomar-fb-ventura-2026')!, 'palomar-fb'), 'W');
  assert.equal(getSanDiegoOutcome(palomarFbGames.find((g) => g.id === 'g-palomar-fb-elcamino-2026')!, 'palomar-fb'), 'W');

  const iflGames = filterGames(SD_GAMES, { league: 'IFL' });
  assert.equal(iflGames.length, 2);
  assert.equal(getSanDiegoOutcome(iflGames.find((g) => g.id === 'g-strikeforce-tucson-r1')!, 'strike-force'), 'W');
  assert.equal(getSanDiegoOutcome(iflGames.find((g) => g.id === 'g-strikeforce-west-final')!, 'strike-force'), 'L');

  const wnfcGames = filterGames(SD_GAMES, { league: 'WNFC' });
  assert.equal(wnfcGames.length, 4);
  assert.equal(getSanDiegoOutcome(wnfcGames.find((g) => g.id === 'g-rebellion-la-po')!, 'rebellion'), 'W');
  assert.equal(getSanDiegoOutcome(wnfcGames.find((g) => g.id === 'g-rebellion-ix-cup')!, 'rebellion'), 'L');

  const swcGames = filterGames(SD_GAMES, { teamId: 'swc-fb' });
  const mesaGames = filterGames(SD_GAMES, { teamId: 'mesa-fb' });
  const jucoDerbySwc = swcGames.find((g) => g.id === 'g-sd-juco-derby-2026')!;
  const jucoDerbyMesa = mesaGames.find((g) => g.id === 'g-sd-juco-derby-2026')!;
  assert.ok(jucoDerbySwc && jucoDerbyMesa);
  assert.equal(getSanDiegoOutcome(jucoDerbySwc, 'swc-fb'), 'W');
  assert.equal(getSanDiegoOutcome(jucoDerbyMesa, 'mesa-fb'), 'L');

  const grossmontFbGames = filterGames(SD_GAMES, { teamId: 'grossmont-fb' });
  assert.ok(grossmontFbGames.length >= 3);
  assert.equal(getSanDiegoOutcome(grossmontFbGames.find((g) => g.id === 'g-grossmont-fb-glendale-2026')!, 'grossmont-fb'), 'W');
  assert.equal(getSanDiegoOutcome(grossmontFbGames.find((g) => g.id === 'g-grossmont-swc-2026')!, 'grossmont-fb'), 'L');
  assert.equal(getSanDiegoOutcome(swcGames.find((g) => g.id === 'g-grossmont-swc-2026')!, 'swc-fb'), 'W');

  const cuyamacaGames = filterGames(SD_GAMES, { teamId: 'cuyamaca-mbb' });
  assert.ok(cuyamacaGames.length >= 3);
  assert.equal(getSanDiegoOutcome(cuyamacaGames.find((g) => g.id === 'g-cuyamaca-mbb-ivc-2026')!, 'cuyamaca-mbb'), 'W');
  assert.equal(getSanDiegoOutcome(cuyamacaGames.find((g) => g.id === 'g-cuyamaca-mbb-cypress-2026')!, 'cuyamaca-mbb'), 'L');
});

test('every game in the scoreboard belongs to a San Diego team or hosted San Diego bowl event', () => {
  assert.ok(SD_GAMES.length >= 27);
  for (const game of SD_GAMES) {
    assert.equal(
      isSanDiegoGame(game),
      true,
      `Expected game ${game.id} to involve a San Diego team or hosted San Diego event`
    );
    if (game.sanDiegoTeamId) {
      assert.ok(
        SD_TEAMS.some((t) => t.id === game.sanDiegoTeamId),
        `Expected sanDiegoTeamId ${game.sanDiegoTeamId} to exist in SD_TEAMS`
      );
    } else {
      assert.equal(game.isSanDiegoEvent, true);
      assert.equal(game.venueName, 'Snapdragon Stadium');
    }
  }
});

test('2026 Poinsettia Bowl and Holiday Bowl are scheduled at Snapdragon Stadium without polluting SDSU Football', () => {
  const poinsettia = SD_GAMES.find((g) => g.id === 'g-poinsettia-bowl-2026');
  const holiday = SD_GAMES.find((g) => g.id === 'g-holiday-bowl-2026');
  assert.ok(poinsettia, 'Expected 2026 Poinsettia Bowl in SD_GAMES');
  assert.ok(holiday, 'Expected 2026 Holiday Bowl in SD_GAMES');

  assert.equal(poinsettia.venueName, 'Snapdragon Stadium');
  assert.equal(poinsettia.away.code, 'STAN');
  assert.equal(poinsettia.home.code, 'ORST');
  assert.equal(poinsettia.network, 'The CW');

  assert.equal(holiday.venueName, 'Snapdragon Stadium');
  assert.equal(holiday.away.code, 'DUKE');
  assert.equal(holiday.home.code, 'ARIZ');
  assert.equal(holiday.network, 'The CW');

  const sdsuFbGames = filterGames(SD_GAMES, { teamId: 'sdsu-fb' });
  assert.equal(sdsuFbGames.some((g) => g.id === 'g-holiday-bowl-2026'), false);
  assert.equal(sdsuFbGames.some((g) => g.id === 'g-poinsettia-bowl-2026'), false);

  const snapdragonGames = filterGames(SD_GAMES, { venueName: 'Snapdragon Stadium' });
  assert.ok(snapdragonGames.some((g) => g.id === 'g-holiday-bowl-2026'));
  assert.ok(snapdragonGames.some((g) => g.id === 'g-poinsettia-bowl-2026'));

  const bowlSearch = searchSanDiegoSports('Holiday Bowl', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(bowlSearch.games.some((g) => g.id === 'g-holiday-bowl-2026'));
  assert.ok(bowlSearch.articles.some((a) => a.id === 'a-sd-bowl-week'));
});

test('2026 Padres clincher and all 6 postseason games are present with verified scores', () => {
  const padresGames = filterGames(SD_GAMES, { teamId: 'padres' });
  assert.equal(padresGames.length, 7);

  const wc1 = padresGames.find((g) => g.id === 'g-padres-wc-1')!;
  assert.equal(wc1.home.score, 8);
  assert.equal(wc1.away.score, 0);

  const wc2 = padresGames.find((g) => g.id === 'g-padres-wc-2')!;
  assert.equal(wc2.home.score, 4);
  assert.equal(wc2.away.score, 1);

  const nlds3 = padresGames.find((g) => g.id === 'g-padres-nlds-3')!;
  assert.equal(getSanDiegoOutcome(nlds3, 'padres'), 'W');
  assert.equal(nlds3.home.score, 4);
  assert.equal(nlds3.away.score, 3);

  const nlds4 = padresGames.find((g) => g.id === 'g-padres-nlds-4')!;
  assert.equal(getSanDiegoOutcome(nlds4, 'padres'), 'L');
  assert.equal(nlds4.home.score, 1);
  assert.equal(nlds4.away.score, 3);
});

test('cross-town UCSD vs USD women’s basketball derby appears for both teams with accurate outcomes', () => {
  const ucsdGames = filterGames(SD_GAMES, { teamId: 'ucsd-wbb' });
  const usdGames = filterGames(SD_GAMES, { teamId: 'usd-wbb' });

  const derbyFromUcsd = ucsdGames.find((g) => g.id === 'g-sd-wbb-derby')!;
  const derbyFromUsd = usdGames.find((g) => g.id === 'g-sd-wbb-derby')!;
  assert.ok(derbyFromUcsd);
  assert.ok(derbyFromUsd);
  assert.equal(getSanDiegoOutcome(derbyFromUcsd, 'ucsd-wbb'), 'W');
  assert.equal(getSanDiegoOutcome(derbyFromUsd, 'usd-wbb'), 'L');
});

test('every standings table highlights at least one San Diego team', () => {
  assert.equal(SD_STANDINGS.length, 20);
  for (const group of SD_STANDINGS) {
    const highlight = getStandingsHighlight(group);
    assert.ok(highlight, `Expected a San Diego highlight in ${group.id}`);
    assert.equal(highlight?.isSanDiego, true);
  }
});

test('category and league filters narrow teams, articles, and games correctly', () => {
  const soccerTeams = filterTeamsByCategory(SD_TEAMS, 'soccer');
  assert.ok(soccerTeams.some((t) => t.id === 'sdfc'));
  assert.ok(soccerTeams.some((t) => t.id === 'wave'));
  assert.ok(soccerTeams.some((t) => t.id === 'sockers'));
  assert.equal(soccerTeams.some((t) => t.id === 'padres'), false);

  const ncaawGames = filterGames(SD_GAMES, { league: 'NCAAW' });
  assert.ok(ncaawGames.length >= 8);
  assert.ok(ncaawGames.every((g) => g.league === 'NCAAW'));

  const arenaArticles = filterArticles(SD_ARTICLES, { category: 'arena' });
  assert.ok(arenaArticles.length > 0);
  assert.ok(arenaArticles.every((a) => a.categories.includes('arena')));
});

test('venue filtering isolates games at Snapdragon Stadium and maps women’s basketball arenas', () => {
  const snapdragonGames = filterGames(SD_GAMES, {
    venueName: 'Snapdragon Stadium',
  });
  assert.ok(snapdragonGames.length >= 2);
  assert.ok(snapdragonGames.every((g) => g.venueName === 'Snapdragon Stadium'));

  const viejas = SD_VENUES.find((v) => v.id === 'viejas-arena')!;
  assert.ok(viejas.tenantTeamIds.includes('sdsu-wbb'));

  const jcp = SD_VENUES.find((v) => v.id === 'jenny-craig-pavilion')!;
  assert.ok(jcp.tenantTeamIds.includes('usd-wbb'));

  const liontree = SD_VENUES.find((v) => v.id === 'liontree-arena')!;
  assert.ok(liontree.tenantTeamIds.includes('ucsd-wbb'));
});

test('scoreboard ordering puts live games first, then finals, then upcoming', () => {
  const liveFixture: Game = {
    ...SD_GAMES[0],
    id: 'fixture-live',
    status: 'live',
    statusText: '2nd Period · 10:00',
  };
  const ordered = formatScoreboardOrder([...SD_GAMES, liveFixture]);
  assert.equal(ordered[0].status, 'live');
  const firstUpcomingIdx = ordered.findIndex((g) => g.status === 'upcoming');
  const lastFinalIdx = ordered
    .map((g) => g.status)
    .lastIndexOf('final');
  assert.ok(lastFinalIdx > 0 && lastFinalIdx < firstUpcomingIdx);
});

test('grouping games by status partitions all games without drops', () => {
  const grouped = groupGamesByStatus(SD_GAMES);
  const total = grouped.live.length + grouped.final.length + grouped.upcoming.length;
  assert.equal(total, SD_GAMES.length);
  assert.ok(grouped.upcoming.length >= 5);
  assert.ok(grouped.final.length >= 15);
});

test('search matches verified women’s basketball coaches, stars, and Padres players', () => {
  const vanderveer = searchSanDiegoSports('Heidi VanDerveer', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(vanderveer.teams.some((t) => t.id === 'ucsd-wbb'));

  const kylieRay = searchSanDiegoSports('Kylie Ray', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(kylieRay.players.some((p) => p.player.name === 'Kylie Ray'));
  assert.equal(kylieRay.players[0].team.id, 'usd-wbb');

  const terryHutson = searchSanDiegoSports('Stacie Terry-Hutson', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(terryHutson.teams.some((t) => t.id === 'sdsu-wbb'));

  const cuyamacaSearch = searchSanDiegoSports('Cuyamaca', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(cuyamacaSearch.teams.some((t) => t.id === 'cuyamaca-mbb'));

  const grossmontSearch = searchSanDiegoSports('Grossmont', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(grossmontSearch.teams.some((t) => t.id === 'grossmont-fb'));
  assert.ok(grossmontSearch.teams.some((t) => t.id === 'grossmont-mbb'));
  assert.ok(grossmontSearch.teams.some((t) => t.id === 'grossmont-wbb'));

  const torerosFbSearch = searchSanDiegoSports('Dom Nankil', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(torerosFbSearch.players.some((p) => p.team.id === 'usd-fb'));

  const miracostaSearch = searchSanDiegoSports('MiraCosta', {
    teams: SD_TEAMS,
    articles: SD_ARTICLES,
    games: SD_GAMES,
    venues: SD_VENUES,
  });
  assert.ok(miracostaSearch.teams.some((t) => t.id === 'miracosta-mbb'));
  assert.ok(miracostaSearch.teams.some((t) => t.id === 'miracosta-wbb'));
});

test('toggleIdInList adds and removes ids idempotently', () => {
  const added = toggleIdInList(['padres'], 'ucsd-wbb');
  assert.deepEqual(added, ['padres', 'ucsd-wbb']);
  const removed = toggleIdInList(added, 'padres');
  assert.deepEqual(removed, ['ucsd-wbb']);
});

test('related articles excludes current story and caps results', () => {
  const lead = SD_ARTICLES[0];
  const related = getRelatedArticles(SD_ARTICLES, lead, 3);
  assert.equal(related.length, 3);
  assert.equal(related.some((a) => a.id === lead.id), false);
});

test('December 19, 2026 final scores, records, and AI-photo removal are accurate', () => {
  assert.equal(Object.keys(ARTICLE_IMAGE_PATHS).length, 0);

  const sdsuByu = SD_GAMES.find((g) => g.id === 'g-sdsu-mbb-tonight')!;
  assert.equal(sdsuByu.status, 'final');
  assert.equal(sdsuByu.away.score, 70);
  assert.equal(sdsuByu.home.score, 69);
  assert.equal(SD_TEAMS.find((t) => t.id === 'sdsu-mbb')?.record, '9-2');

  const gullsCv = SD_GAMES.find((g) => g.id === 'g-gulls-tonight')!;
  assert.equal(gullsCv.status, 'final');
  assert.equal(gullsCv.home.score, 6);
  assert.equal(gullsCv.away.score, 3);
  assert.equal(SD_TEAMS.find((t) => t.id === 'gulls')?.record, '14-9-5');

  const sealsOsh = SD_GAMES.find((g) => g.id === 'g-seals-tonight')!;
  assert.equal(sealsOsh.status, 'final');
  assert.equal(sealsOsh.away.score, 12);
  assert.equal(sealsOsh.home.score, 8);
  assert.equal(SD_TEAMS.find((t) => t.id === 'seals')?.record, '1-1');

  const usdUsu = SD_GAMES.find((g) => g.id === 'g-usd-wbb-today')!;
  assert.equal(usdUsu.status, 'final');
  assert.equal(usdUsu.away.score, 66);
  assert.equal(usdUsu.home.score, 54);
  assert.equal(SD_TEAMS.find((t) => t.id === 'usd-wbb')?.record, '8-5');

  const ucsdLas = SD_GAMES.find((g) => g.id === 'g-ucsd-wbb-today')!;
  assert.equal(ucsdLas.status, 'final');
  assert.equal(ucsdLas.away.score, 59);
  assert.equal(ucsdLas.home.score, 61);
  assert.equal(SD_TEAMS.find((t) => t.id === 'ucsd-wbb')?.record, '8-3');

  const clippersGbo = SD_GAMES.find((g) => g.id === 'g-clippers-swarm-2026')!;
  assert.equal(clippersGbo.status, 'final');
  assert.equal(clippersGbo.away.score, 116);
  assert.equal(clippersGbo.home.score, 121);
  assert.equal(SD_TEAMS.find((t) => t.id === 'clippers')?.record, '11-4');
});

test('national sports cover NFL, MLB, NBA, WNBA, NHL, CFP, and EPL without polluting San Diego local data', () => {
  const requiredLeagues = ['NFL', 'MLB', 'NBA', 'WNBA', 'NHL', 'CFP', 'EPL'] as const;

  for (const league of requiredLeagues) {
    assert.ok(
      NATIONAL_GAMES.some((g) => g.league === league),
      `Expected national game for ${league}`
    );
    assert.ok(
      NATIONAL_ARTICLES.some((a) => a.league === league),
      `Expected national article for ${league}`
    );
  }

  assert.ok(NATIONAL_GAMES.every((g) => g.scope === 'national'));
  assert.ok(NATIONAL_ARTICLES.every((a) => a.scope === 'national'));
  assert.ok(NATIONAL_STANDINGS.every((s) => s.miniGroup === 'national'));
  assert.ok(NATIONAL_STANDINGS.some((s) => s.league === 'NFL'));
  assert.ok(NATIONAL_STANDINGS.some((s) => s.league === 'NBA'));

  const bills = NATIONAL_GAMES.find((g) => g.id === 'nat-nfl-chi-buf-2026')!;
  assert.equal(bills.away.score, 28);
  assert.equal(bills.home.score, 34);
  assert.equal(bills.status, 'final');

  const valkyries = NATIONAL_GAMES.find((g) => g.id === 'nat-wnba-g7-2026')!;
  assert.equal(valkyries.home.score, 68);
  assert.equal(valkyries.away.score, 63);
});
