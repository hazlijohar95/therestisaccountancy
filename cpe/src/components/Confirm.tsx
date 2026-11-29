import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@base-ui/react/button";

/** Asks before an action that cannot be undone. Open while `open` is true; closing it any other way cancels. */
export function Confirm({ open, title, body, action, onCancel, onConfirm }: { open: boolean; title: string; body: string; action: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="backdrop" />
        <AlertDialog.Viewport className="dialog-viewport">
          <AlertDialog.Popup className="sheet sheet--alert" data-test="confirm">
            <AlertDialog.Title className="sheet__title">{title}</AlertDialog.Title>
            <AlertDialog.Description>{body}</AlertDialog.Description>
            <div className="sheet__actions">
              <AlertDialog.Close className="pill pill--ghost">Cancel</AlertDialog.Close>
              <Button className="pill pill--alert" onClick={onConfirm} data-test="confirm-action">
                {action}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
