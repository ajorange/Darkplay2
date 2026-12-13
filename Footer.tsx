import type { LegalDoc } from "./LegalModal";

const LINKS: { doc: LegalDoc; label: string }[] = [
  { doc: "privacy", label: "Privacy Policy" },
  { doc: "terms", label: "Terms of Service" },
  { doc: "dmca", label: "DMCA / Copyright" },
  { doc: "contact", label: "Contact Us" },
];

export function Footer({ onOpenLegal }: { onOpenLegal(doc: LegalDoc): void }) {
  return (
    <footer className="mt-20 border-t border-primary/20 bg-deck/85 px-5 pt-11 pb-8 text-center">
      <p className="logo justify-center">
        DARK<span>PLAY</span>
      </p>
      <p className="mt-2 text-muted">The Cosmic Web Arcade. Curated by Astro.</p>

      <nav aria-label="Legal" className="my-6 flex flex-wrap justify-center gap-x-6 gap-y-2">
        {LINKS.map((link) => (
          <button
            key={link.doc}
            type="button"
            className="rounded px-1 py-1.5 font-display text-xs font-medium tracking-wider text-muted transition-colors hover:text-neon"
            onClick={() => onOpenLegal(link.doc)}
          >
            {link.label}
          </button>
        ))}
      </nav>

      <p className="mx-auto max-w-[650px] text-[15px] leading-relaxed text-dim">
        DarkPlay does not claim ownership of games embedded from third-party publisher networks.
        <br />© 2026 DarkPlay Arcade. Built for web gaming.
      </p>
    </footer>
  );
}
