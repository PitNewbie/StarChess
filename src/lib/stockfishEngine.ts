import { Chess } from 'chess.js';

export interface BotMoveRequest {
  fen: string;
  moveCount: number;
  opponentRankIndex: number;
  wasCaptureOrCheck: boolean;
  remainingBotMs: number;
}

export interface BotMoveResult {
  uciMove: string;
  thinkMs: number;
  evalCp: number | null;
}

interface RankEngineProfile {
  skillLevel: number;
  elo: number;
  depth: number;
  multiPv: number;
  blunderChance: number;
}

const RANK_ENGINE_PROFILES: RankEngineProfile[] = [
  { skillLevel: 1, elo: 800, depth: 3, multiPv: 3, blunderChance: 0.34 },  // 0: Pemula
  { skillLevel: 3, elo: 980, depth: 4, multiPv: 3, blunderChance: 0.25 },  // 1: Pelajar
  { skillLevel: 6, elo: 1180, depth: 5, multiPv: 3, blunderChance: 0.18 }, // 2: Petarung
  { skillLevel: 9, elo: 1380, depth: 6, multiPv: 2, blunderChance: 0.12 }, // 3: Ahli Taktik
  { skillLevel: 12, elo: 1580, depth: 8, multiPv: 2, blunderChance: 0.08 }, // 4: Master Muda
  { skillLevel: 15, elo: 1780, depth: 9, multiPv: 2, blunderChance: 0.04 }, // 5: Grandmaster
  { skillLevel: 17, elo: 1980, depth: 11, multiPv: 1, blunderChance: 0.02 }, // 6: Legenda
  { skillLevel: 20, elo: 2250, depth: 12, multiPv: 1, blunderChance: 0 },    // 7: Good Sepuh
];

export class StockfishBotEngine {
  private worker: Worker | null = null;
  private isReady = false;
  private readyPromise: Promise<void> | null = null;
  private lineListeners: ((line: string) => void)[] = [];

  public async init(): Promise<void> {
    if (this.isReady && this.worker) return;
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = new Promise<void>((resolve) => {
      try {
        const wasmPath = '/assets/aistudio/stockfish-19-lite-single.wasm_ee4f115b.txt';
        const workerUrl = `/stockfish-bridge.js#${encodeURIComponent(wasmPath)}`;
        const worker = new Worker(workerUrl);
        this.worker = worker;

        let resolved = false;
        const timeout = window.setTimeout(() => {
          if (!resolved) {
            resolved = true;
            this.isReady = false;
            resolve();
          }
        }, 7000);

        const onLine = (line: string) => {
          for (const listener of this.lineListeners) {
            listener(line);
          }
          if (line.trim() === 'readyok' && !resolved) {
            resolved = true;
            this.isReady = true;
            window.clearTimeout(timeout);
            resolve();
          }
        };

        worker.onmessage = (ev: MessageEvent) => {
          if (typeof ev.data === 'string') {
            onLine(ev.data);
          }
        };

        worker.onerror = () => {
          if (!resolved) {
            resolved = true;
            this.isReady = false;
            window.clearTimeout(timeout);
            resolve();
          }
        };

        worker.postMessage('uci');
        worker.postMessage('isready');
      } catch {
        this.isReady = false;
        resolve();
      }
    });

    return this.readyPromise;
  }

  private send(cmd: string) {
    this.worker?.postMessage(cmd);
  }

  public async chooseHumanLikeMove(req: BotMoveRequest): Promise<BotMoveResult> {
    await this.init();

    const profile = RANK_ENGINE_PROFILES[Math.min(Math.max(req.opponentRankIndex, 0), 7)];
    const thinkMs = this.computeHumanThinkDelay(req);

    if (!this.worker || !this.isReady) {
      return {
        uciMove: this.fallbackSmartMove(req.fen, req.opponentRankIndex),
        thinkMs,
        evalCp: null,
      };
    }

    const searchResult = await this.queryStockfish(req.fen, profile);
    const chosenMove =
      searchResult.candidates.length > 1 && Math.random() < profile.blunderChance
        ? searchResult.candidates[Math.min(searchResult.candidates.length - 1, Math.random() < 0.7 ? 1 : 2)]
        : searchResult.bestMove;

    return {
      uciMove: chosenMove || this.fallbackSmartMove(req.fen, req.opponentRankIndex),
      thinkMs,
      evalCp: searchResult.evalCp,
    };
  }

