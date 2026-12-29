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
