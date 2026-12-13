import { RANKS, rankFor, rankProgress } from "../lib/ranks";
import { NO_SHIP, SHIPS } from "../lib/ships";
import { LockIcon } from "./icons";
import { Modal } from "./Modal";

interface Props {
  xp: number;
  /** Id of the ship currently flying, or NO_SHIP for the system cursor. */
  activeId: string;
  finePointer: boolean;
  onSelect(id: string): void;
  onClose(): void;
}

export function Hangar({ xp, activeId, finePointer, onSelect, onClose }: Props) {
  const { rank, next, pct, toNext } = rankProgress(xp);

  return (
    <Modal labelledBy="hangar-title" onClose={onClose}>
      <h2 id="hangar-title" className="pr-10 font-display text-xl font-bold tracking-wide text-neon">
        THE SHIP HANGAR
      </h2>
      <p className="mt-1 text-muted">Select your custom rocket ship cursor and plasma exhaust trail.</p>

      <section className="mt-5 rounded-xl border border-edge bg-raised p-4" aria-label="Rank progress">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 font-display text-[11px] font-bold tracking-widest">
          <span className="text-gold">
            {rank.title} {rank.emoji} · {xp} XP
          </span>
          <span className="text-muted uppercase">{next ? `${toNext} XP to ${next.title}` : "Maximum rank"}</span>
        </div>
        <span className="xp-bar mt-2.5 h-2!">
          <span style={{ width: `${pct}%` }} />
        </span>
        <ol className="mt-3 flex justify-between gap-1 text-center text-xs font-bold tracking-wide uppercase">
          {RANKS.map((r) => (
            <li key={r.title} className={xp >= r.minXP ? "text-white" : "text-dim"}>
              <span className="block text-base" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="max-[420px]:sr-only">{r.title}</span>
            </li>
          ))}
        </ol>
      </section>

      {!finePointer && (
        <p className="mt-4 text-gold">
          Ship cursors appear on devices with a mouse or trackpad. On touch screens your ship still sets the colour of
          tap explosions.
        </p>
      )}

      <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(135px,1fr))] gap-3.5">
        {SHIPS.map((ship) => {
          const locked = xp < ship.unlockXP;
          const active = ship.id === activeId;
          return (
            <button
              key={ship.id}
              type="button"
              className="ship-card"
              aria-pressed={active}
              aria-disabled={locked}
              onClick={() => {
                if (!locked) onSelect(ship.id);
              }}
            >
              <span className="ship-art block size-[50px]">{ship.art}</span>
              <span className="font-display text-[11px] font-bold tracking-wide">{ship.name}</span>
              <span className="flex gap-1.5" aria-hidden="true">
                {ship.trail.map((color, i) => (
                  <span key={i} className="size-2 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                ))}
              </span>
              <span
                className={`inline-flex items-center gap-1 font-display text-[10px] font-bold tracking-widest ${
                  locked ? "text-gold" : active ? "text-neon" : "text-muted"
                }`}
              >
                {locked && <LockIcon width={11} height={11} />}
                {locked ? `${rankFor(ship.unlockXP).title} rank` : active ? "EQUIPPED" : "EQUIP"}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          className="ship-card"
          aria-pressed={activeId === NO_SHIP}
          onClick={() => onSelect(NO_SHIP)}
        >
          <span className="ship-art grid size-[50px] place-items-center">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="#fff" stroke="#06050c" strokeWidth="1.2" aria-hidden="true">
              <path d="M5 3l14 8-6 1.5L10 19z" />
            </svg>
          </span>
          <span className="font-display text-[11px] font-bold tracking-wide">System Cursor</span>
          <span className="text-xs text-dim">No ship, no trail</span>
          <span className={`font-display text-[10px] font-bold tracking-widest ${activeId === NO_SHIP ? "text-neon" : "text-muted"}`}>
            {activeId === NO_SHIP ? "EQUIPPED" : "EQUIP"}
          </span>
        </button>
      </div>
    </Modal>
  );
}
