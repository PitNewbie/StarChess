import React from 'react';

export type AppRoute = 'home' | 'matchmaking' | 'ingame' | 'profile';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onQuickPlay: () => void;
  isInGame: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onQuickPlay,
  isInGame,
}) => {
  return (
    <header className="border-b border-white/10 bg-[#131920]/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => !isInGame && onNavigate('home')}
          className="text-lg font-bold tracking-tight text-white font-display whitespace-nowrap shrink-0 cursor-pointer"
        >
          Catur Nusantara
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            type="button"
            disabled={isInGame}
            onClick={() => onNavigate('home')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              currentRoute === 'home'
                ? 'text-amber-400 underline underline-offset-8 decoration-2'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            disabled={isInGame}
            onClick={() => onNavigate('profile')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              currentRoute === 'profile'
                ? 'text-amber-400 underline underline-offset-8 decoration-2'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Profil
          </button>
          <button
            type="button"
            disabled={isInGame}
            onClick={() => {
              onNavigate('profile');
              window.setTimeout(() => document.getElementById('riwayat')?.scrollIntoView({ behavior: 'smooth' }), 60);
            }}
            className="text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Riwayat
          </button>
          <button
            type="button"
            disabled={isInGame}
            onClick={() => {
              onNavigate('profile');
              window.setTimeout(() => document.getElementById('rank-ladder')?.scrollIntoView({ behavior: 'smooth' }), 60);
            }}
            className="text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Daftar Rank
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {isInGame ? (
            <span className="text-xs font-medium text-amber-300 whitespace-nowrap shrink-0">
              Pertandingan Berlangsung
            </span>
          ) : (
            <button
              type="button"
              onClick={onQuickPlay}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cari Pemain
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
