import { useEffect, useRef } from 'react';
import { guardForm } from '../../../src/lib/bot-check.ts';

/** Guards the plain form it sits in with Turnstile, and is where any challenge shows. */
export function BotCheck() {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = slot.current?.closest('form');
    if (!slot.current || !form) return;
    return guardForm(form, slot.current).stop;
  }, []);
  return <div ref={slot} />;
}
