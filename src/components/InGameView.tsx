import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  AlertTriangle,
  ArrowLeft,
  Crown,
  Flag,
  Palette,
  RotateCcw,
  Star,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChessPieceSvg } from './ChessPieceSvg';
import { chessAudio } from '../lib/chessAudio';
import { recordMatchAndUpdateProfile, type UserProfile } from '../lib/firebase';
import { EMOTE_OPTIONS, getCountryFlag, type MatchedOpponent } from '../lib/opponents';
import {
  calculateMatchProgression,
  getRankTier,
  MAX_RANK_INDEX,
  STARS_PER_RANK,
  type MatchEndReason,
  type MatchResultType,
  type RankProgressionOutcome,
} from '../lib/ranks';
import { stockfishEngine } from '../lib/stockfishEngine';

interface InGameViewProps {
  profile: UserProfile;
  opponent: MatchedOpponent;
  onProfileUpdated: (nextProfile: UserProfile) => void;
  onPlayAgain: () => void;
  onExitHome: () => void;
}

interface PendingPromotion {
  from: Square;
  to: Square;
}

interface EmoteBubble {
  id: number;
  emoji: string;
  label: string;
}

interface GameSummary {
  result: MatchResultType;
  reason: MatchEndReason;
  headline: string;
  subline: string;
  progression: RankProgressionOutcome;
  totalMoves: number;
  durationSec: number;
}

