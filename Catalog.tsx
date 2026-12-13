import { memo, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { FeedStatus } from "../hooks/useGames";
import { audio } from "../lib/audio";
import type { FilterId, Game } from "../lib/games";
import { HeartIcon, PlayIcon } from "./icons";

interface Props {
  title: string;
  games: Game[];
  status: FeedStatus;
  filter: FilterId;
  query: string;
  favorites: Set<string>;
  hasMore: boolean;
  loadingMore: boolean;
  moreFailed: boolean;
  onPlay(game: Game): void;
  onToggleFav(game: Game): void;
  onLoadMore(): void;
  onRetry(): void;
  onClearQuery(): void;
  onShowAll(): void;
}

export function Catalog(props: Props) {
  const { title, games, status, filter, query, favorites, hasMore, loadingMore, moreFailed } = props;
  const loading = status === "loading";
  const personal = filter === "Favorites" || filter === "Recent";
  const count = games.length;
  const countLabel = loading
    ? "Scanning universe…"
    : query
      ? `${count} ${count === 1 ? "match" : "matches"}`
      : `${count} ${count === 1 ? "game" : "games"} online`;

  return (
    <main id="games" className="mx-auto max-w-[1300px] px-4 pt-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-primary/20 pb-3">
        <h2 className="font-display text-lg font-bold tracking-wide sm:text-xl">{title}</h2>
        <p className="font-display text-xs font-bold tracking-wider text-neon uppercase" role="status">
          {countLabel}
        </p>
      </div>

      {status === "offline" && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-gold/10 px-4 py-3">
          <p className="text-gold">
            <strong className="font-bold">Deep-space feed unreachable.</strong> Showing a saved snapshot of the catalog.
          </p>
          <button type="button" className="btn-cyber" onClick={props.onRetry}>
            Retry scan
          </button>
        </div>
      )}

      {loading ? (
        <div className="game-grid" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-primary/15 bg-[#12101f]">
              <div className="skeleton aspect-[4/3]" />
              <div className="space-y-3 p-3.5">
                <div className="skeleton h-4 w-4/5 rounded" />
                <div className="skeleton h-9 rounded-[0.6rem]" />
              </div>
            </div>
          ))}
        </div>
      ) : count === 0 ? (
        <EmptyState {...props} />
      ) : (
        // Re-keyed per planet so the entrance animation replays on arrival.
        <div key={filter} className="game-grid">
          {games.map((game, i) => (
            <GameCard
              key={game.id}
              game={game}
              index={i}
              isFav={favorites.has(game.title)}
              onPlay={props.onPlay}
              onToggleFav={props.onToggleFav}
            />
          ))}
        </div>
      )}

      {!loading && !personal && hasMore && (
        <div className="mt-10 flex flex-col items-center gap-2 text-center">
          <button type="button" className="btn-cyber h-11! px-6!" onClick={props.onLoadMore} disabled={loadingMore}>
            {loadingMore ? "Scanning…" : "Scan deeper space"}
          </button>
          <p className="text-sm text-dim" role="status">
            {moreFailed ? "Signal lost while scanning. Try again." : "Pulls in the next 100 games from the feed."}
          </p>
        </div>
      )}
    </main>
  );
}

function EmptyState({ filter, query, hasMore, onClearQuery, onShowAll }: Props) {
  let heading: string;
  let body: string;
  let action: ReactNode = null;

  if (query) {
    heading = `No signal for “${query}”`;
    body =
      filter === "All"
        ? "Try a shorter name or a genre like “racing” or “puzzle”."
        : "Nothing here matches. Try another name, or widen the search to every sector.";
    action = (
      <>
        <button type="button" className="btn-cyber" onClick={onClearQuery}>
          Clear search
        </button>
        {filter !== "All" && (
          <button type="button" className="btn-cyber" onClick={onShowAll}>
            Search all sectors
          </button>
        )}
      </>
    );
  } else if (filter === "Favorites") {
    heading = "No favorites in orbit yet";
    body = "Tap the heart on any game and it will be pinned to this planet.";
    action = (
      <button type="button" className="btn-cyber" onClick={onShowAll}>
        Browse all games
      </button>
    );
  } else if (filter === "Recent") {
    heading = "No flight history yet";
    body = "Games you launch are logged here so you can jump straight back in.";
    action = (
      <button type="button" className="btn-cyber" onClick={onShowAll}>
        Browse all games
      </button>
    );
  } else {
    heading = "No games detected in this planetary sector";
    body = hasMore ? "Scan deeper space below to pull in more of the catalog." : "Try another planet.";
  }

  return (
    <div className="px-4 py-16 text-center">
      <h3 className="font-display text-base font-bold tracking-wide text-balance">{heading}</h3>
      <p className="mx-auto mt-2 max-w-md text-muted">{body}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

interface CardProps {
  game: Game;
  index: number;
  isFav: boolean;
  onPlay(game: Game): void;
  onToggleFav(game: Game): void;
}

const GameCard = memo(function GameCard({ game, index, isFav, onPlay, onToggleFav }: CardProps) {
  // Plain click plays in-page; ctrl/cmd/middle click still opens the game in a new tab.
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onPlay(game);
  };

  return (
    <article
      className="game-card"
      style={{ "--i": Math.min(index, 14) } as CSSProperties}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") audio.hoverCard();
      }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#141124]">
        <Thumb src={game.thumb} />
        <span className="card-chip">{game.category}</span>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-3 p-3 sm:p-3.5">
        <h3 className="line-clamp-2 min-h-[2.7em] font-display text-xs leading-[1.35] font-bold tracking-wide sm:text-[13px]">
          <a className="card-link" href={game.url} rel="noopener noreferrer" onClick={handleClick}>
            {game.title}
          </a>
        </h3>
        <span className="card-cta" aria-hidden="true">
          <PlayIcon width={12} height={12} />
          LAUNCH
        </span>
      </div>
      <button
        type="button"
        className="fav-btn"
        aria-pressed={isFav}
        aria-label={isFav ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
        onClick={() => onToggleFav(game)}
      >
        <HeartIcon filled={isFav} width={16} height={16} />
      </button>
    </article>
  );
});

function Thumb({ src }: { src: string | null }) {
  const [state, setState] = useState<"loading" | "ready" | "error">(src ? "loading" : "error");

  if (!src || state === "error") {
    return (
      <div className="grid h-full place-items-center bg-[radial-gradient(circle_at_50%_40%,#2a1f52,#141124_70%)]">
        <span className="font-display text-[10px] font-bold tracking-[0.25em] text-dim">NO SIGNAL</span>
      </div>
    );
  }

  return (
    <img
      className="thumb-img"
      style={{ opacity: state === "ready" ? 1 : 0 }}
      src={src}
      alt=""
      width={512}
      height={384}
      loading="lazy"
      decoding="async"
      onLoad={() => setState("ready")}
      onError={() => setState("error")}
      ref={(img) => {
        // Cached images can finish before React attaches onLoad.
        if (img?.complete && img.naturalWidth > 0) setState("ready");
      }}
    />
  );
}
