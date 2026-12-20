import { Instagram, Search } from 'lucide-react';
import type { NavTab } from '../types';

interface TopNavProps {
  activeTab: NavTab | null;
  onSelectTab: (tab: NavTab) => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'scores', label: 'Scores' },
  { id: 'teams', label: 'Teams' },
  { id: 'standings', label: 'Standings' },
  { id: 'schedule', label: 'Schedule' },
];

export function TopNav({ activeTab, onSelectTab, onOpenSearch }: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#2b2c2d] text-white border-b border-black/30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-[52px] flex items-center justify-between gap-4 md:gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="espn-wordmark text-[24px] leading-none text-white whitespace-nowrap shrink-0 cursor-pointer flex items-baseline gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#cc0000] rounded px-1 py-0.5"
        >
          <span className="text-[#ff2d20]">THE SPORTS</span>
          <span className="text-white">ROUTE</span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-2 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full px-3 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 ${
                  isActive ? 'text-white' : 'text-[#c9cccf] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#cc0000]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="https://www.instagram.com/thesportsroute/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow The Sports Route on Instagram"
            title="@thesportsroute on Instagram"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[#c9cccf] hover:text-white hover:bg-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Instagram className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">Instagram</span>
          </a>
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-md bg-[#cc0000] hover:bg-[#b00000] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Search The Sports Route"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center border-t border-white/10 bg-[#232425] px-1"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex-1 py-2.5 text-[12px] font-semibold whitespace-nowrap text-center transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-[#c9cccf]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  className="absolute bottom-0 left-2 right-2 h-[2.5px] bg-[#cc0000]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
