import React, { useEffect, useState } from 'react';
import { Crown, Edit3, History, LogOut, Save, Star, Swords } from 'lucide-react';
import {
  fetchMatchHistory,
  logoutPlayer,
  updateUserProfileDetails,
  type MatchRecord,
  type UserProfile,
} from '../lib/firebase';
import { COUNTRIES, getCountryFlag } from '../lib/opponents';
import { getRankTier, MAX_RANK_INDEX, RANK_TIERS, STARS_PER_RANK } from '../lib/ranks';

interface ProfileViewProps {
  profile: UserProfile;
  onProfileUpdated: (profile: UserProfile) => void;
  onStartMatchmaking: () => void;
}

const REASON_LABELS: Record<string, string> = {
  checkmate: 'Skakmat',
  resign: 'Suren / Menyerah',
  timeout: 'Waktu Habis',
  stalemate: 'Pat (Stalemate)',
  draw: 'Remis',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onProfileUpdated,
  onStartMatchmaking,
}) => {
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loadingMatches, setLoadingMatches] = useState<boolean>(true);
  const [editing, setEditing] = useState<boolean>(false);
  const [nickname, setNickname] = useState<string>(profile.nickname);
  const [countryCode, setCountryCode] = useState<string>(profile.countryCode);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);
  const [editError, setEditError] = useState<string>('');

  const tier = getRankTier(profile.rankIndex);
  const isMaxRank = profile.rankIndex >= MAX_RANK_INDEX;
  const totalGames = profile.wins + profile.losses + profile.draws;
  const winRate = totalGames > 0 ? Math.round((profile.wins / totalGames) * 100) : 0;

  useEffect(() => {
    let active = true;
    setLoadingMatches(true);
    fetchMatchHistory(profile.uid)
      .then((list) => {
        if (active) setMatches(list);
      })
      .catch((err) => {
        console.error('Error loading match history:', err);
      })
      .finally(() => {
        if (active) setLoadingMatches(false);
      });
    return () => {
      active = false;
    };
  }, [profile.uid, totalGames]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setEditError('Nickname minimal 2 karakter.');
      return;
    }
    setSavingEdit(true);
    setEditError('');
    try {
      const selectedCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];
      await updateUserProfileDetails(
        profile.uid,
        trimmed,
        selectedCountry.code,
        selectedCountry.name,
      );
      onProfileUpdated({
        ...profile,
        nickname: trimmed,
        countryCode: selectedCountry.code,
        countryName: selectedCountry.name,
      });
      setEditing(false);
    } catch {
      setEditError('Gagal memperbarui profil. Gunakan huruf atau angka standar.');
    } finally {
      setSavingEdit(false);
    }
  };

  const formatDate = (m: MatchRecord) => {
    const ms = m.createdAt?.toMillis?.();
    if (!ms) return 'Baru saja';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Profile Header */}
      <section className="bg-[#1B222C] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <img
              src={
                isMaxRank
                  ? '/src/assets/images/rank_emblem_sepuh_1796558196503.jpg'
                  : '/src/assets/images/avatar_chess_master_1796558196283.jpg'
              }
              alt={profile.nickname}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>Profil Pemain</span>
                <span aria-hidden="true">·</span>
                <span>{profile.countryName}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">
                {getCountryFlag(profile.countryCode)} {profile.nickname}
              </h1>
              <div className="flex items-center gap-3 text-sm">
                <span className={`font-bold flex items-center gap-1.5 ${tier.accentColor}`}>
                  <Crown className="w-4 h-4" />
                  <span>{tier.name}</span>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-tabular text-amber-400 font-semibold flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span>
                    {isMaxRank ? `${profile.stars} Bintang` : `${profile.stars} / ${STARS_PER_RANK} Bintang`}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" />
              <span>{editing ? 'Tutup Edit' : 'Ubah Nama / Negara'}</span>
            </button>

            <button
              type="button"
              onClick={onStartMatchmaking}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-4 h-4" />
              <span>Main Ranked</span>
            </button>

            <button
              type="button"
              onClick={() => logoutPlayer()}
              className="px-4 py-2.5 bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/35 text-rose-200 text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Inline Profile Editor */}
        {editing && (
          <form
            onSubmit={handleSaveEdit}
            className="p-5 bg-[#131920] border border-white/10 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <div className="md:col-span-5 space-y-1.5">
              <label htmlFor="edit-nick" className="block text-xs font-medium text-slate-300">
                Nama Panggilan Baru
              </label>
              <input
                id="edit-nick"
                type="text"
                required
                minLength={2}
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#0F1419] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="md:col-span-5 space-y-1.5">
              <label htmlFor="edit-country" className="block text-xs font-medium text-slate-300">
                Bendera Negara
              </label>
              <select
                id="edit-country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#0F1419] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={savingEdit}
                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingEdit ? 'Menyimpan...' : 'Simpan'}</span>
              </button>
            </div>

            {editError && (
              <p className="md:col-span-12 text-xs text-rose-400">{editError}</p>
            )}
          </form>
        )}

        {/* Career Stat Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/10">
          <div>
            <p className="text-xs text-slate-400">Total Tanding</p>
            <p className="text-2xl font-bold font-mono-tabular text-white mt-0.5">{totalGames}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Menang</p>
            <p className="text-2xl font-bold font-mono-tabular text-emerald-400 mt-0.5">{profile.wins}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Kalah / Seri</p>
            <p className="text-2xl font-bold font-mono-tabular text-rose-400 mt-0.5">
              {profile.losses} <span className="text-slate-500 text-base">/ {profile.draws}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Rasio Kemenangan</p>
            <p className="text-2xl font-bold font-mono-tabular text-amber-400 mt-0.5">{winRate}%</p>
          </div>
        </div>
      </section>

      {/* Rank Ladder Full Breakdown */}
      <section id="rank-ladder" className="bg-[#1B222C] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Jenjang Rank (Pemula → Good Sepuh)</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Kumpulkan 10 bintang di setiap tingkatan untuk naik rank.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {RANK_TIERS.map((r) => {
            const active = r.index === profile.rankIndex;
            const passed = r.index < profile.rankIndex;
            return (
              <div
                key={r.index}
                className={`p-4 rounded-xl border space-y-2 ${
                  active
                    ? 'bg-amber-500/10 border-amber-400/60'
                    : passed
                      ? 'bg-[#131920] border-emerald-500/30'
                      : 'bg-[#131920] border-white/10 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono-tabular">
                  <span className="text-slate-400">Tier {r.index + 1}</span>
                  {active && (
                    <span className="text-amber-300 font-semibold">
                      {profile.stars}/{STARS_PER_RANK} ★
                    </span>
                  )}
                  {passed && <span className="text-emerald-400 font-semibold">Terlewati</span>}
                </div>
                <h3 className={`text-base font-bold ${r.accentColor}`}>{r.name}</h3>
                <p className="text-xs text-slate-400">{r.subtitle}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Match History Table */}
      <section id="riwayat" className="bg-[#1B222C] border border-white/10 rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold text-white">Riwayat Pertandingan</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {matches.length} Laga Terakhir
          </span>
        </div>

        {loadingMatches ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Memuat riwayat pertandingan...
          </div>
        ) : matches.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-400">
              Belum ada pertandingan yang tercatat di akunmu.
            </p>
            <button
              type="button"
              onClick={onStartMatchmaking}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Mulai Pertandingan Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400 bg-[#131920]">
                  <th className="py-3.5 px-5 font-medium">Lawan</th>
                  <th className="py-3.5 px-4 font-medium">Warna</th>
                  <th className="py-3.5 px-4 font-medium">Hasil</th>
                  <th className="py-3.5 px-4 font-medium">Bintang</th>
                  <th className="py-3.5 px-4 font-medium">Langkah</th>
                  <th className="py-3.5 px-5 font-medium text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {matches.map((m) => {
                  const oppRank = getRankTier(m.opponentRankIndex);
                  return (
                    <tr key={m.matchId} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-white">
                          {getCountryFlag(m.opponentCountryCode)} {m.opponentName}
                        </p>
                        <p className="text-xs text-slate-400">
                          {oppRank.name} · {m.opponentCountryName}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">
                        {m.playerColor === 'w' ? 'Putih' : 'Hitam'}
                      </td>
                      <td className="py-3.5 px-4">
                        <p
                          className={`font-bold text-xs ${
                            m.result === 'win'
                              ? 'text-emerald-400'
                              : m.result === 'loss'
                                ? 'text-rose-400'
                                : 'text-amber-300'
                          }`}
                        >
                          {m.result === 'win' ? 'Menang' : m.result === 'loss' ? 'Kalah' : 'Seri'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {REASON_LABELS[m.reason] || m.reason}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular font-bold">
                        <span
                          className={
                            m.starDelta > 0
                              ? 'text-amber-400'
                              : m.starDelta < 0
                                ? 'text-rose-400'
                                : 'text-slate-300'
                          }
                        >
                          {m.starDelta > 0 ? `+${m.starDelta} ★` : `${m.starDelta} ★`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-300">
                        {m.totalMoves}
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs text-slate-400 font-mono-tabular whitespace-nowrap">
                        {formatDate(m)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
};
