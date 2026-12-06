import React, { useState } from 'react';
import { Crown, ShieldCheck, Globe, ArrowRight, Loader2 } from 'lucide-react';
import { COUNTRIES } from '../lib/opponents';
import { createUserProfile, signInWithGoogle, type UserProfile } from '../lib/firebase';
import type { User } from 'firebase/auth';

interface AuthGateProps {
  firebaseUser: User | null;
  needsOnboarding: boolean;
  onProfileCreated: (profile: UserProfile) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  firebaseUser,
  needsOnboarding,
  onProfileCreated,
}) => {
  const [nickname, setNickname] = useState(
    firebaseUser?.displayName?.replace(/[^a-zA-Z0-9_ .-]/g, '').slice(0, 18) || '',
  );
  const [countryCode, setCountryCode] = useState('ID');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Jendela login ditutup. Silakan klik tombol masuk lagi.');
      } else {
        setErrorMsg('Gagal memproses login. Pastikan pop-up browser diizinkan.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Nama pemain minimal 2 karakter.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const selectedCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];
      const profile = await createUserProfile(
        firebaseUser.uid,
        trimmed,
        selectedCountry.code,
        selectedCountry.name,
      );
      onProfileCreated(profile);
    } catch {
      setErrorMsg('Gagal menyimpan profil pemain. Coba nama lain atau ulangi lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1419] text-[#F3F4F6] flex items-center justify-center px-4 py-10">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-[#161D25] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
        {/* Left Visual Showcase */}
        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[540px] flex flex-col justify-end p-8">
          <img
            src="/src/assets/images/hero_chess_arena_1796558196392.jpg"
            alt="Papan catur kayu klasik di ruang turnamen"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1419] via-[#0F1419]/65 to-[#0F1419]/25" />
          <div className="relative z-10 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
              <Crown className="w-4 h-4 shrink-0" />
              <span>Arena Matchmaking Catur</span>
              <span aria-hidden="true">·</span>
              <span>Pemula hingga Good Sepuh</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Catur Nusantara
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Tanding 1 lawan 1 bersama pemain dari berbagai negara dengan mesin catur Stockfish 19 yang beradaptasi layaknya manusia.
            </p>
          </div>
        </div>

        {/* Right Auth / Registration Panel */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-6 bg-[#1B222C]">
          {!needsOnboarding ? (
            <>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white">
                  Daftar atau Masuk Pemain
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Sebelum masuk ke arena matchmaking, setiap pemain wajib login terlebih dahulu agar rank, bintang, dan riwayat tanding tersimpan otomatis.
                </p>
              </div>

              <div className="space-y-3 py-2 border-y border-white/10 text-sm text-slate-300">
                <div className="flex items-center gap-3">
                  <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Matchmaking lawan acak lengkap dengan bendera negara</span>
                </div>
                <div className="flex items-center gap-3">
                  <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Naik rank dari Pemula sampai Good Sepuh (10 bintang/rank)</span>
                </div>
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Riwayat pertandingan tersimpan permanen di profil</span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3 px-5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses Masuk...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk / Daftar dengan Google</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </>
          ) : (
            <form onSubmit={handleCreateProfile} className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold text-white">
                  Buat Kartu Pemain Baru
                </h2>
                <p className="text-sm text-slate-400">
                  Pilih nama panggilan dan bendera negara yang akan tampil saat matchmaking.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="nickname-input" className="block text-xs font-medium text-slate-300">
                    Nama Panggilan (Nickname)
                  </label>
                  <input
                    id="nickname-input"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Contoh: RajaSkak99"
                    className="w-full px-3.5 py-2.5 bg-[#0F1419] border border-white/15 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <p className="text-xs text-slate-500">
                    Gunakan huruf, angka, spasi, titik, atau garis bawah (2–24 karakter).
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="country-select" className="block text-xs font-medium text-slate-300">
                    Asal Negara & Bendera
                  </label>
                  <select
                    id="country-select"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F1419] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyimpan Profil...</span>
                  </>
                ) : (
                  <>
                    <span>Mulai Masuk ke Arena</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
