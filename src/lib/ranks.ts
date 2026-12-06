export interface RankTier {
  index: number;
  name: string;
  subtitle: string;
  accentColor: string;
  badgeBg: string;
  ringColor: string;
  eloHint: string;
}

export const RANK_TIERS: RankTier[] = [
  {
    index: 0,
    name: 'Pemula',
    subtitle: 'Langkah Pertama di Papan',
    accentColor: 'text-slate-300',
    badgeBg: 'bg-slate-800/80',
    ringColor: 'border-slate-600',
    eloHint: '~800',
  },
  {
    index: 1,
    name: 'Pelajar',
    subtitle: 'Mengenal Pembukaan & Pertahanan',
    accentColor: 'text-emerald-300',
    badgeBg: 'bg-emerald-950/60',
    ringColor: 'border-emerald-700/60',
    eloHint: '~1000',
  },
  {
    index: 2,
    name: 'Petarung',
    subtitle: 'Siap Duel di Papan Tengah',
    accentColor: 'text-sky-300',
    badgeBg: 'bg-sky-950/60',
    ringColor: 'border-sky-700/60',
    eloHint: '~1200',
  },
  {
    index: 3,
    name: 'Ahli Taktik',
    subtitle: 'Menguasai Garpuan & Pinning',
    accentColor: 'text-indigo-300',
    badgeBg: 'bg-indigo-950/60',
    ringColor: 'border-indigo-700/60',
    eloHint: '~1400',
  },
  {
    index: 4,
    name: 'Master Muda',
    subtitle: 'Tajam di Babak Akhir',
    accentColor: 'text-violet-300',
    badgeBg: 'bg-violet-950/60',
    ringColor: 'border-violet-700/60',
    eloHint: '~1600',
  },
  {
    index: 5,
    name: 'Grandmaster',
    subtitle: 'Strategi Berlapis & Presisi',
    accentColor: 'text-orange-300',
    badgeBg: 'bg-orange-950/60',
    ringColor: 'border-orange-700/60',
    eloHint: '~1800',
  },
  {
    index: 6,
    name: 'Legenda',
    subtitle: 'Ditakuti di Arena Global',
    accentColor: 'text-rose-300',
    badgeBg: 'bg-rose-950/60',
    ringColor: 'border-rose-700/60',
    eloHint: '~2000',
  },
  {
    index: 7,
    name: 'Good Sepuh',
    subtitle: 'Takhta Tertinggi Papan Catur',
    accentColor: 'text-amber-300',
    badgeBg: 'bg-amber-950/70',
    ringColor: 'border-amber-500/70',
    eloHint: '2200+',
  },
];

export const STARS_PER_RANK = 10;
export const MAX_RANK_INDEX = RANK_TIERS.length - 1;

export function getRankTier(index: number): RankTier {
  const clamped = Math.max(0, Math.min(MAX_RANK_INDEX, index));
  return RANK_TIERS[clamped];
}

export type MatchResultType = 'win' | 'loss' | 'draw';
export type MatchEndReason = 'checkmate' | 'resign' | 'timeout' | 'stalemate' | 'draw';

export interface RankProgressionOutcome {
  starDelta: number;
  rankBefore: number;
  starsBefore: number;
  rankAfter: number;
  starsAfter: number;
  promoted: boolean;
  demoted: boolean;
}

export function calculateMatchProgression(
  currentRankIndex: number,
  currentStars: number,
  result: MatchResultType,
  reason: MatchEndReason,
  totalMoves: number,
): RankProgressionOutcome {
  let starDelta = 0;
  if (result === 'win') {
    // 3 or 4 stars per win
    if (reason === 'checkmate' || totalMoves <= 32) {
      starDelta = 4;
    } else {
      starDelta = Math.random() < 0.55 ? 4 : 3;
    }
  } else if (result === 'loss') {
    // -2 or -3 stars per loss
    if (reason === 'checkmate' || reason === 'timeout') {
      starDelta = -3;
    } else {
      starDelta = Math.random() < 0.5 ? -2 : -3;
    }
  } else {
    starDelta = 1;
  }

  let newRank = currentRankIndex;
  let newStars = currentStars + starDelta;
  let promoted = false;
  let demoted = false;

  if (newStars >= STARS_PER_RANK) {
    if (newRank < MAX_RANK_INDEX) {
      newRank += 1;
      newStars -= STARS_PER_RANK;
      promoted = true;
    } else {
      // Already Good Sepuh: keep stacking stars up to cap 999
      newStars = Math.min(999, newStars);
    }
  } else if (newStars < 0) {
    if (newRank > 0) {
      newRank -= 1;
      newStars = STARS_PER_RANK + newStars;
      demoted = true;
    } else {
      newStars = 0;
    }
  }

  return {
    starDelta,
    rankBefore: currentRankIndex,
    starsBefore: currentStars,
    rankAfter: newRank,
    starsAfter: newStars,
    promoted,
    demoted,
  };
}
