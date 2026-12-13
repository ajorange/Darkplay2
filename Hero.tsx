import type { RefObject } from "react";
import { BoltIcon, CloseIcon, SearchIcon } from "./icons";

export interface AstroLine {
  id: number;
  text: string;
}

interface Props {
  query: string;
  searchRef: RefObject<HTMLInputElement | null>;
  astro: AstroLine;
  warping: boolean;
  canWarp: boolean;
  onQuery(value: string): void;
  onSubmitSearch(): void;
  onWarp(): void;
  onPokeAstro(): void;
}

export function Hero({ query, searchRef, astro, warping, canWarp, onQuery, onSubmitSearch, onWarp, onPokeAstro }: Props) {
  return (
    <section className="px-4 pt-10 pb-2 sm:px-6 sm:pt-14">
      <div className="mx-auto grid max-w-[1100px] items-center gap-8 md:grid-cols-[minmax(0,1fr)_14rem] md:gap-12">
        <div className="text-center md:text-left">
          <p className="hero-badge">Zero gravity · Instant arcade</p>
          <h1 className="mt-4 font-display text-[clamp(1.9rem,5.2vw,3.4rem)] leading-[1.1] font-black tracking-wide text-balance">
            PLAY BROWSER GAMES <span className="hero-gradient">ACROSS THE GALAXY.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted md:mx-0">
            Fly between planetary sectors or engage Warp Drive into instant random action.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center md:flex-col md:items-stretch lg:flex-row lg:items-center">
            <form
              role="search"
              className="search relative flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitSearch();
              }}
            >
              <label htmlFor="game-search" className="sr-only">
                Search games
              </label>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-neon" />
              <input
                id="game-search"
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                placeholder="Search games, tags, sectors…"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
              />
              <div className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center">
                {query ? (
                  <button
                    type="button"
                    className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-primary/30 hover:text-white"
                    aria-label="Clear search"
                    onClick={() => {
                      onQuery("");
                      searchRef.current?.focus();
                    }}
                  >
                    <CloseIcon width={16} height={16} />
                  </button>
                ) : (
                  <kbd className="kbd max-md:hidden" title="Press / to search" aria-hidden="true">
                    /
                  </kbd>
                )}
              </div>
            </form>

            <button type="button" className="btn-warp" onClick={onWarp} disabled={!canWarp || warping}>
              <BoltIcon width={16} height={16} />
              {warping ? "WARPING…" : "WARP DRIVE · RANDOM"}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 md:flex-col md:gap-4">
          <button
            type="button"
            className="mascot-btn w-24 flex-none rounded-3xl md:w-40 lg:w-44"
            onClick={onPokeAstro}
            aria-label="Astro, your co-pilot. Press for a tip"
          >
            <Astro />
          </button>
          <div className="speech max-w-64 min-h-[3.6rem] flex-1 content-center md:w-full md:flex-none md:text-center" role="status">
            <p key={astro.id} className="speech-pop">
              <span className="text-primary-hi">Astro:</span> {astro.text}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Astro, the original mascot — now with flickering thrusters and a blinking beacon. */
function Astro() {
  return (
    <svg className="mascot" viewBox="0 0 200 220" fill="none" overflow="visible" aria-hidden="true">
      <defs>
        <linearGradient id="visorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9b5cf6" />
          <stop offset="50%" stopColor="#ff477e" />
          <stop offset="100%" stopColor="#00f0ff" />
        </linearGradient>
        <linearGradient id="suitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2a2542" />
          <stop offset="100%" stopColor="#12101e" />
        </linearGradient>
      </defs>
      <path className="mascot-flame" d="M54 158 Q61 200 68 158 Z" fill="#00f0ff" opacity="0.85" />
      <path className="mascot-flame" d="M132 158 Q139 200 146 158 Z" fill="#00f0ff" opacity="0.85" />
      <rect x="50" y="110" width="22" height="50" rx="10" fill="#3b315c" />
      <rect x="128" y="110" width="22" height="50" rx="10" fill="#3b315c" />
      <path d="M60 110 Q100 95 140 110 L145 170 Q100 180 55 170 Z" fill="url(#suitGrad)" stroke="#4a3b70" strokeWidth="3" />
      <circle cx="100" cy="135" r="12" fill="#141122" stroke="#9b5cf6" strokeWidth="2" />
      <polygon points="100,128 107,139 93,139" fill="#00f0ff" />
      <path d="M58 115 Q35 135 48 155 Q55 145 62 130 Z" fill="#25203b" stroke="#4a3b70" strokeWidth="2" />
      <path d="M142 115 Q165 135 152 155 Q145 145 138 130 Z" fill="#25203b" stroke="#4a3b70" strokeWidth="2" />
      <circle cx="100" cy="65" r="48" fill="#1b172d" stroke="#5a4785" strokeWidth="4" />
      <circle cx="100" cy="65" r="44" fill="#0e0c18" />
      <rect x="68" y="45" width="64" height="42" rx="18" fill="url(#visorGrad)" />
      <ellipse cx="88" cy="54" rx="14" ry="5" fill="#ffffff" opacity="0.4" />
      <line x1="100" y1="17" x2="100" y2="5" stroke="#9b5cf6" strokeWidth="3" />
      <circle cx="100" cy="5" r="5" fill="#ff477e" />
      <circle className="mascot-beacon" cx="100" cy="5" r="9" fill="#ff477e" opacity="0.35" />
      <polygon points="30,40 33,48 41,51 33,54 30,62 27,54 19,51 27,48" fill="#ff477e" opacity="0.7" />
      <polygon points="170,80 172,85 177,87 172,89 170,94 168,89 163,87 168,85" fill="#00f0ff" opacity="0.8" />
    </svg>
  );
}
