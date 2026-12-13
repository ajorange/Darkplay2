import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useDialog } from "../hooks/useDialog";
import type { Game } from "../lib/games";
import { ArrowLeftIcon, CloseIcon, ExpandIcon, ExternalIcon, HeartIcon, InfoIcon, ShrinkIcon } from "./icons";

interface Props {
  game: Game;
  isFav: boolean;
  onToggleFav(game: Game): void;
  onClose(): void;
}

/**
 * Plays a game inside the arcade instead of sending the player to a new tab.
 * (This also fixes Warp Drive, whose delayed window.open was being eaten by
 * pop-up blockers.) "Open in a new tab" stays available as an escape hatch.
 */
export function GamePlayer({ game, isFav, onToggleFav, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [briefing, setBriefing] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  useDialog(rootRef, onClose, { trapFocus: false });

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 9000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else stage.requestFullscreen?.().catch(() => {});
  };

  const ratio = Math.min(2.4, Math.max(0.45, game.width / game.height));
  const hasBriefing = Boolean(game.description || game.instructions);

  return (
    <div
      ref={rootRef}
      className="player"
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${game.title}`}
      tabIndex={-1}
      data-no-boom
    >
      <div className="flex h-14 flex-none items-center gap-2 border-b border-primary/25 bg-deck px-2 sm:gap-3 sm:px-4">
        <button type="button" className="btn-cyber h-10!" onClick={onClose} aria-label="Back to the arcade">
          <ArrowLeftIcon />
          <span className="max-sm:hidden">Arcade</span>
        </button>

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-[13px] font-bold tracking-wide sm:text-sm">{game.title}</h2>
          <p className="truncate text-xs font-bold tracking-widest text-muted uppercase">{game.category}</p>
        </div>

        {hasBriefing && (
          <button
            type="button"
            className="icon-btn"
            aria-pressed={briefing}
            aria-label="Mission briefing: how to play"
            title="How to play"
            onClick={() => setBriefing((open) => !open)}
          >
            <InfoIcon />
          </button>
        )}
        <button
          type="button"
          className="icon-btn is-fav"
          aria-pressed={isFav}
          aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
          title={isFav ? "Remove from favorites" : "Add to favorites"}
          onClick={() => onToggleFav(game)}
        >
          <HeartIcon filled={isFav} />
        </button>
        {document.fullscreenEnabled && (
          <button
            type="button"
            className="icon-btn"
            aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={toggleFullscreen}
          >
            {fullscreen ? <ShrinkIcon /> : <ExpandIcon />}
          </button>
        )}
        <a
          className="icon-btn"
          href={game.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open the game in a new tab"
          title="Open in a new tab"
        >
          <ExternalIcon />
        </a>
      </div>

      <div ref={stageRef} className="player-stage">
        <div className="player-frame" style={{ "--ratio": ratio } as CSSProperties}>
          <iframe
            src={game.url}
            title={game.title}
            className="block size-full border-0"
            allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope"
            onLoad={() => setLoaded(true)}
          />
          {!loaded && (
            <div className="absolute inset-0 grid place-items-center bg-void px-6 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="spinner" />
                <p className="font-display text-xs font-bold tracking-[0.2em] text-neon">DOCKING WITH GAME SERVER…</p>
                {slow && (
                  <a
                    className="text-muted underline underline-offset-4 hover:text-white"
                    href={game.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Taking a while? Open it in a new tab instead.
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {briefing && (
          <aside
            className="absolute top-2 right-2 z-10 max-h-[calc(100%-1rem)] w-[min(22rem,calc(100%-1rem))] overflow-y-auto rounded-xl border border-primary bg-panel p-4 shadow-[0_0_30px_rgb(155_92_246/0.4)]"
            aria-label="Mission briefing"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-xs font-bold tracking-[0.2em] text-neon">MISSION BRIEFING</h3>
              <button
                type="button"
                className="grid size-8 place-items-center rounded-full bg-[#25223a] transition-colors hover:bg-primary"
                aria-label="Close briefing"
                onClick={() => setBriefing(false)}
              >
                <CloseIcon width={14} height={14} />
              </button>
            </div>
            {game.instructions && (
              <>
                <h4 className="mt-3 text-sm font-bold tracking-widest text-gold uppercase">Controls</h4>
                <p className="mt-1 text-[#d6d1ea]">{game.instructions}</p>
              </>
            )}
            {game.description && (
              <>
                <h4 className="mt-3 text-sm font-bold tracking-widest text-gold uppercase">About</h4>
                <p className="mt-1 text-[#b2aec9]">{game.description}</p>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
