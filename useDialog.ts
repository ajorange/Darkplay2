import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

interface Options {
  /** Keep Tab cycling inside the dialog. Off for the game player so Tab can reach the game frame. */
  trapFocus?: boolean;
}

/**
 * Shared dialog behaviour: Escape closes, the page behind stops scrolling,
 * focus moves in on open and returns to where it was on close.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, onClose: () => void, { trapFocus = true }: Options = {}) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Lock page scroll; pad by the scrollbar's width so nothing shifts sideways.
    const root = document.documentElement;
    const previousOverflow = root.style.overflowY;
    const previousPadding = root.style.paddingRight;
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflowY = "hidden";
    // Real scrollbars are ~8–20px; ignore anything else (e.g. a zoomed mobile viewport).
    if (scrollbar > 0 && scrollbar <= 40) root.style.paddingRight = `${scrollbar}px`;
    node.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !trapFocus) return;
      const items = node.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflowY = previousOverflow;
      root.style.paddingRight = previousPadding;
      previous?.focus({ preventScroll: true });
    };
  }, [ref, trapFocus]);
}
