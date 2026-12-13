import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Catalog } from "./components/Catalog";
import { CursorFX } from "./components/CursorFX";
import { Footer } from "./components/Footer";
import { GamePlayer } from "./components/GamePlayer";
import { Hangar } from "./components/Hangar";
import { Header, type XPGain } from "./components/Header";
import { Hero, type AstroLine } from "./components/Hero";
import { LegalModal, type LegalDoc } from "./components/LegalModal";
import { MeteorDefense } from "./components/MeteorDefense";
import { PlanetNav } from "./components/PlanetNav";
import { Starfield } from "./components/Starfield";
import { useGames } from "./hooks/useGames";
import { useMediaQuery } from "./hooks/useMediaQuery";
import { audio } from "./lib/audio";
import { fx } from "./lib/fx";
import { SECTORS, type FilterId, type Game } from "./lib/games";
import { rankFor, XP } from "./lib/ranks";
import { NO_SHIP, resolveShip, SHIPS } from "./lib/ships";
import {
  flagCodec,
  libraryCodec,
  numberCodec,
  textCodec,
  titleListCodec,
  usePersistentState,
} from "./lib/storage";

interface Toast {
  id: number;
  text: string;
  tone: "info" | "gold";
}

const ASTRO_TIPS = [
  "Blast off! Warp Drive is primed.",
  "Turn on Defense and blast some meteors!",
  "Rank up to unlock new ships in the Hangar.",
  "Press “/” to jump straight to search.",
  "Tap a heart to pin a game to the Favorites planet.",
  "Level up to become Galactic Overlord!",
];

function sectionTitle(filter: FilterId): string {
  if (filter === "All") return "Cosmic Catalog";
  if (filter === "Favorites") return "Supernova Favorites";
  if (filter === "Recent") return "Chrono History (Recent)";
  return `${filter} Sector`;
}

