import React from 'react';
import { Crown, Globe, History, Shield, Star, Swords, Trophy, UserCheck } from 'lucide-react';
import type { UserProfile } from '../lib/firebase';
import { getCountryFlag } from '../lib/opponents';
import { getRankTier, MAX_RANK_INDEX, RANK_TIERS, STARS_PER_RANK } from '../lib/ranks';

interface HomeViewProps {
  profile: UserProfile;
  onStartMatchmaking: () => void;
  onOpenProfile: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  onStartMatchmaking,
  onOpenProfile,
}) => {
  const tier = getRankTier(profile.rankIndex);
  const totalGames = profile.wins + profile.losses + profile.draws;
  const winRate = totalGames > 0 ? Math.round((profile.wins / totalGames) * 100) : 0;
  const isMaxRank = profile.rankIndex >= MAX_RANK_INDEX;
  const starPercent = isMaxRank
    ? 100
    : Math.min(100, Math.round((profile.stars / STARS_PER_RANK) * 100));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main Arena Card */}
        <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/10 min-h-[380px] flex flex-col justify-between p-7 sm:p-9 bg-[#161D25]">
          <img
            src="/src/assets/images/hero_chess_arena_1796558196392.jpg"
            alt="Meja catur turnamen dengan pencahayaan hangat"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1419]/95 via-[#0F1419]/80 to-[#0F1419]/45" />

          <div className="relative z-10 flex items-center gap-2 text-xs font-medium text-amber-300">
            <span>Matchmaking Ranked 10+0</span>
            <span aria-hidden="true">·</span>
            <span>Pemain Global</span>
            <span aria-hidden="true">·</span>
            <span>Stockfish 19 Adaptif</span>
          </div>

          <div className="relative z-10 space-y-5 max-w-xl my-6">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.12]">
              Siap Adu Strategi di Papan Catur Dunia?
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Tekan tombol cari pemain untuk masuk antrean matchmaking. Hadapi lawan acak dari berbagai negara, kumpulkan 10 bintang per rank, dan kejar takhta tertinggi{' '}
              <span className="text-amber-300 font-semibold">Good Sepuh</span>.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartMatchmaking}
              className="px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base rounded-xl transition-colors flex items-center gap-2.5 shadow-lg shadow-amber-500/15 cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-5 h-5" />
              <span>Cari Pemain</span>
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-5 py-3.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <History className="w-4 h-4" />
              <span>Riwayat & Profil</span>
            </button>
          </div>
        </div>

        {/* Player Status Panel */}
        <div className="lg:col-span-5 bg-[#1B222C] border border-white/10 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={
                  isMaxRank
                    ? '/src/assets/images/rank_emblem_sepuh_1796558196503.jpg'
                    : '/src/assets/images/avatar_chess_master_1796558196283.jpg'
                }
                alt={`Avatar ${profile.nickname}`}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs text-slate-400">Kartu Pemain</p>
                <h2 className="text-xl font-bold text-white truncate">
                  {getCountryFlag(profile.countryCode)} {profile.nickname}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {profile.countryName} · {totalGames} Pertandingan
                </p>
              </div>
            </div>
          </div>

          {/* Rank & Star Progress */}
          <div className="p-5 bg-[#131920] border border-white/10 rounded-xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Crown className={`w-5 h-5 ${tier.accentColor}`} />
                <div>
                  <p className={`text-base font-bold ${tier.accentColor}`}>{tier.name}</p>
                  <p className="text-xs text-slate-400">{tier.subtitle}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold font-mono-tabular text-amber-400 flex items-center justify-end gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{isMaxRank ? `${profile.stars}` : `${profile.stars}/${STARS_PER_RANK}`}</span>
                </p>
                <p className="text-xs text-slate-400">
                  {isMaxRank ? 'Rank Tertinggi' : 'Bintang Rank'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all duration-300"
                  style={{ width: `${starPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular">
                <span>Tier {profile.rankIndex + 1} / {RANK_TIERS.length}</span>
                <span>
                  {isMaxRank
                    ? 'Takhta Good Sepuh Tercapai'
                    : `Butuh ${STARS_PER_RANK - profile.stars} bintang lagi untuk naik rank`}
                </span>
              </div>
            </div>
          </div>

          {/* 3 Stat Metrics */}
          <div className="grid grid-cols-3 gap-3 pt-1 border-t border-white/10">
            <div className="pt-3">
              <p className="text-xs text-slate-400">Menang</p>
              <p className="text-2xl font-bold font-mono-tabular text-emerald-400 mt-0.5">
                {profile.wins}
              </p>
            </div>
            <div className="pt-3">
              <p className="text-xs text-slate-400">Kalah</p>
              <p className="text-2xl font-bold font-mono-tabular text-rose-400 mt-0.5">
                {profile.losses}
              </p>
            </div>
            <div className="pt-3">
              <p className="text-xs text-slate-400">Win Rate</p>
              <p className="text-2xl font-bold font-mono-tabular text-white mt-0.5">
                {winRate}%
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Arena Rules Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-[#1B222C] border border-white/10 rounded-xl space-y-2">
          <Globe className="w-5 h-5 text-amber-400" />
          <h3 className="text-sm font-bold text-white">Matchmaking Global</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Temukan lawan dari berbagai negara dengan nama, bendera, dan gaya berpikir layaknya pemain manusia.
          </p>
        </div>

        <div className="p-5 bg-[#1B222C] border border-white/10 rounded-xl space-y-2">
          <Trophy className="w-5 h-5 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">Hadiah 3–4 Bintang</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Setiap kemenangan memberi +3 hingga +4 bintang. Kumpulkan 10 bintang untuk promosi ke rank berikutnya.
          </p>
        </div>

        <div className="p-5 bg-[#1B222C] border border-white/10 rounded-xl space-y-2">
          <Shield className="w-5 h-5 text-rose-400" />
          <h3 className="text-sm font-bold text-white">Risiko 2–3 Bintang</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Kekalahan akibat skakmat atau suren mengurangi 2–3 bintang. Jaga tempo dan lindungi Rajamu.
          </p>
        </div>

        <div className="p-5 bg-[#1B222C] border border-white/10 rounded-xl space-y-2">
          <UserCheck className="w-5 h-5 text-sky-400" />
          <h3 className="text-sm font-bold text-white">Emote & Suren</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Kirim reaksi emoji langsung di tengah laga dan gunakan fitur Suren bila posisi sudah tak tertolong.
          </p>
        </div>
      </section>

      {/* Rank Ladder Strip */}
      <section className="bg-[#1B222C] border border-white/10 rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Tangga Rank Arena</h2>
            <p className="text-xs text-slate-400">
              Setiap tingkat membutuhkan 10 bintang sebelum naik ke jenjang berikutnya.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProfile}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Lihat Detail Profil →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {RANK_TIERS.map((r) => {
            const isCurrent = r.index === profile.rankIndex;
            const isPassed = r.index < profile.rankIndex;
            return (
              <div
                key={r.index}
                className={`p-3.5 rounded-xl border transition-colors space-y-1.5 ${
                  isCurrent
                    ? 'bg-amber-500/10 border-amber-400/60'
                    : isPassed
                      ? 'bg-[#131920] border-emerald-500/25'
                      : 'bg-[#131920] border-white/5 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono-tabular">
                  <span className="text-slate-400">#{r.index + 1}</span>
                  {isCurrent && <span className="text-amber-300 font-semibold">Aktif</span>}
                  {isPassed && <span className="text-emerald-400 font-semibold">Lulus</span>}
                </div>
                <p className={`text-sm font-bold truncate ${r.accentColor}`}>{r.name}</p>
                <p className="text-[11px] text-slate-400 font-mono-tabular">{r.eloHint} Elo</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
