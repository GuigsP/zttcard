import type { Card, Position } from "./types";
import { POSITIONS } from "./types";

export type LineupValidation = {
  valid: boolean;
  missingPositions: Position[];
  duplicatedPositions: Position[];
  duplicateCardIds: string[];
  cardCount: number;
};

export function validateStartingLineup(cards: readonly Card[]): LineupValidation {
  const counts = new Map<Position, number>();
  const cardIdCounts = new Map<string, number>();

  for (const card of cards) {
    counts.set(card.position, (counts.get(card.position) ?? 0) + 1);
    cardIdCounts.set(card.id, (cardIdCounts.get(card.id) ?? 0) + 1);
  }

  const missingPositions = POSITIONS.filter((position) => !counts.has(position));
  const duplicatedPositions = POSITIONS.filter(
    (position) => (counts.get(position) ?? 0) > 1,
  );
  const duplicateCardIds = [...cardIdCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id);

  return {
    valid:
      cards.length === POSITIONS.length &&
      missingPositions.length === 0 &&
      duplicatedPositions.length === 0 &&
      duplicateCardIds.length === 0,
    missingPositions,
    duplicatedPositions,
    duplicateCardIds,
    cardCount: cards.length,
  };
}

/**
 * Builds a deterministic quick lineup by choosing the highest-OVR owned card
 * for each required position. Returns null when the inventory cannot fill all
 * 11 positions; it never invents or duplicates a card.
 */
export function buildAutoLineup(inventory: readonly Card[]): Card[] | null {
  const lineup = POSITIONS.map((position) => {
    const candidates = inventory
      .filter((card) => card.position === position)
      .sort((a, b) => b.ovr - a.ovr || a.id.localeCompare(b.id));
    return candidates[0];
  });

  if (lineup.some((card) => card === undefined)) return null;

  const completeLineup = lineup as Card[];
  return validateStartingLineup(completeLineup).valid ? completeLineup : null;
}
