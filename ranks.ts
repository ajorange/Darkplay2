export interface Rank {
  minXP: number;
  title: string;
  emoji: string;
}

export const RANKS: Rank[] = [
  { minXP: 0, title: "Cadet", emoji: "🪖" },
  { minXP: 100, title: "Scout", emoji: "🛰️" },
  { minXP: 300, title: "Pilot", emoji: "🛸" },
  { minXP: 600, title: "Commander", emoji: "⚡" },
  { minXP: 1000, title: "Overlord", emoji: "👑" },
];

export function rankFor(xp: number): Rank {
  let rank = RANKS[0];
  for (const r of RANKS) if (xp >= r.minXP) rank = r;
  return rank;
}

export function rankProgress(xp: number) {
  const rank = rankFor(xp);
  const next = RANKS[RANKS.indexOf(rank) + 1] ?? null;
  // At the top rank there is nothing left to fill, so the bar stays full.
  const pct = next ? Math.min(100, Math.max(0, ((xp - rank.minXP) / (next.minXP - rank.minXP)) * 100)) : 100;
  return { rank, next, pct, toNext: next ? next.minXP - xp : 0 };
}

export const XP = {
  launch: 50,
  warp: 35,
  meteor: 25,
  favorite: 10,
  astro: 5,
} as const;
