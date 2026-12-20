import type {
  BoxscorePlayerRow,
  BoxscoreStatGroup,
  GameLeaderEntry,
  GameStatus,
  LeagueId,
  LiveBoxscoreDetail,
  ScoringPlay,
  StatComparison,
  TeamBoxscore,
} from '../types';

type EditableLeague = Exclude<LeagueId, 'ALL'>;

function str(val: unknown, maxLen = 120, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function parseNumericMetric(raw: string): number | null {
  const s = raw.trim();
  if (!s || s === '—' || s === '-') return null;

  // Time of possession mm:ss
  const mmss = /^(\d+):(\d{2})$/.exec(s);
  if (mmss) {
    return Number(mmss[1]) * 60 + Number(mmss[2]);
  }

  // Ratio / efficiency e.g. "5-12" or "18/35" -> compare first number or pct
  const ratio = /^(\d+)[-/](\d+)$/.exec(s);
  if (ratio) {
    const made = Number(ratio[1]);
    const att = Number(ratio[2]);
    return att > 0 ? (made / att) * 100 : made;
  }

  const num = Number.parseFloat(s.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(num) ? Math.max(0, num) : null;
}

export function computeAwayShare(awayVal: string, homeVal: string): number {
  const a = parseNumericMetric(awayVal);
  const h = parseNumericMetric(homeVal);
  if (a === null || h === null || a + h <= 0) return 50;
  return Math.max(8, Math.min(92, Math.round((a / (a + h)) * 100)));
}

export function defaultPeriodHeadersForLeague(league: EditableLeague, count: number): string[] {
  if (league === 'MLB') {
    const total = Math.max(count, 9);
    return Array.from({ length: total }, (_, i) => String(i + 1));
  }
  if (league === 'NHL') {
    const base = ['P1', 'P2', 'P3'];
    if (count > 3) base.push('OT');
    if (count > 4) base.push('SO');
    return base;
  }
  if (league === 'NCAAM' || league === 'MLS' || league === 'NWSL' || league === 'EPL') {
    const base = ['1H', '2H'];
    for (let i = 2; i < count; i++) {
      base.push(i === 2 ? 'OT' : `${i - 1}OT`);
    }
    return base;
  }
  // NFL, NBA, WNBA, NCAAW, NCAAF, CFP
  const base = ['Q1', 'Q2', 'Q3', 'Q4'];
  for (let i = 4; i < count; i++) {
    base.push(i === 4 ? 'OT' : `${i - 3}OT`);
  }
  return base;
}

export function extractScoreboardTopPerformer(
  comp: Record<string, unknown>,
  awayCode: string,
  homeCode: string,
  preferredSide?: 'away' | 'home'
): { name: string; teamCode: string; line: string } | null {
  const competitors = Array.isArray(comp.competitors)
    ? (comp.competitors as Record<string, unknown>[])
    : [];

  const ordered = [...competitors].sort((a, b) => {
    if (preferredSide) {
      if (a.homeAway === preferredSide && b.homeAway !== preferredSide) return -1;
      if (b.homeAway === preferredSide && a.homeAway !== preferredSide) return 1;
    }
    return 0;
  });

  for (const c of ordered) {
    const teamObj = (c.team ?? {}) as Record<string, unknown>;
    const teamCode = str(teamObj.abbreviation, 8, c.homeAway === 'home' ? homeCode : awayCode).toUpperCase();
    const leaders = Array.isArray(c.leaders) ? (c.leaders as Record<string, unknown>[]) : [];
    for (const cat of leaders) {
      const entries = Array.isArray(cat.leaders) ? (cat.leaders as Record<string, unknown>[]) : [];
      const top = entries[0];
      if (!top) continue;
      const athlete = (top.athlete ?? {}) as Record<string, unknown>;
      const playerName = str(athlete.displayName ?? athlete.shortName, 60);
      const displayValue = str(top.displayValue, 60);
      const catLabel = str(cat.shortDisplayName ?? cat.displayName, 24);
      if (playerName && displayValue) {
        const line =
          catLabel && !displayValue.toLowerCase().includes(catLabel.toLowerCase())
            ? `${displayValue} ${catLabel}`
            : displayValue;
        return { name: playerName, teamCode, line };
      }
    }
  }

  return null;
}

// High-signal team stat selection per sport family
const TEAM_STAT_PRIORITIES: Record<'football' | 'basketball' | 'hockey' | 'soccer' | 'baseball', { keys: string[]; label: string }[]> = {
  football: [
    { keys: ['totalYards', 'total yards'], label: 'Total Yards' },
    { keys: ['netPassingYards', 'passing yards', 'passing'], label: 'Passing Yards' },
    { keys: ['rushingYards', 'rushing yards', 'rushing'], label: 'Rushing Yards' },
    { keys: ['firstDowns', '1st downs'], label: '1st Downs' },
    { keys: ['thirdDownEff', '3rd down efficiency'], label: '3rd Down Eff.' },
    { keys: ['turnovers', 'turnovers'], label: 'Turnovers' },
    { keys: ['possessionTime', 'possession'], label: 'Possession' },
  ],
  basketball: [
    { keys: ['fieldGoalsMade-fieldGoalsAttempted', 'fg'], label: 'Field Goals' },
    { keys: ['fieldGoalPct', 'field goal %'], label: 'FG %' },
    { keys: ['threePointFieldGoalsMade-threePointFieldGoalsAttempted', '3pt'], label: '3-Pointers' },
    { keys: ['threePointFieldGoalPct', 'three point %'], label: '3PT %' },
    { keys: ['freeThrowsMade-freeThrowsAttempted', 'ft'], label: 'Free Throws' },
    { keys: ['totalRebounds', 'rebounds'], label: 'Rebounds' },
    { keys: ['assists', 'assists'], label: 'Assists' },
    { keys: ['turnovers', 'totalTurnovers', 'turnovers'], label: 'Turnovers' },
  ],
  hockey: [
    { keys: ['shotsTotal', 'shots'], label: 'Shots on Goal' },
    { keys: ['hits', 'hits'], label: 'Hits' },
    { keys: ['blockedShots', 'blocked shots'], label: 'Blocked Shots' },
    { keys: ['faceoffsWon', 'faceoffs won'], label: 'Faceoffs Won' },
    { keys: ['powerPlayGoals', 'power play goals'], label: 'Power Play Goals' },
    { keys: ['takeaways', 'takeaways'], label: 'Takeaways' },
  ],
  soccer: [
    { keys: ['possessionPct', 'possession'], label: 'Possession %' },
    { keys: ['totalShots', 'shots'], label: 'Total Shots' },
    { keys: ['shotsOnTarget', 'on goal', 'shots on target'], label: 'Shots on Target' },
    { keys: ['wonCorners', 'corner kicks'], label: 'Corners' },
    { keys: ['saves', 'saves'], label: 'Saves' },
    { keys: ['foulsCommitted', 'fouls'], label: 'Fouls' },
  ],
  baseball: [
    { keys: ['hits', 'hits'], label: 'Hits' },
    { keys: ['errors', 'errors'], label: 'Errors' },
    { keys: ['leftOnBase', 'lob', 'left on base'], label: 'Left on Base' },
    { keys: ['strikeouts', 'strikeouts'], label: 'Strikeouts' },
    { keys: ['walks', 'walks'], label: 'Walks' },
  ],
};

function sportFamily(league: EditableLeague): 'football' | 'basketball' | 'hockey' | 'soccer' | 'baseball' {
  if (league === 'NFL' || league === 'NCAAF' || league === 'CFP') return 'football';
  if (league === 'NHL') return 'hockey';
  if (league === 'EPL' || league === 'MLS' || league === 'NWSL') return 'soccer';
  if (league === 'MLB') return 'baseball';
  return 'basketball';
}

function buildTeamStatMap(teamEntry: Record<string, unknown> | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!teamEntry || !Array.isArray(teamEntry.statistics)) return map;
  for (const s of teamEntry.statistics as Record<string, unknown>[]) {
    const val = str(s.displayValue, 32);
    if (!val) continue;
    const nameKey = str(s.name, 64).toLowerCase();
    const labelKey = str(s.label, 64).toLowerCase();
    if (nameKey) map.set(nameKey, val);
    if (labelKey) map.set(labelKey, val);
  }
  return map;
}

function extractTeamStats(
  league: EditableLeague,
  awayEntry: Record<string, unknown> | undefined,
  homeEntry: Record<string, unknown> | undefined
): StatComparison[] {
  const awayMap = buildTeamStatMap(awayEntry);
  const homeMap = buildTeamStatMap(homeEntry);
  if (awayMap.size === 0 || homeMap.size === 0) return [];

  const family = sportFamily(league);
  const priorities = TEAM_STAT_PRIORITIES[family];
  const rows: StatComparison[] = [];

  for (const spec of priorities) {
    let awayValue: string | undefined;
    let homeValue: string | undefined;
    for (const k of spec.keys) {
      const low = k.toLowerCase();
      if (awayValue === undefined && awayMap.has(low)) awayValue = awayMap.get(low);
      if (homeValue === undefined && homeMap.has(low)) homeValue = homeMap.get(low);
    }
    if (awayValue !== undefined && homeValue !== undefined) {
      const formattedAway =
        spec.label.includes('%') && !awayValue.endsWith('%') ? `${awayValue}%` : awayValue;
      const formattedHome =
        spec.label.includes('%') && !homeValue.endsWith('%') ? `${homeValue}%` : homeValue;
      rows.push({
        label: spec.label,
        awayValue: formattedAway,
        homeValue: formattedHome,
        awayShare: computeAwayShare(formattedAway, formattedHome),
      });
    }
  }

  return rows.slice(0, 8);
}

function pickColumns(
  rawLabels: string[],
  desiredLabels: string[],
  rawStats: string[]
): { labels: string[]; values: string[] } {
  const upperMap = new Map<string, number>();
  rawLabels.forEach((lbl, idx) => upperMap.set(lbl.toUpperCase(), idx));

  const indices: number[] = [];
  const labels: string[] = [];
  for (const desired of desiredLabels) {
    const idx = upperMap.get(desired.toUpperCase());
    if (idx !== undefined) {
      indices.push(idx);
      labels.push(rawLabels[idx]);
    }
  }

  if (indices.length === 0) {
    const cap = Math.min(rawLabels.length, 7);
    return {
      labels: rawLabels.slice(0, cap),
      values: rawStats.slice(0, cap),
    };
  }

  return {
    labels,
    values: indices.map((i) => rawStats[i] ?? '—'),
  };
}

function parseTeamPlayerBoxscore(
  league: EditableLeague,
  playerTeamEntry: Record<string, unknown> | undefined,
  fallbackCode: string,
  fallbackName: string
): TeamBoxscore {
  const teamObj = (playerTeamEntry?.team ?? {}) as Record<string, unknown>;
  const teamCode = str(teamObj.abbreviation, 8, fallbackCode).toUpperCase();
  const teamName = str(teamObj.displayName ?? teamObj.shortDisplayName, 80, fallbackName);
  const rawGroups = Array.isArray(playerTeamEntry?.statistics)
    ? (playerTeamEntry.statistics as Record<string, unknown>[])
    : [];

  const family = sportFamily(league);
  const groups: BoxscoreStatGroup[] = [];

  if (family === 'basketball') {
    const desired = ['MIN', 'PTS', 'FG', '3PT', 'FT', 'REB', 'AST', 'STL', 'BLK'];
    for (const grp of rawGroups) {
      const rawLabels = Array.isArray(grp.labels)
        ? (grp.labels as unknown[]).map((l) => str(l, 12))
        : [];
      const athletes = Array.isArray(grp.athletes)
        ? (grp.athletes as Record<string, unknown>[])
        : [];

      let finalLabels: string[] = [];
      const players: BoxscorePlayerRow[] = [];

      for (const entry of athletes) {
        if (entry.didNotPlay) continue;
        const statsArr = Array.isArray(entry.stats)
          ? (entry.stats as unknown[]).map((s) => str(s, 16, '0'))
          : [];
        if (statsArr.length === 0) continue;

        const picked = pickColumns(rawLabels, desired, statsArr);
        if (finalLabels.length === 0) finalLabels = picked.labels;

        const ath = (entry.athlete ?? {}) as Record<string, unknown>;
        const posObj = (ath.position ?? {}) as Record<string, unknown>;
        players.push({
          name: str(ath.shortName ?? ath.displayName, 48, 'Player'),
          position: str(posObj.abbreviation, 6) || undefined,
          starter: Boolean(entry.starter),
          stats: picked.values,
        });
      }

      if (players.length > 0 && finalLabels.length > 0) {
        groups.push({
          title: 'Players',
          labels: finalLabels,
          players: players.slice(0, 14),
        });
      }
    }
  } else if (family === 'football') {
    const allowedCats: Record<string, { title: string; cols: string[] }> = {
      passing: { title: 'Passing', cols: ['C/ATT', 'YDS', 'TD', 'INT', 'RTG'] },
      rushing: { title: 'Rushing', cols: ['CAR', 'YDS', 'AVG', 'TD', 'LONG'] },
      receiving: { title: 'Receiving', cols: ['REC', 'YDS', 'AVG', 'TD', 'TGTS'] },
      defensive: { title: 'Defense', cols: ['TOT', 'SOLO', 'SACKS', 'TFL', 'PD'] },
    };

    for (const grp of rawGroups) {
      const catKey = str(grp.name, 32).toLowerCase();
      const spec = allowedCats[catKey];
      if (!spec) continue;

      const rawLabels = Array.isArray(grp.labels)
        ? (grp.labels as unknown[]).map((l) => str(l, 12))
        : [];
      const athletes = Array.isArray(grp.athletes)
        ? (grp.athletes as Record<string, unknown>[])
        : [];

      let finalLabels: string[] = [];
      const players: BoxscorePlayerRow[] = [];

      for (const entry of athletes.slice(0, catKey === 'defensive' ? 5 : 6)) {
        const statsArr = Array.isArray(entry.stats)
          ? (entry.stats as unknown[]).map((s) => str(s, 16, '0'))
          : [];
        if (statsArr.length === 0) continue;
        const picked = pickColumns(rawLabels, spec.cols, statsArr);
        if (finalLabels.length === 0) finalLabels = picked.labels;

        const ath = (entry.athlete ?? {}) as Record<string, unknown>;
        const posObj = (ath.position ?? {}) as Record<string, unknown>;
        players.push({
          name: str(ath.shortName ?? ath.displayName, 48, 'Player'),
          position: str(posObj.abbreviation, 6) || undefined,
          stats: picked.values,
        });
      }

      if (players.length > 0 && finalLabels.length > 0) {
        groups.push({ title: spec.title, labels: finalLabels, players });
      }
    }
  } else if (family === 'hockey') {
    const skaterRows: BoxscorePlayerRow[] = [];
    let skaterLabels: string[] = [];
    const skaterCols = ['G', 'A', 'S', '+/-', 'HT', 'BS', 'TOI'];
    const goalieCols = ['SV', 'SA', 'GA', 'SV%', 'TOI'];

    for (const grp of rawGroups) {
      const catKey = str(grp.name, 32).toLowerCase();
      const rawLabels = Array.isArray(grp.labels)
        ? (grp.labels as unknown[]).map((l) => str(l, 12))
        : [];
      const athletes = Array.isArray(grp.athletes)
        ? (grp.athletes as Record<string, unknown>[])
        : [];

      if (catKey === 'goalies') {
        let gLabels: string[] = [];
        const goalies: BoxscorePlayerRow[] = [];
        for (const entry of athletes) {
          const statsArr = Array.isArray(entry.stats)
            ? (entry.stats as unknown[]).map((s) => str(s, 16, '0'))
            : [];
          if (statsArr.length === 0) continue;
          const picked = pickColumns(rawLabels, goalieCols, statsArr);
          if (gLabels.length === 0) gLabels = picked.labels;
          const ath = (entry.athlete ?? {}) as Record<string, unknown>;
          goalies.push({
            name: str(ath.shortName ?? ath.displayName, 48, 'Goalie'),
            position: 'G',
            stats: picked.values,
          });
        }
        if (goalies.length > 0 && gLabels.length > 0) {
          groups.push({ title: 'Goalies', labels: gLabels, players: goalies });
        }
      } else if (catKey === 'forwards' || catKey === 'defenses') {
        for (const entry of athletes) {
          const statsArr = Array.isArray(entry.stats)
            ? (entry.stats as unknown[]).map((s) => str(s, 16, '0'))
            : [];
          if (statsArr.length === 0) continue;
          const picked = pickColumns(rawLabels, skaterCols, statsArr);
          if (skaterLabels.length === 0) skaterLabels = picked.labels;
          const ath = (entry.athlete ?? {}) as Record<string, unknown>;
          const posObj = (ath.position ?? {}) as Record<string, unknown>;
          skaterRows.push({
            name: str(ath.shortName ?? ath.displayName, 48, 'Skater'),
            position: str(posObj.abbreviation, 6) || undefined,
            stats: picked.values,
          });
        }
      }
    }

    if (skaterRows.length > 0 && skaterLabels.length > 0) {
      // Sort skaters by goals + assists descending
      skaterRows.sort((a, b) => {
        const ptsA = (Number(a.stats[0]) || 0) + (Number(a.stats[1]) || 0);
        const ptsB = (Number(b.stats[0]) || 0) + (Number(b.stats[1]) || 0);
        return ptsB - ptsA;
      });
      groups.unshift({
        title: 'Skaters',
        labels: skaterLabels,
        players: skaterRows.slice(0, 14),
      });
    }
  } else if (family === 'baseball') {
    const allowed: Record<string, { title: string; cols: string[] }> = {
      batting: { title: 'Batting', cols: ['AB', 'R', 'H', 'RBI', 'BB', 'K', 'AVG'] },
      pitching: { title: 'Pitching', cols: ['IP', 'H', 'R', 'ER', 'BB', 'K', 'ERA'] },
    };
    for (const grp of rawGroups) {
      const catKey = str(grp.name ?? grp.type, 32).toLowerCase();
      const spec = allowed[catKey];
      if (!spec) continue;
      const rawLabels = Array.isArray(grp.labels)
        ? (grp.labels as unknown[]).map((l) => str(l, 12))
        : [];
      const athletes = Array.isArray(grp.athletes)
        ? (grp.athletes as Record<string, unknown>[])
        : [];
      let finalLabels: string[] = [];
      const players: BoxscorePlayerRow[] = [];
      for (const entry of athletes.slice(0, 12)) {
        const statsArr = Array.isArray(entry.stats)
          ? (entry.stats as unknown[]).map((s) => str(s, 16, '0'))
          : [];
        if (statsArr.length === 0) continue;
        const picked = pickColumns(rawLabels, spec.cols, statsArr);
        if (finalLabels.length === 0) finalLabels = picked.labels;
        const ath = (entry.athlete ?? {}) as Record<string, unknown>;
        const posObj = (ath.position ?? {}) as Record<string, unknown>;
        players.push({
          name: str(ath.shortName ?? ath.displayName, 48, 'Player'),
          position: str(posObj.abbreviation, 6) || undefined,
          stats: picked.values,
        });
      }
      if (players.length > 0 && finalLabels.length > 0) {
        groups.push({ title: spec.title, labels: finalLabels, players });
      }
    }
  }

  return { teamCode, teamName, groups };
}

function extractScoringPlays(
  league: EditableLeague,
  rawSummary: Record<string, unknown>
): ScoringPlay[] {
  const family = sportFamily(league);

  if (family === 'soccer') {
    const keyEvents = Array.isArray(rawSummary.keyEvents)
      ? (rawSummary.keyEvents as Record<string, unknown>[])
      : [];
    const goals: ScoringPlay[] = [];
    for (const ev of keyEvents) {
      if (!ev.scoringPlay) continue;
      const clock = (ev.clock ?? {}) as Record<string, unknown>;
      const team = (ev.team ?? {}) as Record<string, unknown>;
      const period = (ev.period ?? {}) as Record<string, unknown>;
      const pNum = typeof period.number === 'number' ? `${period.number}H` : '';
      const text = str(ev.text, 220);
      if (!text) continue;
      goals.push({
        period: str(clock.displayValue, 12, pNum || 'Goal'),
        clock: pNum,
        teamCode: str(team.abbreviation ?? team.displayName, 24, 'GOAL'),
        description: text,
        scoreAfter:
          typeof ev.awayScore === 'number' && typeof ev.homeScore === 'number'
            ? `${ev.awayScore}-${ev.homeScore}`
            : 'Goal',
      });
    }
    return goals.slice(0, 12);
  }

  const rawPlays = Array.isArray(rawSummary.scoringPlays)
    ? (rawSummary.scoringPlays as Record<string, unknown>[])
    : [];

  return rawPlays.slice(-14).map((p) => {
    const periodObj = (p.period ?? {}) as Record<string, unknown>;
    const clockObj = (p.clock ?? {}) as Record<string, unknown>;
    const teamObj = (p.team ?? {}) as Record<string, unknown>;
    const pNum = periodObj.number;
    const periodLabel =
      typeof pNum === 'number'
        ? family === 'hockey'
          ? pNum <= 3
            ? `P${pNum}`
            : 'OT'
          : family === 'football'
            ? pNum <= 4
              ? `Q${pNum}`
              : 'OT'
            : `${pNum}`
        : str(periodObj.displayValue, 12, '—');

    const awayScore = typeof p.awayScore === 'number' ? p.awayScore : null;
    const homeScore = typeof p.homeScore === 'number' ? p.homeScore : null;

    return {
      period: periodLabel,
      clock: str(clockObj.displayValue, 16, ''),
      teamCode: str(teamObj.abbreviation, 8, '—').toUpperCase(),
      description: str(p.text, 220, 'Scoring play'),
      scoreAfter:
        awayScore !== null && homeScore !== null ? `${awayScore}-${homeScore}` : '—',
    };
  });
}

function extractLeaders(rawSummary: Record<string, unknown>): GameLeaderEntry[] {
  const teams = Array.isArray(rawSummary.leaders)
    ? (rawSummary.leaders as Record<string, unknown>[])
    : [];
  const entries: GameLeaderEntry[] = [];

  for (const teamBlock of teams) {
    const teamObj = (teamBlock.team ?? {}) as Record<string, unknown>;
    const teamCode = str(teamObj.abbreviation, 8, 'TEAM').toUpperCase();
    const cats = Array.isArray(teamBlock.leaders)
      ? (teamBlock.leaders as Record<string, unknown>[])
      : [];

    for (const cat of cats.slice(0, 3)) {
      const list = Array.isArray(cat.leaders) ? (cat.leaders as Record<string, unknown>[]) : [];
      const top = list[0];
      if (!top) continue;
      const athlete = (top.athlete ?? {}) as Record<string, unknown>;
      const playerName = str(athlete.displayName ?? athlete.shortName, 60);
      const displayValue = str(top.displayValue, 60);
      const category = str(cat.displayName ?? cat.shortDisplayName, 32, 'Leader');
      if (playerName && displayValue) {
        entries.push({ category, playerName, teamCode, displayValue });
      }
    }
  }

  return entries.slice(0, 6);
}

export function parseEspnSummaryToBoxscore(
  league: EditableLeague,
  eventId: string,
  rawSummary: Record<string, unknown>
): LiveBoxscoreDetail {
  const header = (rawSummary.header ?? {}) as Record<string, unknown>;
  const competitions = Array.isArray(header.competitions)
    ? (header.competitions as Record<string, unknown>[])
    : [];
  const comp = competitions[0] ?? {};
  const competitors = Array.isArray(comp.competitors)
    ? (comp.competitors as Record<string, unknown>[])
    : [];

  const awayComp = competitors.find((c) => c.homeAway === 'away');
  const homeComp = competitors.find((c) => c.homeAway === 'home');

  const awayTeamObj = (awayComp?.team ?? {}) as Record<string, unknown>;
  const homeTeamObj = (homeComp?.team ?? {}) as Record<string, unknown>;
  const awayCode = str(awayTeamObj.abbreviation, 8, 'AWY').toUpperCase();
  const homeCode = str(homeTeamObj.abbreviation, 8, 'HOM').toUpperCase();
  const awayName = str(awayTeamObj.displayName, 80, 'Away');
  const homeName = str(homeTeamObj.displayName, 80, 'Home');

  const statusObj = (comp.status ?? {}) as Record<string, unknown>;
  const statusType = (statusObj.type ?? {}) as Record<string, unknown>;
  const state = str(statusType.state, 16, '').toLowerCase();
  const status: GameStatus | undefined =
    state === 'in' ? 'live' : state === 'post' ? 'final' : state === 'pre' ? 'upcoming' : undefined;
  const statusText = str(
    statusType.shortDetail ?? statusType.detail ?? statusType.description,
    60
  ) || undefined;

  const parseScoreVal = (c: Record<string, unknown> | undefined): number | null | undefined => {
    if (!c) return undefined;
    if (status === 'upcoming') return null;
    const raw = c.score;
    if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
    if (typeof raw === 'string' && raw.trim() !== '') {
      const n = Number.parseInt(raw, 10);
      return Number.isFinite(n) ? n : null;
    }
    return undefined;
  };

  const getLines = (c: Record<string, unknown> | undefined): (string | number)[] | undefined => {
    if (!c || !Array.isArray(c.linescores) || c.linescores.length === 0) return undefined;
    return (c.linescores as Record<string, unknown>[]).slice(0, 12).map((l) => {
      const dv = l.displayValue;
      if (typeof dv === 'string' && dv.trim() !== '') {
        const num = Number(dv);
        return Number.isFinite(num) ? num : dv;
      }
      return '—';
    });
  };

  const getRecord = (c: Record<string, unknown> | undefined): string | undefined => {
    if (!c || !Array.isArray(c.record)) return undefined;
    const recs = c.record as Record<string, unknown>[];
    const overall = recs.find((r) => r.type === 'total') ?? recs[0];
    return str(overall?.summary ?? overall?.displayValue, 32) || undefined;
  };

  const awayLineScores = getLines(awayComp);
  const homeLineScores = getLines(homeComp);
  const lineCount = Math.max(awayLineScores?.length ?? 0, homeLineScores?.length ?? 0);

  const boxscore = (rawSummary.boxscore ?? {}) as Record<string, unknown>;
  const boxTeams = Array.isArray(boxscore.teams)
    ? (boxscore.teams as Record<string, unknown>[])
    : [];
  const awayTeamStats =
    boxTeams.find((t) => t.homeAway === 'away') ??
    boxTeams.find((t) => str((t.team as Record<string, unknown>)?.abbreviation, 8).toUpperCase() === awayCode);
  const homeTeamStats =
    boxTeams.find((t) => t.homeAway === 'home') ??
    boxTeams.find((t) => str((t.team as Record<string, unknown>)?.abbreviation, 8).toUpperCase() === homeCode);

  const statComparison = extractTeamStats(league, awayTeamStats, homeTeamStats);

  const boxPlayers = Array.isArray(boxscore.players)
    ? (boxscore.players as Record<string, unknown>[])
    : [];
  const awayPlayerEntry = boxPlayers.find(
    (p) => str((p.team as Record<string, unknown>)?.abbreviation, 8).toUpperCase() === awayCode
  ) ?? boxPlayers[0];
  const homePlayerEntry = boxPlayers.find(
    (p) => str((p.team as Record<string, unknown>)?.abbreviation, 8).toUpperCase() === homeCode
  ) ?? boxPlayers[1];

  const awayBox = parseTeamPlayerBoxscore(league, awayPlayerEntry, awayCode, awayName);
  const homeBox = parseTeamPlayerBoxscore(league, homePlayerEntry, homeCode, homeName);
  const hasPlayers = awayBox.groups.length > 0 || homeBox.groups.length > 0;

  const scoringPlays = extractScoringPlays(league, rawSummary);
  const leaders = extractLeaders(rawSummary);

  const topPerformer =
    leaders.length > 0
      ? {
          name: leaders[0].playerName,
          teamCode: leaders[0].teamCode,
          line: `${leaders[0].displayValue} (${leaders[0].category})`,
        }
      : undefined;

  const gameInfo = (rawSummary.gameInfo ?? {}) as Record<string, unknown>;
  const rawAtt = gameInfo.attendance;
  const attendance =
    typeof rawAtt === 'number' && rawAtt > 0
      ? rawAtt.toLocaleString('en-US')
      : undefined;

  return {
    eventId,
    league,
    updatedAt: new Date().toISOString(),
    status,
    statusText,
    attendance,
    awayScore: parseScoreVal(awayComp),
    homeScore: parseScoreVal(homeComp),
    awayRecord: getRecord(awayComp),
    homeRecord: getRecord(homeComp),
    awayLineScores,
    homeLineScores,
    periodHeaders: lineCount > 0 ? defaultPeriodHeadersForLeague(league, lineCount) : undefined,
    topPerformer,
    leaders,
    statComparison,
    scoringPlays,
    playerBoxscores: hasPlayers ? { away: awayBox, home: homeBox } : null,
  };
}
