import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

interface Meteor {
  id: number;
  /** 0–1 across the viewport width */
  lane: number;
  size: number;
  dur: number;
  spin: number;
  drift: number;
  hit: boolean;
}

interface Props {
  active: boolean;
  /** Stop spawning (and clear the sky) while a dialog or game is open. */
  paused: boolean;
  blasted: number;
  onHit(x: number, y: number): void;
  onStop(): void;
}

export function MeteorDefense({ active, paused, blasted, onHit, onStop }: Props) {
  const [meteors, setMeteors] = useState<Meteor[]>([]);
  const nextId = useRef(0);
  const spawning = active && !paused;

  useEffect(() => {
    if (!spawning) {
      setMeteors((list) => (list.length ? [] : list));
      return;
    }
    const spawn = () => {
      if (document.hidden) return;
      setMeteors((list) =>
        list.length >= 8
          ? list
          : [
              ...list,
              {
                id: nextId.current++,
                lane: 0.03 + Math.random() * 0.94,
                size: 38 + Math.floor(Math.random() * 25),
                dur: 3 + Math.random() * 3.5,
                spin: 2 + Math.random() * 3,
                drift: Math.round(Math.random() * 120 - 60),
                hit: false,
              },
            ],
      );
    };
    const first = window.setTimeout(spawn, 500);
    const timer = window.setInterval(spawn, 1600);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [spawning]);

  const remove = useCallback((id: number) => {
    setMeteors((list) => list.filter((m) => m.id !== id));
  }, []);

  // Fire on pointer-down so fast-moving rocks register, then keep the rock in
  // place for a moment so the follow-up click can't fall through to a game card.
  const blast = (meteor: Meteor, e: PointerEvent) => {
    if (meteor.hit) return;
    e.preventDefault();
    setMeteors((list) => list.map((m) => (m.id === meteor.id ? { ...m, hit: true } : m)));
    window.setTimeout(() => remove(meteor.id), 260);
    onHit(e.clientX, e.clientY);
  };

  return (
    <>
      <div className="meteor-layer" data-no-boom>
        {meteors.map((m) => (
          <button
            key={m.id}
            type="button"
            tabIndex={-1}
            className="meteor"
            aria-label="Meteor"
            data-hit={m.hit}
            style={
              {
                left: `calc((100% - ${m.size}px) * ${m.lane})`,
                width: m.size,
                height: m.size,
                "--dur": `${m.dur}s`,
                "--spin": `${m.spin}s`,
                "--drift": `${m.drift}px`,
              } as CSSProperties
            }
            onPointerDown={(e) => blast(m, e)}
            onClick={(e) => e.stopPropagation()}
            onAnimationEnd={(e) => {
              if (e.animationName === "meteor-fall") remove(m.id);
            }}
          >
            <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
              <polygon points="50,5 85,25 95,65 65,95 25,85 5,55 15,20" fill="#422238" stroke="#ff477e" strokeWidth="4" />
              <circle cx="40" cy="40" r="10" fill="#221220" />
              <circle cx="70" cy="65" r="8" fill="#221220" />
            </svg>
          </button>
        ))}
      </div>

      {active && (
        <div className="fixed bottom-4 left-1/2 z-[46] flex -translate-x-1/2 items-center gap-3 rounded-full border border-accent bg-deck/95 py-1.5 pr-1.5 pl-4 font-display text-[11px] font-bold tracking-widest whitespace-nowrap text-accent shadow-[0_0_18px_rgb(255_71_126/0.4)] sm:left-6 sm:translate-x-0">
          <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
          <span className="max-sm:hidden">DEFENSE ONLINE</span>
          <span className="text-white tabular-nums" role="status">
            {blasted} BLASTED
          </span>
          <button type="button" className="btn-cyber h-7! rounded-full!" onClick={onStop}>
            Stand down
          </button>
        </div>
      )}
    </>
  );
}
