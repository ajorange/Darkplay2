import type { ReactNode } from "react";

export interface Ship {
  id: string;
  name: string;
  /** Exhaust + explosion colours. */
  trail: [string, string, string];
  /** XP needed before the ship can be equipped (0 = always available). */
  unlockXP: number;
  /** "nose": the tip of the ship is the click point and it turns to face travel. */
  hotspot: "nose" | "center";
  art: ReactNode;
}

/** Sentinel id for "no ship, use the system cursor". */
export const NO_SHIP = "none";
export const DEFAULT_TRAIL: [string, string, string] = ["#9b5cf6", "#ff477e", "#00f0ff"];

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    {children}
  </svg>
);

export const SHIPS: Ship[] = [
  {
    id: "pioneer",
    name: "The Pioneer",
    trail: ["#ffea00", "#ff6600", "#9b5cf6"],
    unlockXP: 0,
    hotspot: "nose",
    art: svg(
      <>
        <path d="M20 2 Q28 14 26 28 L14 28 Q12 14 20 2 Z" fill="#ffffff" />
        <path d="M20 2 Q28 14 26 28 L20 28 Z" fill="#cfc8ee" />
        <path d="M14 20 L6 29 L14 28 Z" fill="#9b5cf6" />
        <path d="M26 20 L34 29 L26 28 Z" fill="#ff477e" />
        <circle cx="20" cy="14" r="4.5" fill="#06050c" stroke="#00f0ff" strokeWidth="1.5" />
        <rect x="17" y="28" width="6" height="3" rx="1.5" fill="#ffaa00" />
      </>,
    ),
  },
  {
    id: "phantom",
    name: "Crimson Phantom",
    trail: ["#ff0055", "#ff477e", "#9d0208"],
    unlockXP: 0,
    hotspot: "nose",
    art: svg(
      <>
        <path d="M20 2 L28 26 L20 23 L12 26 Z" fill="#1b121e" stroke="#ff0055" strokeWidth="1.5" />
        <path d="M12 18 L2 28 L12 25 Z" fill="#ff0055" />
        <path d="M28 18 L38 28 L28 25 Z" fill="#ff0055" />
        <circle cx="20" cy="13" r="3" fill="#ff477e" />
      </>,
    ),
  },
  {
    id: "saucer",
    name: "Alien Saucer",
    trail: ["#00ff88", "#00f0ff", "#a2f5ff"],
    unlockXP: 0,
    hotspot: "center",
    art: svg(
      <>
        <ellipse cx="20" cy="20" rx="18" ry="7" fill="#142820" stroke="#00ff88" strokeWidth="2" />
        <ellipse cx="20" cy="16" rx="9" ry="8" fill="#00ff88" opacity="0.6" />
        <circle cx="12" cy="21" r="1.5" fill="#ffffff" />
        <circle cx="20" cy="22" r="1.5" fill="#ffffff" />
        <circle cx="28" cy="21" r="1.5" fill="#ffffff" />
      </>,
    ),
  },
  {
    id: "striker",
    name: "Solar Striker",
    trail: ["#ffb703", "#fb8500", "#ffffff"],
    unlockXP: 0,
    hotspot: "nose",
    art: svg(
      <>
        <polygon points="20,2 29,28 20,22 11,28" fill="#fb8500" stroke="#ffb703" strokeWidth="2" />
        <polygon points="20,5 24,18 20,15 16,18" fill="#ffea00" />
      </>,
    ),
  },
  {
    id: "lancer",
    name: "Ion Lancer",
    trail: ["#00f0ff", "#7df9ff", "#9b5cf6"],
    unlockXP: 100,
    hotspot: "nose",
    art: svg(
      <>
        <path d="M20 2 L24 20 L22 30 L18 30 L16 20 Z" fill="#0b1f2a" stroke="#00f0ff" strokeWidth="1.5" />
        <path d="M16 16 L7 27 L16 24 Z" fill="#00f0ff" opacity="0.85" />
        <path d="M24 16 L33 27 L24 24 Z" fill="#00f0ff" opacity="0.85" />
        <path d="M20 7 L22 16 L18 16 Z" fill="#b8fbff" />
      </>,
    ),
  },
  {
    id: "manta",
    name: "Void Manta",
    trail: ["#c084fc", "#9b5cf6", "#ff477e"],
    unlockXP: 600,
    hotspot: "nose",
    art: svg(
      <>
        <path
          d="M20 2 C24 10 36 16 38 26 C31 23 25 24 20 31 C15 24 9 23 2 26 C4 16 16 10 20 2 Z"
          fill="#1e0b36"
          stroke="#c084fc"
          strokeWidth="1.5"
        />
        <path d="M20 8 C22 13 25 16 26 20 L20 24 L14 20 C15 16 18 13 20 8 Z" fill="#9b5cf6" />
        <circle cx="20" cy="15" r="2" fill="#ff477e" />
      </>,
    ),
  },
  {
    id: "sovereign",
    name: "Star Sovereign",
    trail: ["#ffb703", "#fff3b0", "#ff477e"],
    unlockXP: 1000,
    hotspot: "nose",
    art: svg(
      <>
        <path
          d="M20 2 L25 14 L37 20 L26 23 L23 31 L17 31 L14 23 L3 20 L15 14 Z"
          fill="#2a1c05"
          stroke="#ffb703"
          strokeWidth="1.5"
        />
        <path d="M20 6 L23 16 L20 26 L17 16 Z" fill="#ffd166" />
        <circle cx="20" cy="15" r="2.4" fill="#fff8e1" />
      </>,
    ),
  },
];

/** Resolve the saved ship id to a ship the player is allowed to fly. */
export function resolveShip(id: string, xp: number): Ship | null {
  if (id === NO_SHIP) return null;
  const ship = SHIPS.find((s) => s.id === id);
  return ship && xp >= ship.unlockXP ? ship : SHIPS[0];
}
