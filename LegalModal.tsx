import type { ReactNode } from "react";
import { Modal } from "./Modal";

export type LegalDoc = "privacy" | "terms" | "dmca" | "contact";

const CONTACT_EMAIL = "orangeisacoolboy@gmail.com";

const Mail = () => (
  <a className="font-bold text-neon underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>
    {CONTACT_EMAIL}
  </a>
);

const DOCS: Record<LegalDoc, { title: string; body: ReactNode }> = {
  privacy: {
    title: "Privacy Policy",
    body: (
      <>
        <p>DarkPlay respects your privacy. Third-party ad networks (like GameMonetize) may serve cookies.</p>
        <p>
          Games run in embedded frames served by their third-party publishers, which may set their own cookies while
          you play.
        </p>
        <p>
          Local storage is used solely on your device to remember your XP, rank, ship, sound setting, favorites,
          recent plays and a cached copy of the game list.
        </p>
      </>
    ),
  },
  terms: {
    title: "Terms of Service",
    body: <p>By accessing DarkPlay, you agree to play games for personal entertainment only.</p>,
  },
  dmca: {
    title: "DMCA / Copyright",
    body: (
      <p>
        All games are served via authorized APIs. For takedown requests: <Mail />.
      </p>
    ),
  },
  contact: {
    title: "Mission Control",
    body: (
      <p>
        Contact DarkPlay at:
        <br />
        <Mail />
      </p>
    ),
  },
};

export function LegalModal({ doc, onClose }: { doc: LegalDoc; onClose(): void }) {
  const { title, body } = DOCS[doc];
  return (
    <Modal labelledBy="legal-title" onClose={onClose}>
      <h2 id="legal-title" className="pr-10 font-display text-xl font-bold tracking-wide text-neon">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-[#b2aec9]">{body}</div>
    </Modal>
  );
}
