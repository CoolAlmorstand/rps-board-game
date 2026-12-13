import { Board } from "./index.ts";
import type { IPieceType, MovePayload, Team } from "./types.ts";

const DEFAULT_SEARCH_DEPTH = 4;
const WIN_SCORE = 1_000_000;

const PIECE_VALUES: Record<IPieceType, number> = {
  rock: 300,
  paper: 300,
  scissors: 300,
};

type TranspositionFlag = "exact" | "lower" | "upper";

type TranspositionEntry = {
  depth: number;
  score: number;
  flag: TranspositionFlag;
};

function cloneBoard(board: Board): Board {
  return Board.fromState(structuredClone(board.getState()));
}

function getBoardKey(board: Board, team: Team): string {
  let key = team === "blue" ? "b|" : "r|";

  for (const row of board.tiles) {
    for (const tile of row) {
      const piece = tile.piece;

      if (!piece) {
        key += ".";
        continue;
      }

      key += `${piece.team === "blue" ? "b" : "r"}${piece.type[0]}${piece.hasPromoted ? "1" : "0"}${piece.killCount},${piece.killCountAfterPromotion};`;
    }
  }

  return key;
}

function getLegalMoves(board: Board, team: Team): MovePayload[] {
  const moves: MovePayload[] = [];

  for (const row of board.tiles) {
    for (const tile of row) {
      const piece = tile.piece;

      if (piece?.team !== team) {
        continue;
      }

      for (const target of board.getPieceMovements(piece)) {
        moves.push({
          fromCol: piece.col,
          fromRow: piece.row,
          toCol: target.col,
          toRow: target.row,
        });
      }
    }
  }

  return moves;
}

function scoreMove(board: Board, move: MovePayload): number {
  const targetPiece = board.tiles[move.toRow][move.toCol].piece;

  if (!targetPiece) {
    return 0;
  }

  return PIECE_VALUES[targetPiece.type] + (targetPiece.hasPromoted ? 100 : 0);
}

function orderMoves(board: Board, moves: MovePayload[]): MovePayload[] {
  return [...moves].sort((firstMove, secondMove) => scoreMove(board, secondMove) - scoreMove(board, firstMove));
}

function evaluate(board: Board, aiTeam: Team): number {
  let score = 0;

  for (const row of board.tiles) {
    for (const tile of row) {
      const piece = tile.piece;

      if (!piece) {
        continue;
      }

      const advancement = piece.team === "blue" ? piece.row : board.rows - 1 - piece.row;
      const value =
        PIECE_VALUES[piece.type] +
        (piece.hasPromoted ? 120 : 0) +
        piece.killCount * 10 +
        advancement * 2;

      score += piece.team === aiTeam ? value : -value;
    }
  }

  return score;
}

function search(
  board: Board,
  team: Team,
  depth: number,
  alpha: number,
  beta: number,
  aiTeam: Team,
  ply: number,
  transpositionTable: Map<string, TranspositionEntry>
): number {
  const winner = board.checkWinCondition().winner;

  if (winner) {
    return winner === aiTeam ? WIN_SCORE - ply : -WIN_SCORE + ply;
  }

  if (depth <= 0) {
    return evaluate(board, aiTeam);
  }

  const key = getBoardKey(board, team);
  const cachedEntry = transpositionTable.get(key);

  if (cachedEntry && cachedEntry.depth >= depth) {
    if (cachedEntry.flag === "exact") {
      return cachedEntry.score;
    }

    if (cachedEntry.flag === "lower") {
      alpha = Math.max(alpha, cachedEntry.score);
    } else {
      beta = Math.min(beta, cachedEntry.score);
    }

    if (alpha >= beta) {
      return cachedEntry.score;
    }
  }

  const moves = orderMoves(board, getLegalMoves(board, team));

  if (moves.length === 0) {
    return evaluate(board, aiTeam);
  }

  const originalAlpha = alpha;
  const originalBeta = beta;
  const isMaximizing = team === aiTeam;
  let bestScore = isMaximizing ? -Infinity : Infinity;

  for (const move of moves) {
    const nextBoard = cloneBoard(board);
    nextBoard.movePiece(move.fromCol, move.fromRow, move.toCol, move.toRow);

    const nextTeam: Team = team === "blue" ? "red" : "blue";
    const score = search(nextBoard, nextTeam, depth - 1, alpha, beta, aiTeam, ply + 1, transpositionTable);

    if (isMaximizing) {
      bestScore = Math.max(bestScore, score);
      alpha = Math.max(alpha, score);
    } else {
      bestScore = Math.min(bestScore, score);
      beta = Math.min(beta, score);
    }

    if (alpha >= beta) {
      break;
    }
  }

  let flag: TranspositionFlag = "exact";

  if (bestScore <= originalAlpha) {
    flag = "upper";
  } else if (bestScore >= originalBeta) {
    flag = "lower";
  }

  transpositionTable.set(key, { depth, score: bestScore, flag });

  return bestScore;
}

export function findBestMove(
  board: Board,
  team: Team,
  depth = DEFAULT_SEARCH_DEPTH
): MovePayload | null {
  const moves = orderMoves(board, getLegalMoves(board, team));

  if (moves.length === 0) {
    return null;
  }

  const transpositionTable = new Map<string, TranspositionEntry>();
  const opponentTeam: Team = team === "blue" ? "red" : "blue";
  let bestMove: MovePayload | null = null;
  let bestScore = -Infinity;
  let alpha = -Infinity;

  for (const move of moves) {
    const nextBoard = cloneBoard(board);
    nextBoard.movePiece(move.fromCol, move.fromRow, move.toCol, move.toRow);

    const score = search(
      nextBoard,
      opponentTeam,
      depth - 1,
      alpha,
      Infinity,
      team,
      1,
      transpositionTable
    );

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }

    alpha = Math.max(alpha, score);
  }

  return bestMove;
}
