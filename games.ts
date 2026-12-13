import { FALLBACK_RAW } from "../data/fallbackGames";

const FEED_URL = "https://gamemonetize.com/feed.php?format=0&num=100&page=";
export const PAGE_SIZE = 100;
export const MAX_PAGES = 10;

/** Shape of one entry in the GameMonetize feed (everything arrives as strings). */
export interface RawGame {
  id?: string | number;
  title?: string;
  description?: string;
  instructions?: string;
  url?: string;
  category?: string;
  tags?: string;
  thumb?: string;
  width?: string | number;
  height?: string | number;
}

export const SECTORS = ["Horror", "Action", "Racing", "Shooting", "Puzzle", "Adventure"] as const;
export type SectorId = (typeof SECTORS)[number];
export type FilterId = "All" | SectorId | "Favorites" | "Recent";

export interface Game {
  id: string;
  title: string;
  description: string;
  instructions: string;
  url: string;
  category: string;
  tags: string[];
  thumb: string | null;
  width: number;
  height: number;
  /** Planet sectors this game belongs to. */
  sectors: SectorId[];
  /** Lower-cased title + category + tags, used by search. */
  haystack: string;
}

/**
 * A game joins a sector when any word in its category or tags starts with one
 * of these stems, so "Shooter", "Shooting" and "Sniper" all land on Shooting.
 */
const SECTOR_STEMS: Record<SectorId, string[]> = {
  Horror: ["horror", "scary", "creepy", "zombie", "ghost"],
  Action: ["action", "fight", "battle"],
  Racing: ["racing", "race", "drift", "driving"],
  Shooting: ["shoot", "sniper", "gun", "fps"],
  Puzzle: ["puzzle", "match3", "logic", "brain"],
  Adventure: ["adventure"],
};

/** Decode HTML entities and strip markup without ever executing it. */
function cleanText(input: unknown): string {
  if (typeof input !== "string") return "";
  if (!/[&<]/.test(input)) return input.trim();
  const doc = new DOMParser().parseFromString(input, "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** Only https URLs are allowed anywhere near an iframe or image src. */
function httpsUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  try {
    const url = new URL(input);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function dimension(input: unknown, fallback: number): number {
  const n = typeof input === "number" ? input : parseInt(String(input ?? ""), 10);
  return Number.isFinite(n) && n >= 100 && n <= 8000 ? n : fallback;
}

export function normalizeGame(raw: RawGame | null | undefined): Game | null {
  if (!raw || typeof raw !== "object") return null;
  const url = httpsUrl(raw.url);
  const title = cleanText(raw.title);
  if (!url || !title) return null;

  const category = cleanText(raw.category) || "Arcade";
  const tags = cleanText(raw.tags)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const words = `${category} ${tags.join(" ")}`.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

  return {
    id: String(raw.id ?? url),
    title,
    description: cleanText(raw.description),
    instructions: cleanText(raw.instructions),
    url,
    category,
    tags,
    thumb: httpsUrl(raw.thumb),
    width: dimension(raw.width, 800),
    height: dimension(raw.height, 600),
    sectors: SECTORS.filter((s) => words.some((w) => SECTOR_STEMS[s].some((stem) => w.startsWith(stem)))),
    haystack: `${title} ${category} ${tags.join(" ")}`.toLowerCase(),
  };
}

/** Inverse of normalizeGame, for persisting a game to localStorage. */
export function toRawGame(game: Game): RawGame {
  return {
    id: game.id,
    title: game.title,
    description: game.description,
    instructions: game.instructions,
    url: game.url,
    category: game.category,
    tags: game.tags.join(", "),
    thumb: game.thumb ?? undefined,
    width: game.width,
    height: game.height,
  };
}

export function normalizeList(list: unknown): Game[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const games: Game[] = [];
  for (const raw of list) {
    const game = normalizeGame(raw as RawGame);
    // Favorites are keyed by title, so titles must be unique too.
    if (!game || seen.has(game.id) || seen.has(`t:${game.title}`)) continue;
    seen.add(game.id);
    seen.add(`t:${game.title}`);
    games.push(game);
  }
  return games;
}

export async function fetchGames(page: number, signal?: AbortSignal): Promise<Game[]> {
  const timeout = new AbortController();
  const timer = window.setTimeout(() => timeout.abort(), 12000);
  const abort = () => timeout.abort();
  signal?.addEventListener("abort", abort);
  try {
    const res = await fetch(FEED_URL + page, { signal: timeout.signal });
    if (!res.ok) throw new Error(`Feed responded with ${res.status}`);
    const data: unknown = await res.json();
    if (!Array.isArray(data)) throw new Error("Unexpected feed format");
    return normalizeList(data);
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export function fallbackGames(): Game[] {
  return normalizeList(FALLBACK_RAW);
}
