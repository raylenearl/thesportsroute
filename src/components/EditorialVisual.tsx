import { useState } from 'react';
import { ARTICLE_IMAGE_PATHS } from '../data/sdSportsData';
import type { Article, Team } from '../types';

interface EditorialVisualProps {
  article: Article;
  team?: Team;
  aspectClass?: string;
  priority?: boolean;
  compact?: boolean;
}

const GRAPHIC_META: Record<
  string,
  { bg: string; accent: string; bigStat: string; statLabel: string; venue: string }
> = {
  'graphic-sdsu-mbb': {
    bg: 'linear-gradient(135deg, #161618 0%, #5b0d19 52%, #a6192e 100%)',
    accent: '#ffffff',
    bigStat: '8-2',
    statLabel: 'Latrell Davis: 18.0 PPG · vs. #24 BYU Tonight',
    venue: 'Viejas Arena',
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
    bigStat: '1-0',
    statLabel: 'Home Opener Tonight vs. Oshawa',
    venue: 'Frontwave Arena',
  },
  'graphic-clippers': {
    bg: 'linear-gradient(135deg, #0d1f44 0%, #1d428a 60%, #8e1129 100%)',
    accent: '#ffffff',
    bigStat: '11-3',
    statLabel: 'Tip-Off West · Beat Rip City 136-109',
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
    bigStat: '8-2',
    statLabel: '1st Big West (2-0) · Won 6 Straight',
    venue: 'LionTree Arena',
  },
  'graphic-sdsu-wbb': {
    bg: 'linear-gradient(135deg, #161618 0%, #63101d 55%, #a6192e 100%)',
    accent: '#ffffff',
    bigStat: '6-6',
    statLabel: 'Aztecs WBB (Pac-12) · USD WBB 7-5 (WCC)',
    venue: 'Viejas / JCP',
  },
  'graphic-usd-wbb': {
    bg: 'linear-gradient(135deg, #001f3d 0%, #003b70 60%, #1e5f96 100%)',
    accent: '#75b2dd',
    bigStat: '7-5',
    statLabel: 'Kylie Ray: 17.5 PPG · 92.6% FT',
    venue: 'Jenny Craig Pavilion',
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
};

export function EditorialVisual({
  article,
  team,
  aspectClass = 'aspect-[16/9]',
  priority = false,
  compact = false,
}: EditorialVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = ARTICLE_IMAGE_PATHS[article.visualKey];

  if (src && !imgFailed) {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#1e2022]`}>
        <img
          src={src}
          alt={article.imageAlt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const meta = GRAPHIC_META[article.visualKey] ?? {
    bg: `linear-gradient(135deg, ${team?.primaryColor ?? '#1f2328'} 0%, #111315 100%)`,
    accent: team?.secondaryColor ?? '#cc0000',
    bigStat: team?.record ?? 'SD',
    statLabel: team?.standing ?? 'San Diego Sports',
    venue: team?.venueName ?? 'San Diego, CA',
  };

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden flex flex-col justify-between text-white ${compact ? 'p-3' : 'p-5'}`}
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
        <circle cx="340" cy="110" r="88" stroke={meta.accent} strokeWidth="2" />
        <circle cx="340" cy="110" r="52" stroke={meta.accent} strokeWidth="1.5" />
        <line x1="0" y1="180" x2="400" y2="180" stroke={meta.accent} strokeWidth="1" />
        <line x1="252" y1="0" x2="252" y2="220" stroke={meta.accent} strokeWidth="1" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-medium tracking-wide text-white/80">
        <span className="truncate">{team?.shortName ?? article.league}</span>
        {!compact && <span className="shrink-0 text-white/70">{meta.venue}</span>}
      </div>

      <div className="relative z-10">
        <div
          className={`font-display font-extrabold italic leading-none tabular-nums ${compact ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}
          style={{ color: meta.accent }}
        >
          {meta.bigStat}
        </div>
        {!compact && (
          <div className="mt-1.5 text-xs font-medium text-white/90 tracking-tight">
            {meta.statLabel}
          </div>
        )}
      </div>
    </div>
  );
}
