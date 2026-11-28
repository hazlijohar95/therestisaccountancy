import { useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useRef, useState } from 'react';
import { wireField } from '../lib/form.ts';
import { failureOf, refused, type Outcome } from '../lib/outcome.ts';

type Refusal = Extract<Outcome<unknown>, { readonly ok: false }>;

/** What a form says when the server could not be reached or broke: no field to fix, so the way out is to try again. */
export const UNREACHABLE = 'Couldn’t reach the server. Check your connection and try again.';

/**
 * When the page's loaders run again after an answer. 'success' redraws what a success changed. 'always' also redraws
 * after a refusal, for pages where a refusal can mean the data moved on (someone else decided it first). 'never' is
 * for a form that shows its own answer, or that leaves the page.
 */
export type Refresh = 'success' | 'always' | 'never';

/**
 * Runs a form's server function from a button or form, in place: busy while it runs, the refusal if there is one, and
 * the page's loaders run again as refresh says. A form that takes the form ref has its first invalid field focused
 * when a refusal comes back.
 */
export function useAction<I, R extends Outcome<unknown>>(fn: (options: { data: I }) => Promise<R>, { refresh = 'success' }: { refresh?: Refresh } = {}) {
  const call = useServerFn(fn);
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  useEffect(() => {
    if (refusal) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusal]);

  /**
   * The outcome, once the page has redrawn with it. A second press while one runs is ignored, so it answers null. A
   * request that fails (no connection, a server error) answers as a refusal saying so, never in silence.
   */
  const run = async (data: I): Promise<R | Outcome<never> | null> => {
    if (busy) return null;
    setBusy(true);
    try {
      const outcome = await call({ data });
      setRefusal(outcome.ok ? null : outcome);
      if (refresh === 'always' || (refresh === 'success' && outcome.ok)) await router.invalidate();
      return outcome;
    } catch {
      const outcome = refused(UNREACHABLE);
      setRefusal(outcome.ok ? null : outcome);
      return outcome;
    } finally {
      setBusy(false);
    }
  };

  /** One field wired to the refusal. Its error shows in the element with id, `${name}-error` unless given. */
  const field = (name: string, { id = `${name}-error`, hint }: { id?: string; hint?: string } = {}) => wireField(refusal?.fields[name], { id, hint });

  return { form, run, busy, refusal, failure: failureOf(refusal), field, clear: () => setRefusal(null) };
}
