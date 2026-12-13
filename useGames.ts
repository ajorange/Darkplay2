import { useCallback, useEffect, useRef, useState } from "react";
import { fallbackGames, fetchGames, MAX_PAGES, normalizeList, toRawGame, type Game } from "../lib/games";

export type FeedStatus = "loading" | "live" | "offline";

const CACHE_KEY = "darkplay_catalog";
/** A catalog younger than this is used as-is, without touching the network. */
const FRESH_MS = 30 * 60 * 1000;

interface Cached {
  at: number;
  games: Game[];
}

function readCache(): Cached | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { at?: unknown; games?: unknown };
    const games = normalizeList(data.games);
    return typeof data.at === "number" && games.length ? { at: data.at, games } : null;
  } catch {
    return null;
  }
}

function writeCache(games: Game[]) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), games: games.map(toRawGame) }));
  } catch {
    /* storage full or blocked: the cache is only an optimisation */
  }
}

/**
 * Loads the catalog and keeps the arcade usable when the third-party feed
 * misbehaves (it rate-limits bursts and occasionally refuses requests):
 *
 *  1. recent cached catalog  -> shown instantly, no request at all
 *  2. live feed              -> shown and cached for next time
 *  3. feed fails             -> last cached catalog, however old
 *  4. nothing cached either  -> the snapshot bundled with the site
 *
 * Further pages can be appended on demand.
 */
export function useGames() {
  const [boot] = useState(() => {
    const cache = readCache();
    return { cache, fresh: cache !== null && Date.now() - cache.at < FRESH_MS };
  });

  const [games, setGames] = useState<Game[]>(boot.fresh && boot.cache ? boot.cache.games : []);
  const [status, setStatus] = useState<FeedStatus>(boot.fresh ? "live" : "loading");
  const [hasMore, setHasMore] = useState(boot.fresh);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const page = useRef(1);
  const busy = useRef(false);

  useEffect(() => {
    if (attempt === 0 && boot.fresh) return;

    const controller = new AbortController();
    let cancelled = false;

    fetchGames(1, controller.signal)
      .then((list) => {
        if (cancelled) return;
        if (!list.length) throw new Error("Feed returned no games");
        page.current = 1;
        setGames(list);
        setHasMore(true);
        setStatus("live");
        writeCache(list);
      })
      .catch(() => {
        if (cancelled) return;
        setGames((boot.cache ?? readCache())?.games ?? fallbackGames());
        setHasMore(false);
        setStatus("offline");
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [attempt, boot]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }, []);

  const loadMore = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const next = page.current + 1;
      const list = await fetchGames(next);
      page.current = next;
      if (!list.length || next >= MAX_PAGES) setHasMore(false);
      setGames((prev) => {
        const seen = new Set<string>();
        for (const g of prev) {
          seen.add(g.id);
          seen.add(`t:${g.title}`);
        }
        const fresh = list.filter((g) => !seen.has(g.id) && !seen.has(`t:${g.title}`));
        return fresh.length ? [...prev, ...fresh] : prev;
      });
    } catch {
      setMoreFailed(true);
    } finally {
      busy.current = false;
      setLoadingMore(false);
    }
  }, []);

  return { games, status, hasMore, loadingMore, moreFailed, loadMore, retry };
}
