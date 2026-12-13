import { rankProgress } from "../lib/ranks";
import { MeteorIcon, MuteIcon, RocketIcon, VolumeIcon } from "./icons";

export interface XPGain {
  id: number;
  amount: number;
}

interface Props {
  xp: number;
  gains: XPGain[];
  defenseOn: boolean;
  sfxOn: boolean;
  onHome(): void;
  onToggleDefense(): void;
  onOpenHangar(): void;
  onToggleSfx(): void;
}

export function Header({ xp, gains, defenseOn, sfxOn, onHome, onToggleDefense, onOpenHangar, onToggleSfx }: Props) {
  const { rank, next, pct, toNext } = rankProgress(xp);
  const rankSummary = next ? `${toNext} XP to ${next.title}` : "Maximum rank reached";
  // Keep the badge a predictable width however much XP piles up.
  const xpLabel = xp >= 10000 ? `${Math.floor(xp / 1000)}K` : String(xp);

  return (
    <header className="sticky top-0 z-40 border-b border-primary/20 bg-deck/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-[1300px] items-center gap-2 px-3 min-[381px]:px-4 sm:gap-3 sm:px-6">
        <a
          href="#top"
          className="logo"
          aria-label="DarkPlay home"
          onClick={(e) => {
            e.preventDefault();
            onHome();
          }}
        >
          DARK<span>PLAY</span>
        </a>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            className="xp-badge"
            onClick={onOpenHangar}
            title={`${rankSummary}. Open the hangar`}
            aria-label={`Rank ${rank.title}, ${xp} XP. ${rankSummary}. Open the hangar`}
          >
            <span className="font-black text-gold max-[380px]:hidden">
              <span className="max-md:hidden">{rank.title} </span>
              <span aria-hidden="true">{rank.emoji}</span>
            </span>
            <span className="xp-bar w-[60px] max-[520px]:hidden">
              <span style={{ width: `${pct}%` }} />
            </span>
            <span className="tabular-nums text-neon">{xpLabel} XP</span>
            {gains.map((gain) => (
              <span key={gain.id} className="xp-gain" aria-hidden="true">
                +{gain.amount}
              </span>
            ))}
          </button>

          <button
            type="button"
            className="btn-cyber btn-defense"
            aria-pressed={defenseOn}
            onClick={onToggleDefense}
            title="Meteor defense mini-game"
          >
            <MeteorIcon />
            <span className="max-lg:sr-only">Defense: {defenseOn ? "Online" : "Off"}</span>
          </button>

          <button type="button" className="btn-cyber max-[430px]:hidden" onClick={onOpenHangar} title="Ship hangar">
            <RocketIcon />
            <span className="max-lg:sr-only">Hangar</span>
          </button>

          <button
            type="button"
            className="btn-cyber"
            aria-pressed={sfxOn}
            onClick={onToggleSfx}
            title={sfxOn ? "Mute sound effects" : "Turn sound effects on"}
          >
            {sfxOn ? <VolumeIcon /> : <MuteIcon />}
            <span className="max-lg:sr-only">{sfxOn ? "SFX" : "Muted"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