export default function App() {
  const feed = useGames();
  const { games, status } = feed;

  // Same storage keys as the original site, so existing progress carries over.
  const [xp, setXp] = usePersistentState("darkplay_xp", 0, numberCodec);
  const [shipId, setShipId] = usePersistentState("darkplay_ship", "pioneer", textCodec);
  const [favorites, setFavorites] = usePersistentState<string[]>("darkplay_favs", [], titleListCodec);
  const [recent, setRecent] = usePersistentState<string[]>("darkplay_recent", [], titleListCodec);
  const [library, setLibrary] = usePersistentState<Record<string, Game>>("darkplay_library", {}, libraryCodec);
  const [sfx, setSfx] = usePersistentState("darkplay_sfx", true, flagCodec);

  const [filter, setFilter] = useState<FilterId>("All");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [activeGame, setActiveGame] = useState<Game | null>(null);
  const [warping, setWarping] = useState(false);
  const [defense, setDefense] = useState(false);
  const [blasted, setBlasted] = useState(0);
  const [hangarOpen, setHangarOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);
  const [astro, setAstro] = useState<AstroLine>({ id: 0, text: "Hit Warp Drive, Captain!" });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [gains, setGains] = useState<XPGain[]>([]);

  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const searchRef = useRef<HTMLInputElement>(null);
  const uid = useRef(0);
  const pending = useRef(new Set<number>());
  const xpRef = useRef(xp);
  const favoritesRef = useRef(favorites);
  const gamesRef = useRef(games);
  const blastedRef = useRef(0);
  const tipRef = useRef(0);
  const lastPoke = useRef(0);
  const lastWarp = useRef<string | null>(null);
  const rewardedFavs = useRef(new Set<string>());

  const overlayOpen = activeGame !== null || hangarOpen || legalDoc !== null;
  const overlayRef = useRef(overlayOpen);

  useEffect(() => {
    favoritesRef.current = favorites;
    gamesRef.current = games;
    overlayRef.current = overlayOpen;
  }, [favorites, games, overlayOpen]);

  useEffect(() => {
    audio.enabled = sfx;
  }, [sfx]);

  /** setTimeout that is cleaned up if the app unmounts. */
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      pending.current.delete(id);
      fn();
    }, ms);
    pending.current.add(id);
  }, []);

  useEffect(() => {
    const timers = pending.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  // Sound may only start after a real gesture; "/" jumps to search.
  useEffect(() => {
    const unlock = () => audio.unlock();
    const onKey = (e: KeyboardEvent) => {
      audio.unlock();
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || overlayRef.current) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  /* ---------------------------- derived catalog --------------------------- */

  const byTitle = useMemo(() => new Map(games.map((g) => [g.title, g])), [games]);
  const favSet = useMemo(() => new Set(favorites), [favorites]);

  // Favorites and history resolve from the saved library too, so they survive
  // the live feed rotating a game off the pages that happen to be loaded.
  const favGames = useMemo(
    () => [...favorites].reverse().flatMap((t) => byTitle.get(t) ?? library[t] ?? []),
    [favorites, byTitle, library],
  );
  const recentGames = useMemo(
    () => recent.flatMap((t) => byTitle.get(t) ?? library[t] ?? []),
    [recent, byTitle, library],
  );

  useEffect(() => {
    setLibrary((prev) => {
      const next: Record<string, Game> = {};
      let changed = false;
      for (const title of new Set([...favorites, ...recent])) {
        const game = byTitle.get(title) ?? prev[title];
        if (!game) continue;
        next[title] = game;
        if (prev[title] !== game) changed = true;
      }
      if (!changed && Object.keys(prev).length === Object.keys(next).length) return prev;
      return next;
    });
  }, [favorites, recent, byTitle, setLibrary]);

  const counts = useMemo(() => {
    const out = { All: games.length, Favorites: favGames.length, Recent: recentGames.length } as Record<FilterId, number>;
    for (const sector of SECTORS) out[sector] = 0;
    for (const game of games) for (const sector of game.sectors) out[sector]++;
    return out;
  }, [games, favGames, recentGames]);

  const searchText = deferredQuery.trim();
  const visible = useMemo(() => {
    const base =
      filter === "All"
        ? games
        : filter === "Favorites"
          ? favGames
          : filter === "Recent"
            ? recentGames
            : games.filter((g) => g.sectors.includes(filter));
    const terms = searchText.toLowerCase().split(/\s+/).filter(Boolean);
    return terms.length ? base.filter((g) => terms.every((term) => g.haystack.includes(term))) : base;
  }, [filter, games, favGames, recentGames, searchText]);

  /* -------------------------------- actions ------------------------------- */

  const say = useCallback((text: string) => setAstro((line) => ({ id: line.id + 1, text })), []);

  const toast = useCallback(
    (text: string, tone: Toast["tone"] = "info") => {
      const id = ++uid.current;
      setToasts((list) => [...list.slice(-2), { id, text, tone }]);
      later(() => setToasts((list) => list.filter((t) => t.id !== id)), 4500);
    },
    [later],
  );

  const addXP = useCallback(
    (amount: number, quiet = false) => {
      const before = xpRef.current;
      const after = before + amount;
      xpRef.current = after;
      setXp(after);

      const id = ++uid.current;
      setGains((list) => [...list.slice(-2), { id, amount }]);
      later(() => setGains((list) => list.filter((g) => g.id !== id)), 1100);

      const rank = rankFor(after);
      if (rank.minXP > rankFor(before).minXP) {
        audio.levelUp();
        const unlocked = SHIPS.filter((s) => s.unlockXP > before && s.unlockXP <= after).map((s) => s.name);
        say(`PROMOTED! You are now a ${rank.title} ${rank.emoji}`);
        toast(
          unlocked.length
            ? `Promoted to ${rank.title} ${rank.emoji} · ${unlocked.join(" & ")} unlocked in the Hangar`
            : `Promoted to ${rank.title} ${rank.emoji}`,
          "gold",
        );
      } else if (!quiet) {
        audio.xpChime();
      }
    },
    [setXp, later, say, toast],
  );

  const openGame = useCallback(
    (game: Game, via: "launch" | "warp") => {
      if (via === "launch") audio.launchGame();
      setRecent((list) => [game.title, ...list.filter((t) => t !== game.title)].slice(0, 24));
      addXP(via === "warp" ? XP.warp : XP.launch);
      setActiveGame(game);
    },
    [addXP, setRecent],
  );

  const handlePlay = useCallback((game: Game) => openGame(game, "launch"), [openGame]);

  const closeGame = useCallback(() => {
    setActiveGame(null);
    say("Welcome back, Captain! Where to next?");
  }, [say]);

  const toggleFavorite = useCallback(
    (game: Game) => {
      audio.uiClick();
      const current = favoritesRef.current;
      const isFav = current.includes(game.title);
      const next = isFav ? current.filter((t) => t !== game.title) : [...current, game.title];
      favoritesRef.current = next;
      setFavorites(next);
      // XP only the first time a game is favorited, so toggling can't farm rank.
      if (!isFav && !rewardedFavs.current.has(game.title)) {
        rewardedFavs.current.add(game.title);
        addXP(XP.favorite);
      }
    },
    [addXP, setFavorites],
  );

  const selectFilter = useCallback((id: FilterId) => {
    audio.planetSector(id);
    setFilter(id);
  }, []);

  const engageWarp = useCallback(() => {
    if (warping || !gamesRef.current.length) return;
    audio.warpDrive();
    setWarping(true);
    say("WARP DRIVE ENGAGED! Teleporting…");
    later(
      () => {
        const pool = gamesRef.current;
        let pick: Game | undefined = pool[Math.floor(Math.random() * pool.length)];
        if (pick && pool.length > 1 && pick.id === lastWarp.current) {
          pick = pool[(pool.indexOf(pick) + 1) % pool.length];
        }
        setWarping(false);
        if (pick) {
          lastWarp.current = pick.id;
          openGame(pick, "warp");
        }
      },
      reducedMotion ? 400 : 1200,
    );
  }, [warping, reducedMotion, say, later, openGame]);

  const setDefenseMode = useCallback(
    (on: boolean) => {
      audio.uiClick();
      setDefense(on);
      if (on) {
        blastedRef.current = 0;
        setBlasted(0);
        say("Meteor alert! Defend the sector!");
      } else {
        const total = blastedRef.current;
        say(total ? `Sector secure. ${total} ${total === 1 ? "meteor" : "meteors"} blasted!` : "Defense grid powered down.");
      }
    },
    [say],
  );

  const handleMeteorHit = useCallback(
    (x: number, y: number) => {
      audio.meteorBlast();
      fx.explode(x, y);
      blastedRef.current += 1;
      setBlasted(blastedRef.current);
      say(`Direct hit! Blasted: ${blastedRef.current} (+${XP.meteor} XP)`);
      addXP(XP.meteor);
    },
    [addXP, say],
  );

  const pokeAstro = useCallback(() => {
    audio.astroChirp();
    say(ASTRO_TIPS[tipRef.current++ % ASTRO_TIPS.length]);
    // A small thank-you, on a cooldown so Astro isn't an XP tap.
    const now = Date.now();
    if (now - lastPoke.current > 4000) {
      lastPoke.current = now;
      addXP(XP.astro, true);
    }
  }, [addXP, say]);

  const toggleSfx = useCallback(() => {
    const next = !sfx;
    audio.enabled = next;
    setSfx(next);
    if (next) audio.uiClick();
  }, [sfx, setSfx]);

  const selectShip = useCallback(
    (id: string) => {
      audio.hangarEquip();
      setShipId(id);
    },
    [setShipId],
  );

  const openHangar = useCallback(() => {
    audio.uiClick();
    setHangarOpen(true);
  }, []);

  // Smooth scrolling is opt-in per action (never global), so keyboard focus
  // and in-page find stay instant.
  const scrollBehavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";

  const submitSearch = useCallback(() => {
    document.getElementById("games")?.scrollIntoView({ block: "start", behavior: scrollBehavior });
    if (!finePointer) searchRef.current?.blur();
  }, [finePointer, scrollBehavior]);

  const scrollToTop = useCallback(() => window.scrollTo({ top: 0, behavior: scrollBehavior }), [scrollBehavior]);

  const clearQuery = useCallback(() => setQuery(""), []);
  const showAll = useCallback(() => selectFilter("All"), [selectFilter]);

  const ship = resolveShip(shipId, xp);
  const cursorActive = finePointer && ship !== null && activeGame === null;

  return (
    <>
      <a href="#games" className="skip-link">
        Skip to games
      </a>

      <Starfield warping={warping} paused={activeGame !== null} reducedMotion={reducedMotion} />

      <div id="top" className="warp-dim" data-warp={warping}>
        <Header
          xp={xp}
          gains={gains}
          defenseOn={defense}
          sfxOn={sfx}
          onHome={scrollToTop}
          onToggleDefense={() => setDefenseMode(!defense)}
          onOpenHangar={openHangar}
          onToggleSfx={toggleSfx}
        />
        <Hero
          query={query}
          searchRef={searchRef}
          astro={astro}
          warping={warping}
          canWarp={games.length > 0}
          onQuery={setQuery}
          onSubmitSearch={submitSearch}
          onWarp={engageWarp}
          onPokeAstro={pokeAstro}
        />
        <PlanetNav active={filter} counts={counts} loading={status === "loading"} onSelect={selectFilter} />
        <Catalog
          title={sectionTitle(filter)}
          games={visible}
          status={status}
          filter={filter}
          query={searchText}
          favorites={favSet}
          hasMore={feed.hasMore}
          loadingMore={feed.loadingMore}
          moreFailed={feed.moreFailed}
          onPlay={handlePlay}
          onToggleFav={toggleFavorite}
          onLoadMore={feed.loadMore}
          onRetry={feed.retry}
          onClearQuery={clearQuery}
          onShowAll={showAll}
        />
        <Footer
          onOpenLegal={(doc) => {
            audio.uiClick();
            setLegalDoc(doc);
          }}
        />
      </div>

      <MeteorDefense
        active={defense}
        paused={overlayOpen || warping}
        blasted={blasted}
        onHit={handleMeteorHit}
        onStop={() => setDefenseMode(false)}
      />

      {warping && (
        <div className="warp-overlay" role="status" data-no-boom>
          <p className="warp-title">WARP DRIVE ENGAGED</p>
        </div>
      )}

      {hangarOpen && (
        <Hangar
          xp={xp}
          activeId={ship?.id ?? NO_SHIP}
          finePointer={finePointer}
          onSelect={selectShip}
          onClose={() => {
            audio.uiClick();
            setHangarOpen(false);
          }}
        />
      )}

      {legalDoc && (
        <LegalModal
          doc={legalDoc}
          onClose={() => {
            audio.uiClick();
            setLegalDoc(null);
          }}
        />
      )}

      {activeGame && (
        <GamePlayer
          key={activeGame.id}
          game={activeGame}
          isFav={favSet.has(activeGame.title)}
          onToggleFav={toggleFavorite}
          onClose={closeGame}
        />
      )}

      <div className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className="toast" data-tone={t.tone}>
            {t.text}
          </p>
        ))}
      </div>

      <CursorFX ship={ship} cursorActive={cursorActive} reducedMotion={reducedMotion} />
    </>
  );
}
