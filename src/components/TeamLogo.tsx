import { useState } from 'react';
import type { LeagueId, TeamId } from '../types';

interface TeamLogoProps {
  teamId?: TeamId;
  code: string;
  color: string;
  accentColor?: string;
  league?: LeagueId;
  logoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<TeamLogoProps['size']>, string> = {
  xs: 'w-5 h-5 text-[8px]',
  sm: 'w-7 h-7 text-[9px]',
  md: 'w-9 h-9 text-[11px]',
  lg: 'w-12 h-12 text-xs',
  xl: 'w-16 h-16 text-sm',
};

const PAD_CLASSES: Record<NonNullable<TeamLogoProps['size']>, string> = {
  xs: 'p-[2px]',
  sm: 'p-[2.5px]',
  md: 'p-[3px]',
  lg: 'p-1',
  xl: 'p-1.5',
};

const TEAM_LOGO_PATHS: Partial<Record<TeamId, string>> = {
  padres: '/logos/padres.png',
  sdfc: '/logos/sdfc.png',
  wave: '/logos/wave.png',
  'sdsu-fb': '/logos/sdsu.png',
  'sdsu-mbb': '/logos/sdsu.png',
  'sdsu-wbb': '/logos/sdsu.png',
  gulls: '/logos/gulls.png',
  seals: '/logos/seals.png',
  sockers: '/logos/sockers.png',
  clippers: '/logos/clippers.png',
  'usd-mbb': '/logos/usd.png',
  'usd-wbb': '/logos/usd.png',
  'usd-fb': '/logos/usd.png',
  'ucsd-mbb': '/logos/ucsd.png',
  'ucsd-wbb': '/logos/ucsd.png',
  'strike-force': '/logos/strike-force.png',
  rebellion: '/logos/rebellion.jpg',
  'swc-fb': '/logos/swc.png',
  'swc-mbb': '/logos/swc.png',
  'swc-wbb': '/logos/swc.png',
  'mesa-fb': '/logos/mesa.png',
  'mesa-mbb': '/logos/mesa.png',
  'mesa-wbb': '/logos/mesa.png',
  'grossmont-fb': '/logos/grossmont.png',
  'grossmont-mbb': '/logos/grossmont.png',
  'grossmont-wbb': '/logos/grossmont.png',
  'palomar-fb': '/logos/palomar.png',
  'palomar-mbb': '/logos/palomar.png',
  'palomar-wbb': '/logos/palomar.png',
  'sdcc-mbb': '/logos/sdcc.png',
  'sdcc-wbb': '/logos/sdcc.png',
  'miramar-mbb': '/logos/miramar.png',
  'miracosta-mbb': '/logos/miracosta.png',
  'miracosta-wbb': '/logos/miracosta.png',
  'cuyamaca-mbb': '/logos/cuyamaca.png',
  'cuyamaca-wbb': '/logos/cuyamaca.png',
};

const OPPONENT_CODE_LOGOS: Record<string, string> = {
  BYU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/252.png',
  USU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/328.png',
  LAS: 'https://a.espncdn.com/i/teamlogos/ncaa/500/2325.png',
  WSU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/265.png',
  PAC: 'https://a.espncdn.com/i/teamlogos/ncaa/500/279.png',
  UST: 'https://a.espncdn.com/i/teamlogos/ncaa/500/2900.png',
  UNLV: 'https://a.espncdn.com/i/teamlogos/ncaa/500/2439.png',
  BSU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/68.png',
  STAN: 'https://a.espncdn.com/i/teamlogos/ncaa/500/24.png',
  ORST: 'https://a.espncdn.com/i/teamlogos/ncaa/500/204.png',
  DUKE: 'https://a.espncdn.com/i/teamlogos/ncaa/500/150.png',
  ARIZ: 'https://a.espncdn.com/i/teamlogos/ncaa/500/12.png',
  ASU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/9.png',
  CHC: 'https://a.espncdn.com/i/teamlogos/mlb/500/chc.png',
  MIL: 'https://a.espncdn.com/i/teamlogos/mlb/500/mil.png',
  LAD: 'https://a.espncdn.com/i/teamlogos/mlb/500/lad.png',
  SKC: 'https://a.espncdn.com/i/teamlogos/soccer/500/186.png',
};

const LEAGUE_CODE_LOGOS: Partial<Record<Exclude<LeagueId, 'ALL'>, Record<string, string>>> = {
  NFL: {
    BUF: 'https://a.espncdn.com/i/teamlogos/nfl/500/buf.png',
    CHI: 'https://a.espncdn.com/i/teamlogos/nfl/500/chi.png',
    SEA: 'https://a.espncdn.com/i/teamlogos/nfl/500/sea.png',
    PHI: 'https://a.espncdn.com/i/teamlogos/nfl/500/phi.png',
    BAL: 'https://a.espncdn.com/i/teamlogos/nfl/500/bal.png',
    PIT: 'https://a.espncdn.com/i/teamlogos/nfl/500/pit.png',
    DAL: 'https://a.espncdn.com/i/teamlogos/nfl/500/dal.png',
    LAR: 'https://a.espncdn.com/i/teamlogos/nfl/500/lar.png',
    DET: 'https://a.espncdn.com/i/teamlogos/nfl/500/det.png',
    MIN: 'https://a.espncdn.com/i/teamlogos/nfl/500/min.png',
    SF: 'https://a.espncdn.com/i/teamlogos/nfl/500/sf.png',
    DEN: 'https://a.espncdn.com/i/teamlogos/nfl/500/den.png',
    CIN: 'https://a.espncdn.com/i/teamlogos/nfl/500/cin.png',
    JAX: 'https://a.espncdn.com/i/teamlogos/nfl/500/jax.png',
    NYG: 'https://a.espncdn.com/i/teamlogos/nfl/500/nyg.png',
    CAR: 'https://a.espncdn.com/i/teamlogos/nfl/500/car.png',
  },
  NBA: {
    LAL: 'https://a.espncdn.com/i/teamlogos/nba/500/lal.png',
    DEN: 'https://a.espncdn.com/i/teamlogos/nba/500/den.png',
    CHI: 'https://a.espncdn.com/i/teamlogos/nba/500/chi.png',
    DAL: 'https://a.espncdn.com/i/teamlogos/nba/500/dal.png',
    ORL: 'https://a.espncdn.com/i/teamlogos/nba/500/orl.png',
    ATL: 'https://a.espncdn.com/i/teamlogos/nba/500/atl.png',
    POR: 'https://a.espncdn.com/i/teamlogos/nba/500/por.png',
    CHA: 'https://a.espncdn.com/i/teamlogos/nba/500/cha.png',
    DET: 'https://a.espncdn.com/i/teamlogos/nba/500/det.png',
    BOS: 'https://a.espncdn.com/i/teamlogos/nba/500/bos.png',
    GSW: 'https://a.espncdn.com/i/teamlogos/nba/500/gs.png',
    MIL: 'https://a.espncdn.com/i/teamlogos/nba/500/mil.png',
    PHI: 'https://a.espncdn.com/i/teamlogos/nba/500/phi.png',
  },
  WNBA: {
    ATL: 'https://a.espncdn.com/i/teamlogos/wnba/500/atl.png',
    GSV: 'https://a.espncdn.com/i/teamlogos/wnba/500/gs.png',
  },
  NHL: {
    EDM: 'https://a.espncdn.com/i/teamlogos/nhl/500/edm.png',
    UTA: 'https://a.espncdn.com/i/teamlogos/nhl/500/utah.png',
    MTL: 'https://a.espncdn.com/i/teamlogos/nhl/500/mtl.png',
    MIN: 'https://a.espncdn.com/i/teamlogos/nhl/500/min.png',
    SJS: 'https://a.espncdn.com/i/teamlogos/nhl/500/sj.png',
    VAN: 'https://a.espncdn.com/i/teamlogos/nhl/500/van.png',
    TBL: 'https://a.espncdn.com/i/teamlogos/nhl/500/tb.png',
    TOR: 'https://a.espncdn.com/i/teamlogos/nhl/500/tor.png',
    CBJ: 'https://a.espncdn.com/i/teamlogos/nhl/500/cbj.png',
    LAK: 'https://a.espncdn.com/i/teamlogos/nhl/500/la.png',
  },
  MLB: {
    MIL: 'https://a.espncdn.com/i/teamlogos/mlb/500/mil.png',
    TB: 'https://a.espncdn.com/i/teamlogos/mlb/500/tb.png',
    CHC: 'https://a.espncdn.com/i/teamlogos/mlb/500/chc.png',
    LAD: 'https://a.espncdn.com/i/teamlogos/mlb/500/lad.png',
  },
  CFP: {
    BSU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/68.png',
    TEX: 'https://a.espncdn.com/i/teamlogos/ncaa/500/251.png',
    TTU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/2641.png',
    MIA: 'https://a.espncdn.com/i/teamlogos/ncaa/500/2390.png',
    IOWA: 'https://a.espncdn.com/i/teamlogos/ncaa/500/2294.png',
    TENN: 'https://a.espncdn.com/i/teamlogos/ncaa/500/2633.png',
    IND: 'https://a.espncdn.com/i/teamlogos/ncaa/500/84.png',
    BYU: 'https://a.espncdn.com/i/teamlogos/ncaa/500/252.png',
  },
  EPL: {
    LIV: 'https://a.espncdn.com/i/teamlogos/soccer/500/364.png',
    TOT: 'https://a.espncdn.com/i/teamlogos/soccer/500/367.png',
    MCI: 'https://a.espncdn.com/i/teamlogos/soccer/500/382.png',
    HUL: 'https://a.espncdn.com/i/teamlogos/soccer/500/306.png',
  },
};

export function getTeamLogoSrc(
  teamId?: TeamId,
  code?: string,
  league?: LeagueId,
  logoUrl?: string
): string | undefined {
  if (teamId && TEAM_LOGO_PATHS[teamId]) return TEAM_LOGO_PATHS[teamId];
  if (league && league !== 'ALL' && code && LEAGUE_CODE_LOGOS[league]?.[code]) {
    return LEAGUE_CODE_LOGOS[league]![code];
  }
  if (code && OPPONENT_CODE_LOGOS[code]) return OPPONENT_CODE_LOGOS[code];
  if (logoUrl && logoUrl.startsWith('https://a.espncdn.com/')) return logoUrl;
  return undefined;
}

export function TeamLogo({
  teamId,
  code,
  color,
  accentColor = '#ffffff',
  league,
  logoUrl,
  size = 'sm',
}: TeamLogoProps) {
  const [failed, setFailed] = useState(false);
  const src = getTeamLogoSrc(teamId, code, league, logoUrl);
  const display = code.length > 4 ? code.slice(0, 3) : code;
  const sizeCls = SIZE_CLASSES[size];

  if (src && !failed) {
    return (
      <span
        className={`relative inline-flex items-center justify-center rounded-md shrink-0 overflow-hidden select-none bg-white ring-1 ring-black/10 ${sizeCls} ${PAD_CLASSES[size]}`}
        aria-hidden="true"
      >
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      </span>
    );
  }

  const getSecondary = (id?: TeamId) => {
    switch (id) {
      case 'padres':
        return '#FFC425';
      case 'sdfc':
        return '#7CC7E8';
      case 'wave':
        return '#F26968';
      case 'sdsu-mbb':
      case 'sdsu-wbb':
      case 'sdsu-fb':
        return '#FFFFFF';
      case 'gulls':
        return '#FC4C02';
      case 'seals':
        return '#FDB927';
      case 'sockers':
        return '#FFB81C';
      case 'clippers':
        return '#C8102E';
      case 'usd-mbb':
      case 'usd-wbb':
      case 'usd-fb':
        return '#75B2DD';
      case 'ucsd-mbb':
      case 'ucsd-wbb':
        return '#FFCD00';
      case 'strike-force':
        return '#FDB927';
      case 'rebellion':
        return '#F59E0B';
      case 'swc-fb':
      case 'swc-mbb':
      case 'swc-wbb':
      case 'sdcc-mbb':
      case 'sdcc-wbb':
      case 'grossmont-fb':
      case 'grossmont-mbb':
      case 'grossmont-wbb':
        return '#FFC72C';
      case 'mesa-fb':
      case 'mesa-mbb':
      case 'mesa-wbb':
      case 'miramar-mbb':
        return '#38BDF8';
      case 'cuyamaca-mbb':
      case 'cuyamaca-wbb':
        return '#93C5FD';
      case 'palomar-fb':
      case 'palomar-mbb':
      case 'palomar-wbb':
        return '#EF4444';
      case 'miracosta-mbb':
      case 'miracosta-wbb':
        return '#F59E0B';
      default:
        return accentColor;
    }
  };

  const stripe = getSecondary(teamId);

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-md shrink-0 overflow-hidden select-none font-display font-extrabold tracking-tight ${sizeCls}`}
      style={{
        backgroundColor: color,
        color: '#ffffff',
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.16)',
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        className="absolute inset-0 w-full h-full opacity-90"
        fill="none"
      >
        <path d="M0 29L36 22V36H0V29Z" fill={stripe} fillOpacity="0.28" />
        <path d="M0 32L36 27V36H0V32Z" fill={stripe} fillOpacity="0.65" />
      </svg>
      <span className="relative z-10 leading-none tracking-tighter drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
        {display}
      </span>
    </span>
  );
}
