import { Toggle } from "@base-ui/react/toggle";
import type { Course } from "../domain/types.ts";
import { useActions, useAppState } from "../state.tsx";
import { failure } from "../toasts.ts";
import { Bookmark } from "./Icons.tsx";

/** Saves a course for later, or takes it off the saved list. The server's list is the truth, so the button follows it. */
export function SaveButton({ course, label = false }: { course: Course; label?: boolean }) {
  const { saved } = useAppState();
  const { toggleSaved } = useActions();
  const on = saved.includes(course.id);
  return (
    <Toggle
      className={label ? "pill pill--ghost saver saver--label" : "saver"}
      pressed={on}
      onPressedChange={() => {
        toggleSaved(course.id).catch((error: unknown) => {
          failure("Couldn’t update your saved courses", error instanceof Error ? error.message : "Try again.");
        });
      }}
      aria-label={`Save ${course.title} for later`}
      data-test={`save-${course.id}`}
    >
      <Bookmark width={label ? 18 : 20} height={label ? 18 : 20} filled={on} />
      {label && (on ? "Saved" : "Save")}
    </Toggle>
  );
}
