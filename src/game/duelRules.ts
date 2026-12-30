import type { Side } from "./types";
import { POSITIONS } from "./types";

export const DUEL_CONFRONTATION_COUNT = POSITIONS.length;
export const FIRST_HALF_CONFRONTATION_COUNT = 5;

export type CoinFace = "CARA" | "COROA";

/** The player calls a face; matching the revealed face wins the toss. */
export function resolveCoinToss(playerCall: CoinFace, revealedFace: CoinFace): Side {
  return playerCall === revealedFace ? "P" : "AI";
}

/** The toss winner chooses confrontation 0; sides alternate thereafter. */
export function getAttributeChooser(firstChooser: Side, confrontationIndex: number): Side {
  if (!Number.isInteger(confrontationIndex) || confrontationIndex < 0) {
    throw new RangeError("confrontationIndex must be a non-negative integer");
  }
  if (confrontationIndex >= DUEL_CONFRONTATION_COUNT) {
    throw new RangeError("confrontationIndex exceeds the 11-confrontation match");
  }
  return confrontationIndex % 2 === 0
    ? firstChooser
    : firstChooser === "P" ? "AI" : "P";
}

export function getConfrontationHalf(confrontationIndex: number): 1 | 2 {
  if (!Number.isInteger(confrontationIndex) ||
      confrontationIndex < 0 ||
      confrontationIndex >= DUEL_CONFRONTATION_COUNT) {
    throw new RangeError("confrontationIndex must be between 0 and 10");
  }
  return confrontationIndex < FIRST_HALF_CONFRONTATION_COUNT ? 1 : 2;
}


export type ConfrontationWinner = "P" | "AI" | "DRAW";

/** A single fixed-position matchup produces exactly one point or a tie. */
export function resolveConfrontation(
  playerValue: number,
  aiValue: number,
): ConfrontationWinner {
  if (!Number.isFinite(playerValue) || !Number.isFinite(aiValue)) {
    throw new TypeError("Confrontation values must be finite numbers");
  }
  if (playerValue > aiValue) return "P";
  if (aiValue > playerValue) return "AI";
  return "DRAW";
}

/** Adds the outcome of one confrontation to the match score. */
export function addConfrontationPoint(
  score: { p: number; ai: number },
  winner: ConfrontationWinner,
): { p: number; ai: number } {
  if (!Number.isInteger(score.p) || !Number.isInteger(score.ai) ||
      score.p < 0 || score.ai < 0) {
    throw new RangeError("Match score must contain non-negative integers");
  }
  return {
    p: score.p + (winner === "P" ? 1 : 0),
    ai: score.ai + (winner === "AI" ? 1 : 0),
  };
}

/** A completed 11-confrontation match always has a winner (no aggregate draw). */
export function getMatchWinner(
  score: { p: number; ai: number },
): "P" | "AI" | null {
  const total = score.p + score.ai;
  if (total !== DUEL_CONFRONTATION_COUNT) return null;
  if (score.p === score.ai) {
    throw new Error("An 11-confrontation match cannot finish tied");
  }
  return score.p > score.ai ? "P" : "AI";
}

/** Guards the fixed one-card-per-position format before a match starts. */
export function validateDuelDeck(
  cards: Array<{ id: string; position: (typeof POSITIONS)[number] }>,
): boolean {
  if (cards.length !== DUEL_CONFRONTATION_COUNT) return false;
  const ids = new Set(cards.map((card) => card.id));
  const positions = new Set(cards.map((card) => card.position));
  return ids.size === DUEL_CONFRONTATION_COUNT &&
    positions.size === DUEL_CONFRONTATION_COUNT &&
    POSITIONS.every((position) => positions.has(position));
}
