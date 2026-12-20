import { useState } from 'react';
import type { Article, Team } from '../types';
import { getTeamLogoSrc } from './TeamLogo';

interface EditorialVisualProps {
  article: Article;
  team?: Team;
  aspectClass?: string;
  priority?: boolean;
  compact?: boolean;
}

const GRAPHIC_META: Record<
  string,
  { bg: string; accent: string; bigStat: string; statLabel: string; venue: string; logoCode?: string }
> = {
  'hero-padres': {
    bg: 'linear-gradient(135deg, #1b1610 0%, #2f241d 55%, #4a3518 100%)',
    accent: '#ffc425',
    bigStat: '91-71',
    statLabel: 'NL West Runners-Up · Mason Miller 1.67 ERA, 38 SV',
    venue: 'Petco Park',
  },
  'wave-action': {
    bg: 'linear-gradient(135deg, #041933 0%, #0a2d5a 55%, #1d4e89 100%)',
    accent: '#f26968',
    bigStat: '18-8-4',
    statLabel: '58 Points · 2nd Overall in 2026 NWSL Table',
    venue: 'Snapdragon Stadium',
  },
  'sdfc-night': {
    bg: 'linear-gradient(135deg, #061321 0%, #0b243d 55%, #163d5c 100%)',
    accent: '#7cc7e8',
    bigStat: '15 G',
    statLabel: 'Anders Dreyer · 38 Points · Champions Cup R16',
    venue: 'Snapdragon Stadium',
  },
  'gulls-hockey': {
    bg: 'linear-gradient(135deg, #001f3f 0%, #003e7e 55%, #00549e 100%)',
    accent: '#fc4c02',
    bigStat: '6-3 W',
    statLabel: 'Teddy Bear Toss Final · 14-9-5 (33 Pts)',
    venue: 'Pechanga Arena',
  },
  'sockers-arena': {
    bg: 'linear-gradient(135deg, #001d5c 0%, #0038a8 55%, #0d4fc4 100%)',
    accent: '#ffb81c',
    bigStat: '17x · 2-0',
    statLabel: 'Defending Ron Newman Cup Champions',
    venue: 'Frontwave Arena',
  },
  'graphic-sdsu-mbb': {
    bg: 'linear-gradient(135deg, #161618 0%, #5b0d19 52%, #a6192e 100%)',
    accent: '#ffffff',
    bigStat: '70-69 W',
    statLabel: '9-2 (W3) · Beat #24 BYU · Simmons 17P / 7R',
    venue: 'Acrisure Arena',
  },
  'graphic-sdsu-fb': {
    bg: 'linear-gradient(135deg, #1c1013 0%, #6e1020 55%, #8b1225 100%)',
    accent: '#d4af37',
    bigStat: '5-2',
    statLabel: 'Pac-12 Runner-Up · Hawaiʻi Bowl Dec. 24',
    venue: 'Snapdragon Stadium',
  },
  'graphic-seals': {
    bg: 'linear-gradient(135deg, #1f0d30 0%, #3e1a5c 62%, #592682 100%)',
    accent: '#fdb927',
    bigStat: '8-12',
    statLabel: 'Frontwave Opener Final · 1-1 · 59 Shots on Goal',
    venue: 'Frontwave Arena',
  },
  'graphic-clippers': {
    bg: 'linear-gradient(135deg, #0d1f44 0%, #1d428a 60%, #8e1129 100%)',
    accent: '#ffffff',
    bigStat: '11-4',
    statLabel: 'Winter Showcase · 116-121 vs. Greensboro',
    venue: 'Frontwave Arena',
  },
  'graphic-usd': {
    bg: 'linear-gradient(135deg, #001f3d 0%, #003b70 60%, #1e5f96 100%)',
    accent: '#75b2dd',
    bigStat: '9-3',
    statLabel: 'T-1st WCC Pre-Conf. · Coach JR Blount',
    venue: 'Jenny Craig Pavilion',
  },
  'graphic-usd-fb': {
    bg: 'linear-gradient(135deg, #001c38 0%, #003b70 55%, #164f87 100%)',
    accent: '#75b2dd',
    bigStat: '6-5',
    statLabel: '5-3 PFL · Dom Nankil 2,717 Yds, 17 TD',
    venue: 'Torero Stadium',
  },
  'graphic-ucsd': {
    bg: 'linear-gradient(135deg, #0c1729 0%, #182b49 65%, #274472 100%)',
    accent: '#ffcd00',
    bigStat: '79.5',
    statLabel: 'PPG · 5-6 Overall · Coach Clint Allard',
    venue: 'LionTree Arena',
  },
  'graphic-ucsd-wbb': {
    bg: 'linear-gradient(135deg, #0c1729 0%, #182b49 60%, #1e4273 100%)',
    accent: '#ffcd00',
    bigStat: '8-3',
    statLabel: '1st Big West (2-0) · 59-61 vs. La Salle',
    venue: 'FDU Classic (NJ)',
  },
  'graphic-sdsu-wbb': {
    bg: 'linear-gradient(135deg, #161618 0%, #63101d 55%, #a6192e 100%)',
    accent: '#ffffff',
    bigStat: '6-6',
    statLabel: 'Aztecs WBB (Pac-12) · Sun. vs. IU Indy',
    venue: 'West Palm Beach',
  },
  'graphic-usd-wbb': {
    bg: 'linear-gradient(135deg, #001f3d 0%, #003b70 60%, #1e5f96 100%)',
    accent: '#75b2dd',
    bigStat: '66-54 W',
    statLabel: '8-5 Overall · Kylie Ray 20P / 12R / 5A',
    venue: 'Logan, UT',
  },
  'graphic-sd-bowls': {
    bg: 'linear-gradient(135deg, #1b1214 0%, #7a1220 52%, #b0182b 100%)',
    accent: '#f5c542',
    bigStat: 'DEC 23 & 28',
    statLabel: 'Poinsettia Bowl & Holiday Bowl · The CW',
    venue: 'Snapdragon Stadium',
  },
  'graphic-strike-force': {
    bg: 'linear-gradient(135deg, #0b162a 0%, #15315b 55%, #1e4b8c 100%)',
    accent: '#fdb927',
    bigStat: '14-4',
    statLabel: '#1 IFL West Seed · Western Conf. Finalist',
    venue: 'Frontwave Arena',
  },
  'graphic-rebellion': {
    bg: 'linear-gradient(135deg, #171219 0%, #581c2b 55%, #991b1b 100%)',
    accent: '#f59e0b',
    bigStat: '7-2',
    statLabel: '1st WNFC Pacific · IX Cup Championship Run',
    venue: 'Wilson Stadium',
  },
  'graphic-juco-fb': {
    bg: 'linear-gradient(135deg, #180c12 0%, #6b1126 55%, #0b2d52 100%)',
    accent: '#ffc72c',
    bigStat: '10-3 & 9-3',
    statLabel: 'Southwestern SoCal Finalists · Mesa Semifinals',
    venue: 'DeVore / Merrill Douglas',
  },
  'graphic-juco-mbb': {
    bg: 'linear-gradient(135deg, #0d1b35 0%, #17376b 55%, #0e4a6f 100%)',
    accent: '#38bdf8',
    bigStat: '10-1 & 10-2',
    statLabel: 'Miramar Jets & SD City Knights Pace PCAC',
    venue: 'Hourglass / Harry West',
  },
  'nat-nfl-bills': {
    bg: 'linear-gradient(135deg, #001947 0%, #00338d 58%, #9d1227 100%)',
    accent: '#ffffff',
    bigStat: '34-28',
    statLabel: 'Bills 12-2 · AFC East Champs · Allen 4 TD',
    venue: 'Highmark Stadium',
    logoCode: 'BUF',
  },
  'nat-nfl-seahawks': {
    bg: 'linear-gradient(135deg, #001428 0%, #002244 60%, #2d6a2e 100%)',
    accent: '#69be28',
    bigStat: '25-17',
    statLabel: 'Seahawks 9-5 · JSN 14th Receiving TD',
    venue: 'Philadelphia, PA',
    logoCode: 'SEA',
  },
  'nat-cfp-playoff': {
    bg: 'linear-gradient(135deg, #3c1800 0%, #bf5700 55%, #1c1008 100%)',
    accent: '#ffffff',
    bigStat: '44-18',
    statLabel: 'CFP Round 1 · Texas, Miami, Iowa & BYU Advance',
    venue: 'CFP Quarterfinals',
    logoCode: 'TEX',
  },
  'nat-nba-lakers': {
    bg: 'linear-gradient(135deg, #250f3d 0%, #552583 60%, #1a0d2e 100%)',
    accent: '#fdb927',
    bigStat: '22-6',
    statLabel: 'Lakers Top Nuggets 114-106 on Road',
    venue: 'Ball Arena',
    logoCode: 'LAL',
  },
  'nat-nhl-oilers': {
    bg: 'linear-gradient(135deg, #03152e 0%, #041e42 58%, #a63400 100%)',
    accent: '#ff4c00',
    bigStat: '3-2 OT',
    statLabel: 'McDavid OT Winner · Celebrini 12-Game Streak',
    venue: 'Salt Lake City',
    logoCode: 'EDM',
  },
  'nat-mlb-brewers': {
    bg: 'linear-gradient(135deg, #0a1830 0%, #12284b 58%, #1e3b68 100%)',
    accent: '#ffc52f',
    bigStat: '4-1 WS',
    statLabel: 'Brewers Champs · MLB Lockout Freezes Deals',
    venue: 'MLB Offseason',
    logoCode: 'MIL',
  },
  'nat-wnba-valkyries': {
    bg: 'linear-gradient(135deg, #1b1026 0%, #4b2d69 58%, #151019 100%)',
    accent: '#b896d4',
    bigStat: '68-63',
    statLabel: 'Valkyries 2026 Champs · Gabby Williams MVP',
    venue: 'Chase Center',
    logoCode: 'GSV',
  },
  'nat-epl-liverpool': {
    bg: 'linear-gradient(135deg, #420611 0%, #990c24 58%, #c8102e 100%)',
    accent: '#f6eb61',
    bigStat: '2-1 FT',
    statLabel: 'Gakpo Brace (37’, 83’) Beats Spurs',
    venue: 'Anfield',
    logoCode: 'LIV',
  },
};

