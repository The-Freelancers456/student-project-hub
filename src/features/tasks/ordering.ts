import { generateKeyBetween } from "fractional-indexing";

export interface Ranked {
  id: string;
  rank: string;
}

/**
 * Rank keys compare by character code. Database collations may ignore case, so
 * sorting happens here.
 */
export const byRank = (a: Ranked, b: Ranked) =>
  a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : a.id < b.id ? -1 : 1;

/** A key that places an item before `beforeId`, or at the end of the list. */
export function rankBefore(others: Ranked[], beforeId: string | null) {
  const sorted = [...others].sort(byRank);
  const found = sorted.findIndex((item) => item.id === beforeId);
  const index = found === -1 ? sorted.length : found;
  const previous = sorted[index - 1]?.rank ?? null;
  const next = sorted[index]?.rank ?? null;
  // Equal neighbours leave no room, so the item follows them instead.
  return generateKeyBetween(previous, next === previous ? null : next);
}

interface Card {
  id: string;
  status: string;
}

/**
 * Where a dropped card goes. `over` is a card or a column. Cards must be given
 * in board order.
 */
export function planMove(cards: Card[], activeId: string, overId: string) {
  const active = cards.find((card) => card.id === activeId);
  if (!active || activeId === overId) return null;
  const overCard = cards.find((card) => card.id === overId);
  const status = overCard?.status ?? overId;
  if (!overCard) return { status, beforeId: null };

  const column = cards.filter((card) => card.status === status);
  const from = column.findIndex((card) => card.id === activeId);
  const to = column.findIndex((card) => card.id === overId);
  const rest = column.filter((card) => card.id !== activeId);
  // Dragging downwards lands after the target; otherwise before it.
  const insertAt = from !== -1 && from < to ? to : rest.findIndex((card) => card.id === overId);
  return { status, beforeId: rest[insertAt]?.id ?? null };
}
