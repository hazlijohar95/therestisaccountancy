import { Button } from "@base-ui/react/button";
import type { Course } from "../domain/types.ts";
import { toasts } from "../toasts.ts";
import { Share } from "./Icons.tsx";

/** The browser's own share sheet where it has one, and otherwise the course's address on the clipboard. */
export function ShareButton({ course }: { course: Course }) {
  const share = async () => {
    const url = `${location.origin}/course/${course.id}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: course.title, text: course.dek, url });
      } catch (error) {
        // Closing the share sheet is a choice, not a failure.
        if (!(error instanceof DOMException && error.name === "AbortError")) toasts.add({ title: "Couldn’t share the course", type: "error" });
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toasts.add({ title: "Link copied", description: "Only club members can open it." });
    } catch {
      toasts.add({ title: "Couldn’t copy the link", description: url, type: "error" });
    }
  };
  return (
    <Button className="pill pill--ghost" onClick={() => void share()} data-test="share">
      <Share width={18} height={18} /> Share
    </Button>
  );
}
