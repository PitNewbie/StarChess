import React, { useEffect, useState } from 'react';
import { Globe, Loader2, Swords, X } from 'lucide-react';
import type { UserProfile } from '../lib/firebase';
import { getCountryFlag, type MatchedOpponent } from '../lib/opponents';
import { getRankTier } from '../lib/ranks';
import { chessAudio } from '../lib/chessAudio';

interface MatchmakingViewProps {
  profile: UserProfile;
  opponent: MatchedOpponent;
  onCancel: () => void;
  onMatchReady: () => void;
}

export const MatchmakingView: React.FC<MatchmakingViewProps> = ({
  profile,
  opponent,
  onCancel,
  onMatchReady,
}) => {
  const [phase, setPhase] = useState<'searching' | 'found'>('searching');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [statusLine, setStatusLine] = useState('Menghubungi ruang antrean global...');

  const playerTier = getRankTier(profile.rankIndex);
  const oppTier = getRankTier(opponent.rankIndex);

  useEffect(() => {
    // Variable realistic queue delay: sometimes fast (1.8s-3.1s), sometimes longer (4.6s-8.4s)
    const isFastMatch = Math.random() < 0.42;
    const waitMs = isFastMatch
      ? 1800 + Math.floor(Math.random() * 1400)
      : 4600 + Math.floor(Math.random() * 3800);

    const statusTimer = window.setTimeout(() => {
      setStatusLine('Menyesuaikan lawan dengan rank dan bintang sepadan...');
    }, 1500);

    const statusTimer2 = window.setTimeout(() => {
      setStatusLine('Memeriksa koneksi pemain di kawasan global...');
    }, 3600);

    const elapsedTimer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    const foundTimer = window.setTimeout(() => {
      setPhase('found');
      chessAudio.playMatchFound();
    }, waitMs);

    return () => {
      window.clearTimeout(statusTimer);
      window.clearTimeout(statusTimer2);
      window.clearInterval(elapsedTimer);
      window.clearTimeout(foundTimer);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'found') return;
    if (countdown <= 0) {
      onMatchReady();
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 750);
    return () => window.clearTimeout(timer);
  }, [phase, countdown, onMatchReady]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0F1419] flex items-center justify-center px-4 py-10">
      <div className="max-w-2xl w-full bg-[#1B222C] border border-white/10 rounded-2xl p-8 sm:p-10 space-y-8 shadow-2xl">
        {phase === 'searching' ? (
          <div className="space-y-8 text-center">
            <div className="mx-auto w-20 h-20 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center relative">
              <Globe className="w-9 h-9 text-amber-400 animate-spin" style={{ animationDuration: '9s' }} />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Mencari Lawan Matchmaking
              </h1>
              <p className="text-sm text-slate-400">
                {statusLine}
              </p>
            </div>

            <div className="py-5 px-6 bg-[#131920] border border-white/10 rounded-xl flex items-center justify-between gap-4 text-left">
              <div className="min-w-0">
                <p className="text-xs text-slate-400">Pemain</p>
                <p className="text-base font-semibold text-white truncate">
                  {getCountryFlag(profile.countryCode)} {profile.nickname}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {playerTier.name} · {profile.stars}/10 Bintang
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-slate-400">Waktu Antre</p>
                <p className="text-xl font-bold font-mono-tabular text-amber-400">
                  {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                  {String(elapsedSec % 60).padStart(2, '0')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={onCancel}
                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Batalkan Pencarian</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold text-emerald-400">
                Lawan Ditemukan
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Siap Memasuki Papan Pertandingan
              </h1>
              <p className="text-sm text-slate-400">
                Anda bermain sebagai{' '}
                <span className="text-white font-semibold">
                  {opponent.playerColor === 'w' ? 'Bidak Putih (Jalan Pertama)' : 'Bidak Hitam'}
                </span>
              </p>
            </div>

            {/* VS Match Card */}
            <div className="grid grid-cols-1 sm:grid-cols-11 gap-4 items-center">
              <div className="sm:col-span-5 p-5 bg-[#131920] border border-white/10 rounded-xl space-y-2">
                <p className="text-xs text-slate-400">
                  {opponent.playerColor === 'w' ? 'Putih' : 'Hitam'} · Anda
                </p>
                <p className="text-lg font-bold text-white truncate">
                  {getCountryFlag(profile.countryCode)} {profile.nickname}
                </p>
                <p className={`text-xs font-medium ${playerTier.accentColor}`}>
                  {playerTier.name} · {profile.stars}/10 Bintang
                </p>
              </div>

              <div className="sm:col-span-1 flex items-center justify-center">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
                  <Swords className="w-5 h-5" />
                </div>
              </div>

              <div className="sm:col-span-5 p-5 bg-[#131920] border border-amber-500/30 rounded-xl space-y-2">
                <p className="text-xs text-slate-400">
                  {opponent.playerColor === 'w' ? 'Hitam' : 'Putih'} · {opponent.countryName}
                </p>
                <p className="text-lg font-bold text-white truncate">
                  {opponent.flag} {opponent.name}
                </p>
                <p className={`text-xs font-medium ${oppTier.accentColor}`}>
                  {oppTier.name} · {opponent.stars}/10 Bintang
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5 text-sm text-amber-300 font-medium">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memulai permainan dalam {Math.max(1, countdown)}...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
