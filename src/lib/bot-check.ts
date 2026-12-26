/*
 * Cloudflare Turnstile on the public forms that send email. Its script comes from Cloudflare, so it loads only once
 * someone starts on one of these forms. Most people never see it: it asks for a click only when it is unsure. It puts a
 * one-use token in the form, which src/server/bot-check.ts checks.
 */
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SITE_KEY = '0x4AAAAAAHB-jg0Nv2ojTRZu';
/** Cloudflare's published key that always passes. The real one refuses local addresses. */
const LOCAL_KEY = '1x00000000000000000000AA';

interface Turnstile {
  render(
    slot: HTMLElement,
    options: {
      sitekey: string;
      appearance: 'interaction-only';
      callback: () => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    },
  ): string | null | undefined;
  reset(id: string): void;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile | null> | null = null;

/** Turnstile's script, fetched once a page. Null when it is blocked or offline; the next form to ask tries again. */
const load = () =>
  (loading ??= new Promise<Turnstile | null>((resolve) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.addEventListener('load', () => resolve(window.turnstile ?? null));
    script.addEventListener('error', () => {
      loading = null;
      script.remove();
      resolve(null);
    });
    document.head.appendChild(script);
  }));

export interface FormGuard {
  /** Gets a new token. A token works once, so call this before the same form posts again without a page load. */
  reset(): void;
  stop(): void;
}

/**
 * Checks whoever fills in the form, showing any challenge in the slot. A form sent before the check is done waits for
 * it. If the check cannot run, the form goes anyway and the server says why it was refused.
 */
export function guardForm(form: HTMLFormElement, slot: HTMLElement): FormGuard {
  const listening = new AbortController();
  const { signal } = listening;
  let widget: { readonly api: Turnstile; readonly id: string } | null = null;
  let started = false;
  let settled = false;
  let held = false;

  const settle = () => {
    settled = true;
    if (!held) return;
    held = false;
    form.requestSubmit();
  };
  const unsettle = () => {
    settled = false;
  };
  const start = async () => {
    if (started) return;
    started = true;
    const api = await load();
    if (signal.aborted) return;
    const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const id = api?.render(slot, {
      sitekey: local ? LOCAL_KEY : SITE_KEY,
      appearance: 'interaction-only',
      callback: settle,
      'expired-callback': unsettle,
      'error-callback': settle,
    });
    if (api && id) widget = { api, id };
    else settle();
  };

  form.addEventListener('focusin', start, { signal });
  form.addEventListener(
    'submit',
    (event) => {
      if (settled) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      held = true;
      void start();
    },
    { capture: true, signal },
  );
  /* A field focused on load had its focus event before this ran. */
  if (form.contains(document.activeElement)) void start();

  const reset = () => {
    if (!widget) return;
    unsettle();
    widget.api.reset(widget.id);
  };
  /* Going back to a page the browser kept brings back the token its form already spent. */
  window.addEventListener('pageshow', (event) => event.persisted && reset(), { signal });

  return {
    reset,
    stop() {
      listening.abort();
      if (widget) widget.api.remove(widget.id);
    },
  };
}