export function EditorialVisual({
  article,
  team,
  aspectClass = 'aspect-[16/9]',
  compact = false,
}: EditorialVisualProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  const meta = GRAPHIC_META[article.visualKey] ?? {
    bg: `linear-gradient(135deg, ${team?.primaryColor ?? '#1f2328'} 0%, #111315 100%)`,
    accent: team?.secondaryColor ?? '#cc0000',
    bigStat: team?.record ?? 'SD',
    statLabel: team?.standing ?? 'San Diego Sports',
    venue: team?.venueName ?? 'San Diego, CA',
  };

  const logoSrc = getTeamLogoSrc(team?.id, meta.logoCode, article.league);

  const isLeadHero = article.isLead && !compact;

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden flex flex-col justify-between text-white ${
        compact ? 'p-3' : isLeadHero ? 'p-6 sm:p-8' : 'p-5'
      }`}
      style={{ background: meta.bg }}
      role="img"
      aria-label={article.imageAlt}
    >
      <svg
        viewBox="0 0 400 220"
        className="absolute inset-0 w-full h-full opacity-[0.14] pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <circle cx="340" cy="110" r="96" stroke={meta.accent} strokeWidth="2" />
        <circle cx="340" cy="110" r="58" stroke={meta.accent} strokeWidth="1.5" />
        <line x1="0" y1="184" x2="400" y2="184" stroke={meta.accent} strokeWidth="1" />
        <line x1="252" y1="0" x2="252" y2="220" stroke={meta.accent} strokeWidth="1" />
      </svg>

      {logoSrc && !logoFailed && !compact && (
        <div
          className={`absolute z-10 flex items-center justify-center rounded-2xl bg-white shadow-xl ring-1 ring-black/15 transition-transform duration-300 group-hover:scale-[1.04] ${
            isLeadHero
              ? 'right-5 sm:right-10 top-[54%] sm:top-1/2 -translate-y-1/2 w-20 h-20 sm:w-40 sm:h-40 p-2.5 sm:p-4'
              : 'right-4 sm:right-5 top-[54%] sm:top-1/2 -translate-y-1/2 w-14 h-14 sm:w-20 sm:h-20 p-1.5 sm:p-2'
          }`}
        >
          <img
            src={logoSrc}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            className="w-full h-full object-contain"
          />
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-medium tracking-wide text-white/85">
        <span className="truncate">{team?.shortName ?? article.league}</span>
        {!compact && <span className="shrink-0 text-white/70">{meta.venue}</span>}
      </div>

      <div className={`relative z-10 ${logoSrc && !logoFailed && !compact ? (isLeadHero ? 'max-w-[60%]' : 'max-w-[66%]') : ''}`}>
        <div
          className={`font-display font-extrabold italic leading-none tabular-nums ${
            compact ? 'text-2xl' : isLeadHero ? 'text-5xl sm:text-7xl' : 'text-4xl sm:text-5xl'
          }`}
          style={{ color: meta.accent }}
        >
          {meta.bigStat}
        </div>
        {!compact && (
          <div className={`mt-1.5 font-medium text-white/95 tracking-tight ${isLeadHero ? 'text-sm sm:text-base' : 'text-xs'}`}>
            {meta.statLabel}
          </div>
        )}
      </div>
    </div>
  );
}
