import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { normalizeGame, toRawGame, type Game, type RawGame } from "./games";

/**
 * localStorage-backed state that can never take the page down:
 * a corrupted value, a full quota or a blocked storage API all fall back
 * to the default instead of throwing during startup.
 *
 * Keys and formats match the original site, so existing players keep
 * their XP, ship, favorites and history.
 */
export interface Codec<T> {
  parse(raw: string): T | undefined;
  stringify(value: T): string;
}

export const numberCodec: Codec<number> = {
  parse: (raw) => {
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  },
  stringify: String,
};

/** Stored as a bare string, exactly like the original `darkplay_ship`. */
export const textCodec: Codec<string> = {
  parse: (raw) => raw || undefined,
  stringify: (value) => value,
};

export const flagCodec: Codec<boolean> = {
  parse: (raw) => raw === "1",
  stringify: (value) => (value ? "1" : "0"),
};

export const titleListCodec: Codec<string[]> = {
  parse: (raw) => {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return undefined;
    return [...new Set(data.filter((item): item is string => typeof item === "string" && item.length > 0))];
  },
  stringify: JSON.stringify,
};

/** Saved copies of favorited / recently played games, keyed by title. */
export const libraryCodec: Codec<Record<string, Game>> = {
  parse: (raw) => {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return undefined;
    const out: Record<string, Game> = {};
    for (const value of Object.values(data as Record<string, RawGame>)) {
      const game = normalizeGame(value);
      if (game) out[game.title] = game;
    }
    return out;
  },
  stringify: (value) => {
    const out: Record<string, RawGame> = {};
    for (const [title, game] of Object.entries(value)) out[title] = toRawGame(game);
    return JSON.stringify(out);
  },
};

export function usePersistentState<T>(
  key: string,
  fallback: T,
  codec: Codec<T>,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return codec.parse(raw) ?? fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, codec.stringify(value));
    } catch {
      /* storage unavailable or full: keep working in memory */
    }
  }, [key, value, codec]);

  return [value, setValue];
}