const INITIAL_TIME_SEC = 600; // 10 minutes per side

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS_DESC = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const InGameView: React.FC<InGameViewProps> = ({
  profile,
  opponent,
  onProfileUpdated,
  onPlayAgain,
  onExitHome,
}) => {
  const playerColor: Color = opponent.playerColor;
  const botColor: Color = playerColor === 'w' ? 'b' : 'w';

  const gameRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState<string>(() => gameRef.current.fen());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [moveList, setMoveList] = useState<Move[]>([]);
  const [pendingPromo, setPendingPromo] = useState<PendingPromotion | null>(null);

  const [whiteTimeSec, setWhiteTimeSec] = useState<number>(INITIAL_TIME_SEC);
  const [blackTimeSec, setBlackTimeSec] = useState<number>(INITIAL_TIME_SEC);
  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [boardTheme, setBoardTheme] = useState<'walnut' | 'tournament'>('walnut');
  const [confirmSurrender, setConfirmSurrender] = useState<boolean>(false);

  const [playerEmote, setPlayerEmote] = useState<EmoteBubble | null>(null);
  const [botEmote, setBotEmote] = useState<EmoteBubble | null>(null);
  const [summary, setSummary] = useState<GameSummary | null>(null);
  const [savingResult, setSavingResult] = useState<boolean>(false);

  const startTimestampRef = useRef<number>(Date.now());
  const whiteTimeRef = useRef<number>(INITIAL_TIME_SEC);
  const blackTimeRef = useRef<number>(INITIAL_TIME_SEC);
  const gameEndedRef = useRef<boolean>(false);
  const botTimeoutRef = useRef<number | null>(null);
  const emoteIdRef = useRef<number>(1);
  const moveLogRef = useRef<HTMLDivElement | null>(null);

  const playerTier = getRankTier(profile.rankIndex);
  const oppTier = getRankTier(opponent.rankIndex);

  const triggerPlayerEmote = (emoji: string, label: string) => {
    const id = emoteIdRef.current++;
    setPlayerEmote({ id, emoji, label });
    chessAudio.playEmote();
    window.setTimeout(() => {
      setPlayerEmote((cur) => (cur?.id === id ? null : cur));
    }, 2600);

    // Human-like bot sometimes replies to player emotes
    if (!gameEndedRef.current && Math.random() < 0.65) {
      const replyDelay = 900 + Math.floor(Math.random() * 1100);
      window.setTimeout(() => {
        if (gameEndedRef.current) return;
        let reply = { emoji: '🤔', label: 'Mikir dulu...' };
        if (emoji === '👋') reply = { emoji: '👋', label: 'Halo!' };
        else if (emoji === '🔥') reply = { emoji: '😎', label: 'Santai' };
        else if (emoji === '😂') reply = { emoji: '😂', label: 'Wkwk' };
        else if (emoji === '😱') reply = { emoji: '😎', label: 'Santai' };
        else if (emoji === '👏') reply = { emoji: '👏', label: 'GG!' };
        triggerBotEmote(reply.emoji, reply.label);
      }, replyDelay);
    }
  };

  const triggerBotEmote = useCallback((emoji: string, label: string) => {
    const id = emoteIdRef.current++;
    setBotEmote({ id, emoji, label });
    chessAudio.playEmote();
    window.setTimeout(() => {
      setBotEmote((cur) => (cur?.id === id ? null : cur));
    }, 2700);
  }, []);

  // Pre-warm Stockfish 19 WASM worker and send opening greeting occasionally
  useEffect(() => {
    stockfishEngine.init();
    const greetTimer = window.setTimeout(() => {
      if (!gameEndedRef.current && Math.random() < 0.75) {
        triggerBotEmote('👋', 'Halo!');
      }
    }, 1100);

    return () => {
      window.clearTimeout(greetTimer);
      if (botTimeoutRef.current) {
        window.clearTimeout(botTimeoutRef.current);
      }
    };
  }, [triggerBotEmote]);

  // Scroll move list to bottom on new moves
  useEffect(() => {
    if (moveLogRef.current) {
      moveLogRef.current.scrollTop = moveLogRef.current.scrollHeight;
    }
  }, [moveList.length]);

  const finishMatch = useCallback(
    async (result: MatchResultType, reason: MatchEndReason) => {
      if (gameEndedRef.current) return;
      gameEndedRef.current = true;
      setIsBotThinking(false);
      setConfirmSurrender(false);
      setPendingPromo(null);

      if (botTimeoutRef.current) {
        window.clearTimeout(botTimeoutRef.current);
      }

      const totalMoves = gameRef.current.history().length;
      const durationSec = Math.max(
        1,
        Math.round((Date.now() - startTimestampRef.current) / 1000),
      );
      const progression = calculateMatchProgression(
        profile.rankIndex,
        profile.stars,
        result,
        reason,
        totalMoves,
      );

      let headline = 'Pertandingan Selesai';
      let subline = '';
      if (result === 'win') {
        headline = 'Kemenangan!';
        subline =
          reason === 'checkmate'
            ? 'Skakmat! Kamu berhasil mengunci Raja lawan.'
            : reason === 'timeout'
              ? 'Waktu lawan habis. Papan menjadi milikmu.'
              : 'Lawan menyerah di hadapan strategimu.';
        chessAudio.playGameEnd(true);
        triggerBotEmote('👏', 'GG!');
      } else if (result === 'loss') {
        headline = 'Kekalahan';
        subline =
          reason === 'checkmate'
            ? `Skakmat! ${opponent.name} berhasil mengunci Rajamu.`
            : reason === 'resign'
              ? 'Kamu memilih menyerah (Suren) pada pertandingan ini.'
              : 'Waktumu habis sebelum langkah selesai.';
        chessAudio.playGameEnd(false);
        if (reason === 'checkmate') {
          triggerBotEmote('😎', 'Skakmat!');
        }
      } else {
        headline = 'Pertandingan Seri';
        subline =
          reason === 'stalemate'
            ? 'Posisi Pat (Stalemate) — tidak ada langkah legal tersisa.'
            : 'Pertandingan berakhir remis.';
        chessAudio.playGameEnd(true);
        triggerBotEmote('👏', 'GG!');
      }

      setSummary({
        result,
        reason,
        headline,
        subline,
        progression,
        totalMoves,
        durationSec,
      });

      setSavingResult(true);
      try {
        await recordMatchAndUpdateProfile({
          profile,
          opponentName: opponent.name,
          opponentCountryCode: opponent.countryCode,
          opponentCountryName: opponent.countryName,
          opponentRankIndex: opponent.rankIndex,
          playerColor,
          result,
          reason,
          starDelta: progression.starDelta,
          rankAfter: progression.rankAfter,
          starsAfter: progression.starsAfter,
          totalMoves,
          durationSec,
        });

        onProfileUpdated({
          ...profile,
          rankIndex: progression.rankAfter,
          stars: progression.starsAfter,
          wins: profile.wins + (result === 'win' ? 1 : 0),
          losses: profile.losses + (result === 'loss' ? 1 : 0),
          draws: profile.draws + (result === 'draw' ? 1 : 0),
        });
      } catch (err) {
        console.error('Failed saving match result:', err);
      } finally {
        setSavingResult(false);
      }
    },
    [profile, opponent, playerColor, onProfileUpdated, triggerBotEmote],
  );

  // Chess Clocks
  useEffect(() => {
    if (summary) return;
    const interval = window.setInterval(() => {
      if (gameEndedRef.current) return;
      const turn = gameRef.current.turn();
      if (turn === 'w') {
        const next = Math.max(0, whiteTimeRef.current - 1);
        whiteTimeRef.current = next;
        setWhiteTimeSec(next);
        if (next === 0) {
          finishMatch(playerColor === 'w' ? 'loss' : 'win', 'timeout');
        }
      } else {
        const next = Math.max(0, blackTimeRef.current - 1);
        blackTimeRef.current = next;
        setBlackTimeSec(next);
        if (next === 0) {
          finishMatch(playerColor === 'b' ? 'loss' : 'win', 'timeout');
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [summary, playerColor, finishMatch]);

  const checkEndConditions = useCallback(
    (chess: Chess) => {
      if (chess.isCheckmate()) {
        // Whoever's turn it is has been checkmated
        const loser = chess.turn();
        finishMatch(loser === playerColor ? 'loss' : 'win', 'checkmate');
        return true;
      }
      if (chess.isStalemate()) {
        finishMatch('draw', 'stalemate');
        return true;
      }
      if (chess.isDraw() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
        finishMatch('draw', 'draw');
        return true;
      }
      return false;
    },
    [finishMatch, playerColor],
  );

  const playMoveAudioAndEffects = useCallback((move: Move, chess: Chess) => {
    if (chess.inCheck()) {
      chessAudio.playCheck();
    } else if (move.captured) {
      chessAudio.playCapture();
    } else {
      chessAudio.playMove();
    }
  }, []);

  // Bot Turn Loop using Stockfish 19 WASM
  useEffect(() => {
    const chess = gameRef.current;
    if (gameEndedRef.current || chess.isGameOver()) return;
    if (chess.turn() !== botColor) return;

    let cancelled = false;
    setIsBotThinking(true);

    const history = chess.history({ verbose: true });
    const prevMove = history[history.length - 1];
    const wasCaptureOrCheck = Boolean(prevMove?.captured || chess.inCheck());
    const remainingBotMs = (botColor === 'w' ? whiteTimeRef.current : blackTimeRef.current) * 1000;

    // Bot human-like reaction if player just captured something big or put bot in check
    if (prevMove && (chess.inCheck() || (prevMove.captured && PIECE_VALUES[prevMove.captured] >= 5))) {
      if (Math.random() < 0.45) {
        window.setTimeout(() => {
          if (!cancelled && !gameEndedRef.current) {
            triggerBotEmote('😱', 'Waduh!');
          }
        }, 450);
      }
    }

    const startSearchAt = Date.now();
    stockfishEngine
      .chooseHumanLikeMove({
        fen: chess.fen(),
        moveCount: history.length,
        opponentRankIndex: opponent.rankIndex,
        wasCaptureOrCheck,
        remainingBotMs,
      })
      .then((res) => {
        if (cancelled || gameEndedRef.current) return;
        const elapsed = Date.now() - startSearchAt;
        const remainingDelay = Math.max(120, res.thinkMs - elapsed);

        botTimeoutRef.current = window.setTimeout(() => {
          if (cancelled || gameEndedRef.current) return;
          const uci = res.uciMove;
          let applied: Move | null = null;
          if (uci && uci.length >= 4) {
            const from = uci.slice(0, 2) as Square;
            const to = uci.slice(2, 4) as Square;
            const promotion = uci.length >= 5 ? (uci[4] as PieceSymbol) : undefined;
            try {
              applied = chess.move({ from, to, promotion });
            } catch {
              applied = null;
            }
          }

          if (!applied) {
            const fallbackMoves = chess.moves({ verbose: true });
            if (fallbackMoves.length > 0) {
              applied = chess.move(fallbackMoves[0]);
            }
          }

          setIsBotThinking(false);
          if (applied) {
            setFen(chess.fen());
            setLastMove({ from: applied.from, to: applied.to });
            setMoveList(chess.history({ verbose: true }));
            playMoveAudioAndEffects(applied, chess);

            if (chess.inCheck() && !chess.isCheckmate() && Math.random() < 0.4) {
              triggerBotEmote('🔥', 'Skak!');
            }
            checkEndConditions(chess);
          }
        }, remainingDelay);
      });

    return () => {
      cancelled = true;
    };
  }, [
    fen,
    botColor,
    opponent.rankIndex,
    checkEndConditions,
    playMoveAudioAndEffects,
    triggerBotEmote,
  ]);

  const executePlayerMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    const chess = gameRef.current;
    if (gameEndedRef.current || chess.turn() !== playerColor) return;

    // Detect if pawn promotion choice is needed
    const movingPiece = chess.get(from);
    if (
      movingPiece?.type === 'p' &&
      !promotion &&
      ((movingPiece.color === 'w' && to[1] === '8') ||
        (movingPiece.color === 'b' && to[1] === '1'))
    ) {
      const legal = chess.moves({ square: from, verbose: true });
      if (legal.some((m) => m.to === to && m.promotion)) {
        setPendingPromo({ from, to });
        return;
      }
    }

    try {
      const move = chess.move({ from, to, promotion });
      if (move) {
        setSelectedSquare(null);
        setLegalTargets([]);
        setPendingPromo(null);
        setFen(chess.fen());
        setLastMove({ from: move.from, to: move.to });
        setMoveList(chess.history({ verbose: true }));
        playMoveAudioAndEffects(move, chess);
        checkEndConditions(chess);
      }
    } catch {
      // Invalid move ignored
    }
  };

  const handleSquareClick = (sq: Square) => {
    const chess = gameRef.current;
    if (gameEndedRef.current || chess.turn() !== playerColor || isBotThinking) return;

    if (selectedSquare && legalTargets.includes(sq)) {
      executePlayerMove(selectedSquare, sq);
      return;
    }

    const piece = chess.get(sq);
    if (piece && piece.color === playerColor) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        setLegalTargets([]);
      } else {
        const moves = chess.moves({ square: sq, verbose: true });
        setSelectedSquare(sq);
        setLegalTargets(moves.map((m) => m.to));
      }
    } else {
      setSelectedSquare(null);
      setLegalTargets([]);
    }
  };

  const handleDragStart = (sq: Square, e: React.DragEvent) => {
    const chess = gameRef.current;
    if (gameEndedRef.current || chess.turn() !== playerColor || isBotThinking) {
      e.preventDefault();
      return;
    }
    const piece = chess.get(sq);
    if (!piece || piece.color !== playerColor) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('text/plain', sq);
    const moves = chess.moves({ square: sq, verbose: true });
    setSelectedSquare(sq);
    setLegalTargets(moves.map((m) => m.to));
  };

  const handleDrop = (targetSq: Square, e: React.DragEvent) => {
    e.preventDefault();
    const fromSq = e.dataTransfer.getData('text/plain') as Square;
    if (!fromSq || fromSq === targetSq) return;
    if (legalTargets.includes(targetSq)) {
      executePlayerMove(fromSq, targetSq);
    } else {
      setSelectedSquare(null);
      setLegalTargets([]);
    }
  };

  // Board orientation & captured material calculation
  const boardRows = useMemo(() => {
    const ranks = playerColor === 'w' ? RANKS_DESC : [...RANKS_DESC].reverse();
    const files = playerColor === 'w' ? FILES : [...FILES].reverse();
    return ranks.map((r) => files.map((f) => `${f}${r}` as Square));
  }, [playerColor]);

  const chessSnapshot = useMemo(() => new Chess(fen), [fen]);
  const inCheckSquare = useMemo(() => {
    if (!chessSnapshot.inCheck()) return null;
    const turn = chessSnapshot.turn();
    const board = chessSnapshot.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (cell && cell.type === 'k' && cell.color === turn) {
          return cell.square;
        }
      }
    }
    return null;
  }, [chessSnapshot]);

  const capturedStats = useMemo(() => {
    const byPlayer: PieceSymbol[] = [];
    const byBot: PieceSymbol[] = [];
    let playerScore = 0;
    let botScore = 0;
    for (const m of moveList) {
      if (m.captured) {
        if (m.color === playerColor) {
          byPlayer.push(m.captured);
          playerScore += PIECE_VALUES[m.captured];
        } else {
          byBot.push(m.captured);
          botScore += PIECE_VALUES[m.captured];
        }
      }
    }
    return {
      byPlayer,
      byBot,
      playerAdv: playerScore - botScore,
      botAdv: botScore - playerScore,
    };
  }, [moveList, playerColor]);

  const movePairs = useMemo(() => {
    const pairs: { num: number; white?: string; black?: string }[] = [];
    for (let i = 0; i < moveList.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: moveList[i]?.san,
        black: moveList[i + 1]?.san,
      });
    }
    return pairs;
  }, [moveList]);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const botClockSec = botColor === 'w' ? whiteTimeSec : blackTimeSec;
  const playerClockSec = playerColor === 'w' ? whiteTimeSec : blackTimeSec;
  const isPlayerTurn = chessSnapshot.turn() === playerColor && !summary;
  const isBotTurn = chessSnapshot.turn() === botColor && !summary;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    chessAudio.setMuted(next);
  };

  const lightSquareClass =
    boardTheme === 'walnut' ? 'bg-[#EDE0C8]' : 'bg-[#EEEED2]';
  const darkSquareClass =
    boardTheme === 'walnut' ? 'bg-[#8A5A3B]' : 'bg-[#769656]';

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center: Board Column */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col items-center">
          <div className="w-full max-w-[600px] space-y-3">
            {/* Opponent Bar */}
            <div className="relative bg-[#1B222C] border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              {botEmote && (
                <div className="absolute -top-9 left-4 z-20 px-3 py-1.5 bg-[#263140] border border-amber-400/50 rounded-xl shadow-xl flex items-center gap-1.5 text-sm font-medium text-white">
                  <span className="text-base leading-none">{botEmote.emoji}</span>
                  <span className="text-xs">{botEmote.label}</span>
                </div>
              )}

              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center font-bold text-sm shrink-0 ${opponent.avatarHue}`}
                >
                  {opponent.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-bold text-white truncate">
                      {opponent.flag} {opponent.name}
                    </span>
                    {isBotThinking && (
                      <span className="text-[11px] font-medium text-amber-300 whitespace-nowrap">
                        Sedang berpikir...
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className={oppTier.accentColor}>{oppTier.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opponent.countryName}</span>
                    {capturedStats.botAdv > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400 font-mono-tabular">
                          +{capturedStats.botAdv}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div
                className={`px-3.5 py-1.5 rounded-lg font-mono-tabular text-base sm:text-lg font-bold border shrink-0 ${
                  isBotTurn
                    ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                    : 'bg-[#131920] border-white/10 text-slate-300'
                }`}
              >
                {formatClock(botClockSec)}
              </div>
            </div>

            {/* Chessboard */}
            <div className="relative aspect-square w-full rounded-xl overflow-hidden border-2 border-[#2A3340] shadow-2xl select-none">
              <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
                {boardRows.flat().map((sq) => {
                  const fileIdx = FILES.indexOf(sq[0]);
                  const rankNum = parseInt(sq[1], 10);
                  const isLight = (fileIdx + rankNum) % 2 === 1;
                  const piece = chessSnapshot.get(sq);
                  const isSelected = selectedSquare === sq;
                  const isLegal = legalTargets.includes(sq);
                  const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
                  const isCheckedKing = inCheckSquare === sq;

                  const showRankLabel =
                    (playerColor === 'w' && sq[0] === 'a') ||
                    (playerColor === 'b' && sq[0] === 'h');
                  const showFileLabel =
                    (playerColor === 'w' && sq[1] === '1') ||
                    (playerColor === 'b' && sq[1] === '8');

                  return (
                    <div
                      key={sq}
                      onClick={() => handleSquareClick(sq)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDrop(sq, e)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Kotak ${sq}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSquareClick(sq);
                        }
                      }}
                      className={`relative flex items-center justify-center cursor-pointer transition-colors ${
                        isLight ? lightSquareClass : darkSquareClass
                      }`}
                    >
                      {/* Last move highlight */}
                      {isLast && (
                        <div className="absolute inset-0 bg-amber-400/35 pointer-events-none" />
                      )}

                      {/* Selected square highlight */}
                      {isSelected && (
                        <div className="absolute inset-0 bg-amber-300/55 ring-2 ring-inset ring-amber-500 pointer-events-none" />
                      )}

                      {/* King in Check highlight */}
                      {isCheckedKing && (
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(239,68,68,0.25) 70%, transparent 100%)',
                          }}
                        />
                      )}

                      {/* Coordinate labels */}
                      {showRankLabel && (
                        <span
                          className={`absolute top-0.5 left-1 text-[10px] font-bold leading-none pointer-events-none ${
                            isLight ? 'text-slate-700/80' : 'text-amber-50/80'
                          }`}
                        >
                          {sq[1]}
                        </span>
                      )}
                      {showFileLabel && (
                        <span
                          className={`absolute bottom-0.5 right-1 text-[10px] font-bold leading-none pointer-events-none ${
                            isLight ? 'text-slate-700/80' : 'text-amber-50/80'
                          }`}
                        >
                          {sq[0]}
                        </span>
                      )}

                      {/* Legal move indicator */}
                      {isLegal && !piece && (
                        <span className="w-3.5 h-3.5 rounded-full bg-slate-900/30 pointer-events-none z-10" />
                      )}
                      {isLegal && piece && (
                        <span className="absolute inset-1 rounded-full border-[3px] border-slate-900/40 pointer-events-none z-10" />
                      )}

                      {/* Piece SVG */}
                      {piece && (
                        <div
                          draggable={isPlayerTurn && piece.color === playerColor}
                          onDragStart={(e) => handleDragStart(sq, e)}
                          className="w-[82%] h-[82%] z-10 flex items-center justify-center transition-transform duration-150 active:scale-105"
                        >
                          <ChessPieceSvg type={piece.type} color={piece.color} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Promotion Modal inside board */}
              {pendingPromo && (
                <div className="absolute inset-0 z-30 bg-black/70 flex items-center justify-center p-4">
                  <div className="bg-[#1B222C] border border-white/15 rounded-xl p-5 space-y-3 text-center max-w-xs w-full">
                    <p className="text-sm font-bold text-white">Pilih Promosi Bidak</p>
                    <div className="grid grid-cols-4 gap-2">
                      {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((pType) => (
                        <button
                          key={pType}
                          type="button"
                          onClick={() =>
                            executePlayerMove(pendingPromo.from, pendingPromo.to, pType)
                          }
                          className="p-2 bg-[#131920] hover:bg-amber-500/20 border border-white/15 hover:border-amber-400 rounded-lg transition-colors cursor-pointer"
                        >
                          <ChessPieceSvg type={pType} color={playerColor} className="w-10 h-10 mx-auto" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Player Bar */}
            <div className="relative bg-[#1B222C] border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              {playerEmote && (
                <div className="absolute -top-9 right-4 z-20 px-3 py-1.5 bg-[#263140] border border-amber-400/50 rounded-xl shadow-xl flex items-center gap-1.5 text-sm font-medium text-white">
                  <span className="text-base leading-none">{playerEmote.emoji}</span>
                  <span className="text-xs">{playerEmote.label}</span>
                </div>
              )}

              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/src/assets/images/avatar_chess_master_1796558196283.jpg"
                  alt={profile.nickname}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-bold text-white truncate">
                      {getCountryFlag(profile.countryCode)} {profile.nickname}
                    </span>
                    {isPlayerTurn && (
                      <span className="text-[11px] font-medium text-emerald-400 whitespace-nowrap">
                        Giliranmu
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className={playerTier.accentColor}>{playerTier.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.stars}/10 ★</span>
                    {capturedStats.playerAdv > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400 font-mono-tabular">
                          +{capturedStats.playerAdv}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div
                className={`px-3.5 py-1.5 rounded-lg font-mono-tabular text-base sm:text-lg font-bold border shrink-0 ${
                  isPlayerTurn
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                    : 'bg-[#131920] border-white/10 text-slate-300'
                }`}
              >
                {formatClock(playerClockSec)}
              </div>
            </div>

            {/* Quick Emote Bar */}
            <div className="bg-[#1B222C] border border-white/10 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 overflow-x-auto">
              <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0 pl-1">
                Emote:
              </span>
              <div className="flex items-center gap-1.5">
                {EMOTE_OPTIONS.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => triggerPlayerEmote(em.emoji, em.label)}
                    title={em.label}
                    className="px-2.5 py-1.5 bg-[#131920] hover:bg-white/10 border border-white/10 rounded-lg text-base transition-transform active:scale-95 cursor-pointer shrink-0"
                  >
                    {em.emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Match Controls, Check Alert, & Move History */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-4 w-full">
          {/* Check Warning Banner */}
          {inCheckSquare && !summary && (
            <div className="p-4 bg-rose-950/60 border border-rose-500/50 rounded-xl flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-rose-200">SKAK!</p>
                <p className="text-xs text-rose-300/90">
                  {chessSnapshot.turn() === playerColor
                    ? 'Rajamu terancam! Segera selamatkan Raja atau tutup serangan.'
                    : 'Raja lawan dalam ancaman skak!'}
                </p>
              </div>
            </div>
          )}

          {/* Move History Panel */}
          <div className="bg-[#1B222C] border border-white/10 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Notasi Langkah</h2>
              <span className="text-xs text-slate-400 font-mono-tabular">
                {moveList.length} Langkah
              </span>
            </div>

            <div
              ref={moveLogRef}
              className="h-64 sm:h-80 overflow-y-auto px-4 py-3 space-y-1 font-mono-tabular text-xs"
            >
              {movePairs.length === 0 ? (
                <p className="text-slate-500 text-center py-12 font-sans">
                  Pertandingan dimulai. {playerColor === 'w' ? 'Jalan terlebih dahulu dengan bidak putih.' : 'Menunggu langkah pertama putih...'}
                </p>
              ) : (
                movePairs.map((pair) => (
                  <div
                    key={pair.num}
                    className="grid grid-cols-12 items-center py-1 border-b border-white/5 last:border-none"
                  >
                    <span className="col-span-2 text-slate-500">{pair.num}.</span>
                    <span className="col-span-5 text-slate-100 font-semibold">
                      {pair.white || ''}
                    </span>
                    <span className="col-span-5 text-slate-300 font-semibold">
                      {pair.black || ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Board Settings & Surrender ("Suren") Controls */}
          <div className="bg-[#1B222C] border border-white/10 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={toggleMute}
                className="py-2.5 px-3 bg-[#131920] hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-slate-200 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
                <span>{muted ? 'Suara Mati' : 'Suara Aktif'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setBoardTheme((prev) => (prev === 'walnut' ? 'tournament' : 'walnut'))
                }
                className="py-2.5 px-3 bg-[#131920] hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-slate-200 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Palette className="w-4 h-4 text-amber-400" />
                <span>{boardTheme === 'walnut' ? 'Tema Kayu' : 'Tema Hijau'}</span>
              </button>
            </div>

            {!summary && (
              <div className="pt-2 border-t border-white/10">
                {!confirmSurrender ? (
                  <button
                    type="button"
                    onClick={() => setConfirmSurrender(true)}
                    className="w-full py-2.5 px-4 bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/35 text-rose-200 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Menyerah (Suren)</span>
                  </button>
                ) : (
                  <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-lg space-y-2.5">
                    <p className="text-xs text-rose-100 text-center font-medium">
                      Yakin ingin menyerah? Kamu akan kehilangan 2–3 bintang.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => finishMatch('loss', 'resign')}
                        className="py-2 px-3 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Ya, Suren
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmSurrender(false)}
                        className="py-2 px-3 bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Lanjut Main
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Post-Match Result Modal ("Info Hasil Game") */}
      {summary && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#1B222C] border border-white/15 rounded-2xl p-6 sm:p-7 space-y-6 shadow-2xl">
            <div className="text-center space-y-2">
              <div
                className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center border ${
                  summary.result === 'win'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-400'
                    : summary.result === 'loss'
                      ? 'bg-rose-500/15 border-rose-400/50 text-rose-400'
                      : 'bg-amber-500/15 border-amber-400/50 text-amber-400'
                }`}
              >
                {summary.progression.promoted ? (
                  <Crown className="w-7 h-7" />
                ) : (
                  <Swords className="w-7 h-7" />
                )}
              </div>
              <h2 className="text-2xl font-bold text-white">{summary.headline}</h2>
              <p className="text-sm text-slate-300">{summary.subline}</p>
            </div>

            {/* Star & Rank Progression Card */}
            <div className="p-5 bg-[#131920] border border-white/10 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Perolehan Bintang</p>
                  <p
                    className={`text-xl font-bold font-mono-tabular flex items-center gap-1.5 mt-0.5 ${
                      summary.progression.starDelta > 0
                        ? 'text-amber-400'
                        : summary.progression.starDelta < 0
                          ? 'text-rose-400'
                          : 'text-slate-200'
                    }`}
                  >
                    <Star className="w-5 h-5 fill-current" />
                    <span>
                      {summary.progression.starDelta > 0
                        ? `+${summary.progression.starDelta} Bintang`
                        : `${summary.progression.starDelta} Bintang`}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Rank Sekarang</p>
                  <p className={`text-base font-bold ${getRankTier(summary.progression.rankAfter).accentColor}`}>
                    {getRankTier(summary.progression.rankAfter).name}
                  </p>
                  <p className="text-xs font-mono-tabular text-slate-300">
                    {summary.progression.rankAfter >= MAX_RANK_INDEX
                      ? `${summary.progression.starsAfter} Bintang`
                      : `${summary.progression.starsAfter} / ${STARS_PER_RANK} Bintang`}
                  </p>
                </div>
              </div>

              {summary.progression.promoted && (
                <div className="p-2.5 bg-amber-500/15 border border-amber-400/40 rounded-lg text-center text-xs font-semibold text-amber-200">
                  Promosi Rank! Naik dari {getRankTier(summary.progression.rankBefore).name} ke{' '}
                  {getRankTier(summary.progression.rankAfter).name}.
                </div>
              )}
              {summary.progression.demoted && (
                <div className="p-2.5 bg-rose-950/60 border border-rose-500/40 rounded-lg text-center text-xs font-medium text-rose-200">
                  Turun rank ke {getRankTier(summary.progression.rankAfter).name}. Bangkit lagi di laga berikutnya!
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-center">
                <div>
                  <p className="text-[11px] text-slate-400">Lawan</p>
                  <p className="text-xs font-semibold text-white truncate mt-0.5">
                    {opponent.flag} {opponent.name}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Total Langkah</p>
                  <p className="text-xs font-mono-tabular font-semibold text-white mt-0.5">
                    {summary.totalMoves}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Durasi</p>
                  <p className="text-xs font-mono-tabular font-semibold text-white mt-0.5">
                    {Math.floor(summary.durationSec / 60)}m {summary.durationSec % 60}d
                  </p>
                </div>
              </div>
            </div>

            {savingResult && (
              <p className="text-center text-xs text-slate-400">
                Menyimpan hasil pertandingan ke profil...
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onPlayAgain}
                className="py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Cari Lawan Lagi</span>
              </button>
              <button
                type="button"
                onClick={onExitHome}
                className="py-3 px-4 bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Ke Beranda</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