  private computeHumanThinkDelay(req: BotMoveRequest): number {
    // Realistic human pacing: fast in opening/recapture, slower in tense middlegame, faster in time trouble
    if (req.remainingBotMs < 20000) {
      return 450 + Math.floor(Math.random() * 650);
    }
    if (req.moveCount < 6) {
      return 650 + Math.floor(Math.random() * 850);
    }
    if (req.wasCaptureOrCheck) {
      return 600 + Math.floor(Math.random() * 900);
    }
    const roll = Math.random();
    if (roll < 0.25) {
      return 900 + Math.floor(Math.random() * 700);
    }
    if (roll < 0.85) {
      return 1500 + Math.floor(Math.random() * 1700);
    }
    // Occasional deeper human contemplation
    return 2900 + Math.floor(Math.random() * 1400);
  }

  private queryStockfish(
    fen: string,
    profile: RankEngineProfile,
  ): Promise<{ bestMove: string | null; candidates: string[]; evalCp: number | null }> {
    return new Promise((resolve) => {
      const pvMoves: Record<number, string> = {};
      let latestEvalCp: number | null = null;
      let done = false;

      const cleanup = (listener: (line: string) => void, timerId: number) => {
        window.clearTimeout(timerId);
        this.lineListeners = this.lineListeners.filter((fn) => fn !== listener);
      };

      const listener = (line: string) => {
        if (done) return;
        if (line.startsWith('info ')) {
          const pvMatch = line.match(/\bmultipv (\d+)/);
          const pvIdx = pvMatch ? parseInt(pvMatch[1], 10) : 1;
          const moveMatch = line.match(/\bpv ([a-h][1-8][a-h][1-8][qrbn]?)/);
          if (moveMatch) {
            pvMoves[pvIdx] = moveMatch[1];
          }
          const scoreMatch = line.match(/\bscore cp (-?\d+)/);
          if (scoreMatch && pvIdx === 1) {
            latestEvalCp = parseInt(scoreMatch[1], 10);
          }
          const mateMatch = line.match(/\bscore mate (-?\d+)/);
          if (mateMatch && pvIdx === 1) {
            const mateIn = parseInt(mateMatch[1], 10);
            latestEvalCp = mateIn > 0 ? 9000 : -9000;
          }
        } else if (line.startsWith('bestmove ')) {
          done = true;
          cleanup(listener, timeoutId);
          const parts = line.trim().split(/\s+/);
          const bestMove = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
          const candidates = Object.keys(pvMoves)
            .sort((a, b) => Number(a) - Number(b))
            .map((k) => pvMoves[Number(k)]);
          if (bestMove && !candidates.includes(bestMove)) {
            candidates.unshift(bestMove);
          }
          resolve({ bestMove, candidates, evalCp: latestEvalCp });
        }
      };

      const timeoutId = window.setTimeout(() => {
        if (!done) {
          done = true;
          this.send('stop');
          cleanup(listener, timeoutId);
          resolve({ bestMove: pvMoves[1] || null, candidates: Object.values(pvMoves), evalCp: latestEvalCp });
        }
      }, 4500);

      this.lineListeners.push(listener);
      this.send(`setoption name Skill Level value ${profile.skillLevel}`);
      this.send(`setoption name MultiPV value ${profile.multiPv}`);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${profile.depth} movetime 950`);
    });
  }

  private fallbackSmartMove(fen: string, rankIndex: number): string {
    const game = new Chess(fen);
    const moves = game.moves({ verbose: true });
    if (moves.length === 0) return '';

    const pieceValue: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const scored = moves.map((m) => {
      let score = Math.random() * (rankIndex < 3 ? 2.5 : 0.8);
      if (m.captured) score += (pieceValue[m.captured] || 1) * 3;
      if (m.san.includes('#')) score += 1000;
      else if (m.san.includes('+')) score += 2.5;
      if (m.promotion) score += 8;
      if (['d4', 'd5', 'e4', 'e5', 'c4', 'c5'].includes(m.to)) score += 0.6;
      return { move: m, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const chosen = scored[0].move;
    return `${chosen.from}${chosen.to}${chosen.promotion || ''}`;
  }

  public dispose() {
    if (this.worker) {
      this.send('quit');
      this.worker.terminate();
      this.worker = null;
    }
    this.isReady = false;
    this.readyPromise = null;
  }
}

export const stockfishEngine = new StockfishBotEngine();
