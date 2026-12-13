import { useEffect, useRef, type CSSProperties } from "react";
import type { FilterId } from "../lib/games";

interface Planet {
  id: FilterId;
  label: string;
  glow: string;
  /** highlight, body, shadow */
  colors: [string, string, string];
  surface?: "bands" | "craters" | "continents";
  ring?: boolean;
  delay: number;
  /** The player's own collections, set apart from the genre sectors. */
  personal?: boolean;
}

const PLANETS: Planet[] = [
  { id: "All", label: "All Stars", glow: "#00f0ff", colors: ["#a2f5ff", "#0077b6", "#03045e"], surface: "continents", delay: 0 },
  { id: "Horror", label: "Horror", glow: "#ff0055", colors: ["#ff758f", "#9d0208", "#2b0c10"], surface: "craters", delay: -1 },
  { id: "Action", label: "Action", glow: "#9b5cf6", colors: ["#d8b4fe", "#7e22ce", "#1e0b36"], ring: true, delay: -2 },
  { id: "Racing", label: "Racing", glow: "#ffb703", colors: ["#ffe494", "#fb8500", "#78290f"], surface: "bands", delay: -1.5 },
  { id: "Shooting", label: "Shooting", glow: "#06d6a0", colors: ["#a7f3d0", "#059669", "#022c22"], surface: "craters", delay: -2.5 },
  { id: "Puzzle", label: "Puzzle", glow: "#5b8cff", colors: ["#cfe0ff", "#2f5fe0", "#0b1b4d"], surface: "bands", delay: -0.8 },
  { id: "Adventure", label: "Adventure", glow: "#a3e635", colors: ["#ecfccb", "#4d9a0f", "#14290a"], surface: "continents", delay: -3.4 },
  { id: "Favorites", label: "Favorites", glow: "#ff477e", colors: ["#ffccd5", "#e01e5a", "#4a041f"], delay: -0.5, personal: true },
  { id: "Recent", label: "Recent", glow: "#a855f7", colors: ["#e9d5ff", "#9333ea", "#3b0764"], ring: true, delay: -3, personal: true },
];

interface Props {
  active: FilterId;
  counts: Record<FilterId, number>;
  loading: boolean;
  onSelect(id: FilterId): void;
}

export function PlanetNav({ active, counts, loading, onSelect }: Props) {
  const scroller = useRef<HTMLDivElement>(null);

  // Keep the active planet in view when the row scrolls sideways on small screens.
  useEffect(() => {
    const row = scroller.current;
    const button = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !button || row.scrollWidth <= row.clientWidth) return;
    const rowBox = row.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    row.scrollTo({ left: row.scrollLeft + box.left - rowBox.left - (rowBox.width - box.width) / 2, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Game sectors" className="mx-auto mt-8 max-w-[1300px]">
      <p className="text-center font-display text-[11px] font-medium tracking-[0.3em] text-muted uppercase">
        ✦ Choose Planetary Orbit ✦
      </p>
      <div ref={scroller} className="planet-scroller">
        <ul className="mx-auto flex w-max items-start px-3 sm:gap-1">
          {PLANETS.map((planet, i) => {
            const startsPersonal = planet.personal && !PLANETS[i - 1]?.personal;
            return (
              <li key={planet.id} className="flex items-start">
                {startsPersonal && <span className="mx-2 mt-3 h-14 w-px flex-none bg-primary/30 sm:mx-3" aria-hidden="true" />}
                <button
                  type="button"
                  className="planet"
                  aria-pressed={active === planet.id}
                  onClick={() => onSelect(planet.id)}
                  style={
                    {
                      "--glow": planet.glow,
                      "--g1": planet.colors[0],
                      "--g2": planet.colors[1],
                      "--g3": planet.colors[2],
                      "--delay": `${planet.delay}s`,
                    } as CSSProperties
                  }
                >
                  <span className="planet-orb" aria-hidden="true">
                    {planet.ring && <span className="planet-ring" />}
                    <span className="planet-sphere" data-surface={planet.surface} />
                    {planet.ring && <span className="planet-ring" data-half="front" />}
                  </span>
                  <span className="planet-name">{planet.label}</span>
                  <span className="planet-count">
                    {loading && !planet.personal ? "···" : counts[planet.id]}
                    <span className="sr-only"> games</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
