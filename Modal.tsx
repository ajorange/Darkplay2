import { useRef, type ReactNode } from "react";
import { useDialog } from "../hooks/useDialog";
import { CloseIcon } from "./icons";

interface Props {
  labelledBy: string;
  onClose(): void;
  children: ReactNode;
}

export function Modal({ labelledBy, onClose, children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(panelRef, onClose);

  return (
    <div
      className="modal-backdrop"
      data-no-boom
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={panelRef} className="modal-panel" role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
          <CloseIcon width={16} height={16} />
        </button>
        {children}
      </div>
    </div>
  );
}
