"use client";

import { useEffect, useRef } from "react";
import { StopIcon } from "./Icons";

export interface StopConfirmDialogProps {
  readonly open: boolean;
  readonly codespaceName: string | null;
  readonly pending: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function StopConfirmDialog({
  open,
  codespaceName,
  pending,
  onCancel,
  onConfirm,
}: StopConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="stop-dialog-title"
      aria-describedby="stop-dialog-desc"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) {
          onCancel();
        }
      }}
    >
      <div className="dialog-body">
        <h2 id="stop-dialog-title" className="dialog-title">
          Stop Antigravity Codespace?
        </h2>
        <p id="stop-dialog-desc" className="dialog-description">
          This shuts down{" "}
          {codespaceName ? (
            <code className="inline-code">{codespaceName}</code>
          ) : (
            "the virtual machine"
          )}{" "}
          and ends any active remote-control session on{" "}
          <code className="inline-code">codespace-cloudbox</code>. Running
          processes will terminate while files on disk stay intact.
        </p>
      </div>
      <div className="dialog-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pending}
          onClick={onCancel}
          data-haptic="tap"
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger-solid btn-with-icon"
          disabled={pending}
          onClick={onConfirm}
          data-haptic="warn"
        >
          <StopIcon />
          <span>{pending ? "Stopping…" : "Stop codespace"}</span>
        </button>
      </div>
    </dialog>
  );
}
