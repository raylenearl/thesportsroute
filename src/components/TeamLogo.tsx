import type { TeamId } from '../types';

interface TeamLogoProps {
  teamId?: TeamId;
  code: string;
  color: string;
  accentColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<TeamLogoProps['size']>, string> = {
  xs: 'w-5 h-5 text-[8px]',
  sm: 'w-7 h-7 text-[9px]',
  md: 'w-9 h-9 text-[11px]',
  lg: 'w-12 h-12 text-xs',
  xl: 'w-16 h-16 text-sm',
};

export function TeamLogo({
  teamId,
  code,
  color,
  accentColor = '#ffffff',
  size = 'sm',
}: TeamLogoProps) {
  const display = code.length > 4 ? code.slice(0, 3) : code;
  const sizeCls = SIZE_CLASSES[size];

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
        return '#FFC72C';
      case 'mesa-fb':
      case 'mesa-mbb':
      case 'mesa-wbb':
        return '#38BDF8';
      case 'sdcc-mbb':
      case 'sdcc-wbb':
        return '#FFC72C';
      case 'miramar-mbb':
        return '#38BDF8';
      case 'grossmont-fb':
      case 'grossmont-mbb':
      case 'grossmont-wbb':
        return '#FFC72C';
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
