import { useId, useRef, useState, type ReactNode } from 'react';

/**
 * A dialog that asks before something that cannot be undone, such as deleting a post, and how to open it. The page puts
 * the dialog outside any menu, and the menu item calls open.
 */
export function useConfirm({ title, body, confirm, onConfirm }: { title: string; body: string; confirm: string; onConfirm: () => Promise<void> }): { open: () => void; dialog: ReactNode } {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const titleId = useId();
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      dialog.current?.close();
    }
  };
  return {
    open: () => dialog.current?.showModal(),
    dialog: (
      <dialog className="modal card ask-dialog" ref={dialog} aria-labelledby={titleId} onCancel={(event) => busy && event.preventDefault()}>
        <h2 className="head" id={titleId}>
          {title}
        </h2>
        <p>{body}</p>
        <div className="actions">
          <button className="btn sm ghost" type="button" onClick={() => dialog.current?.close()} disabled={busy}>
            Cancel
          </button>
          <button className="btn sm danger" type="button" onClick={run} disabled={busy}>
            {confirm}
          </button>
        </div>
      </dialog>
    ),
  };
}
