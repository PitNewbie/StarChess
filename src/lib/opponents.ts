export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { code: 'SG', name: 'Singapura', flag: '🇸🇬' },
  { code: 'PH', name: 'Filipina', flag: '🇵🇭' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'JP', name: 'Jepang', flag: '🇯🇵' },
  { code: 'KR', name: 'Korea Selatan', flag: '🇰🇷' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'RU', name: 'Rusia', flag: '🇷🇺' },
  { code: 'DE', name: 'Jerman', flag: '🇩🇪' },
  { code: 'NO', name: 'Norwegia', flag: '🇳🇴' },
  { code: 'FR', name: 'Prancis', flag: '🇫🇷' },
  { code: 'GB', name: 'Inggris', flag: '🇬🇧' },
  { code: 'US', name: 'Amerika Serikat', flag: '🇺🇸' },
  { code: 'BR', name: 'Brasil', flag: '🇧🇷' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  { code: 'ES', name: 'Spanyol', flag: '🇪🇸' },
  { code: 'TR', name: 'Turki', flag: '🇹🇷' },
  { code: 'EG', name: 'Mesir', flag: '🇪🇬' },
  { code: 'NL', name: 'Belanda', flag: '🇳🇱' },
  { code: 'PL', name: 'Polandia', flag: '🇵🇱' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
];

export function getCountryFlag(code: string): string {
  const found = COUNTRIES.find((c) => c.code === code.toUpperCase());
  if (found) return found.flag;
  return '🏳️';
}

export interface GlobalOpponentTemplate {
  name: string;
  countryCode: string;
  countryName: string;
  flag: string;
  avatarHue: string;
}

const OPPONENT_POOL: Omit<GlobalOpponentTemplate, 'avatarHue'>[] = [
  { name: 'RizkyPratama', countryCode: 'ID', countryName: 'Indonesia', flag: '🇮🇩' },
  { name: 'BudiSantoso99', countryCode: 'ID', countryName: 'Indonesia', flag: '🇮🇩' },
  { name: 'Aldi_Gambit', countryCode: 'ID', countryName: 'Indonesia', flag: '🇮🇩' },
  { name: 'NadiaKurnia', countryCode: 'ID', countryName: 'Indonesia', flag: '🇮🇩' },
  { name: 'Kenji_Takahashi', countryCode: 'JP', countryName: 'Jepang', flag: '🇯🇵' },
  { name: 'HarutoSato', countryCode: 'JP', countryName: 'Jepang', flag: '🇯🇵' },
  { name: 'Minho_Park', countryCode: 'KR', countryName: 'Korea Selatan', flag: '🇰🇷' },
  { name: 'Jisoo_Chess', countryCode: 'KR', countryName: 'Korea Selatan', flag: '🇰🇷' },
  { name: 'AaravSharma', countryCode: 'IN', countryName: 'India', flag: '🇮🇳' },
  { name: 'VikramAnand07', countryCode: 'IN', countryName: 'India', flag: '🇮🇳' },
  { name: 'DmitryVolkov', countryCode: 'RU', countryName: 'Rusia', flag: '🇷🇺' },
  { name: 'Artem_Karpov', countryCode: 'RU', countryName: 'Rusia', flag: '🇷🇺' },
  { name: 'Svetlana_M', countryCode: 'RU', countryName: 'Rusia', flag: '🇷🇺' },
  { name: 'LukasWeber', countryCode: 'DE', countryName: 'Jerman', flag: '🇩🇪' },
  { name: 'HenrikLarsen', countryCode: 'NO', countryName: 'Norwegia', flag: '🇳🇴' },
  { name: 'Soren_Nord', countryCode: 'NO', countryName: 'Norwegia', flag: '🇳🇴' },
  { name: 'LucasSilvaBR', countryCode: 'BR', countryName: 'Brasil', flag: '🇧🇷' },
  { name: 'Mateo_Rojas', countryCode: 'AR', countryName: 'Argentina', flag: '🇦🇷' },
  { name: 'ChloeDupont', countryCode: 'FR', countryName: 'Prancis', flag: '🇫🇷' },
  { name: 'LiamCarter_UK', countryCode: 'GB', countryName: 'Inggris', flag: '🇬🇧' },
  { name: 'NoahMiller94', countryCode: 'US', countryName: 'Amerika Serikat', flag: '🇺🇸' },
  { name: 'EmreYilmaz', countryCode: 'TR', countryName: 'Turki', flag: '🇹🇷' },
  { name: 'MarcoReyesPH', countryCode: 'PH', countryName: 'Filipina', flag: '🇵🇭' },
  { name: 'MinhNguyenVN', countryCode: 'VN', countryName: 'Vietnam', flag: '🇻🇳' },
  { name: 'AimanHakim', countryCode: 'MY', countryName: 'Malaysia', flag: '🇲🇾' },
  { name: 'OmarHassan', countryCode: 'EG', countryName: 'Mesir', flag: '🇪🇬' },
  { name: 'KacperNowak', countryCode: 'PL', countryName: 'Polandia', flag: '🇵🇱' },
  { name: 'DaanDeVries', countryCode: 'NL', countryName: 'Belanda', flag: '🇳🇱' },
  { name: 'JavierGomez', countryCode: 'ES', countryName: 'Spanyol', flag: '🇪🇸' },
];

const AVATAR_TONES = [
  'bg-amber-600/25 text-amber-300 border-amber-500/40',
  'bg-emerald-600/25 text-emerald-300 border-emerald-500/40',
  'bg-sky-600/25 text-sky-300 border-sky-500/40',
  'bg-rose-600/25 text-rose-300 border-rose-500/40',
  'bg-indigo-600/25 text-indigo-300 border-indigo-500/40',
];

export interface MatchedOpponent extends GlobalOpponentTemplate {
  rankIndex: number;
  stars: number;
  playerColor: 'w' | 'b';
}

export function generateMatchedOpponent(playerRankIndex: number): MatchedOpponent {
  const pick = OPPONENT_POOL[Math.floor(Math.random() * OPPONENT_POOL.length)];
  const hue = AVATAR_TONES[Math.floor(Math.random() * AVATAR_TONES.length)];
  const rankOffset = Math.random() < 0.65 ? 0 : Math.random() < 0.5 ? -1 : 1;
  const oppRank = Math.max(0, Math.min(7, playerRankIndex + rankOffset));
  const oppStars = Math.floor(Math.random() * 10);
  const playerColor: 'w' | 'b' = Math.random() < 0.5 ? 'w' : 'b';

  return {
    ...pick,
    avatarHue: hue,
    rankIndex: oppRank,
    stars: oppStars,
    playerColor,
  };
}

export interface EmoteOption {
  id: string;
  emoji: string;
  label: string;
}

export const EMOTE_OPTIONS: EmoteOption[] = [
  { id: 'greet', emoji: '👋', label: 'Halo!' },
  { id: 'think', emoji: '🤔', label: 'Mikir dulu...' },
  { id: 'fire', emoji: '🔥', label: 'Mantap!' },
  { id: 'shock', emoji: '😱', label: 'Waduh!' },
  { id: 'laugh', emoji: '😂', label: 'Wkwk' },
  { id: 'cool', emoji: '😎', label: 'Santai' },
  { id: 'gg', emoji: '👏', label: 'GG!' },
];
