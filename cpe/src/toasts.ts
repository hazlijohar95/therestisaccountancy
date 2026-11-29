import { Toast } from "@base-ui/react/toast";

/** One app-wide toast manager. Callers add toasts directly; the lazy toast layer subscribes to it. */
export const toasts = Toast.createToastManager();

/** A failure the member has to read to recover from, so it stays until dismissed. */
export const failure = (title: string, description?: string) => toasts.add({ title, description, type: "error", timeout: 0 });
