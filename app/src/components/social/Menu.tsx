import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * A small menu that opens from a button: the ⋯ beside a post, or a picker such as "All rooms". Built on <details>, so it
 * opens without a script. With one, it closes on a choice, on Escape and on a click anywhere else.
 * Items are links or buttons with the class menu-item. A dialog an item opens must sit outside the menu, because a
 * closed <details> hides everything inside it.
 */
export function Menu({ label, summary, className, children }: { label?: string; summary?: ReactNode; className?: string; children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const details = menu.current;
    if (!open || !details) return;
    const close = () => {
      details.open = false;
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !details.contains(event.target)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      details.querySelector('summary')?.focus();
    };
    /* Focus goes back to the menu's button first, so a dialog an item opens returns focus there when it closes. */
    const chose = (event: MouseEvent) => {
      if (!(event.target instanceof Element && event.target.closest('.menu-item'))) return;
      details.querySelector('summary')?.focus();
      close();
    };
    /* Only focus that lands somewhere else closes it. A click on an item that takes no focus (Safari) blurs to nothing, and must still reach the item. */
    const left = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !details.contains(event.relatedTarget)) close();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    details.addEventListener('click', chose);
    details.addEventListener('focusout', left);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      details.removeEventListener('click', chose);
      details.removeEventListener('focusout', left);
    };
  }, [open]);

  /* A CSS entrance never starts on content a closed <details> hid, so the click that opens the menu starts it. */
  const enter = () => {
    const el = panel.current;
    if (!el || menu.current?.open || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const style = getComputedStyle(el);
    el.animate([{ opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1 }], { duration: parseFloat(style.getPropertyValue('--motion-quick')), easing: style.getPropertyValue('--motion-ease') });
  };

  return (
    <details className={className ? `menu ${className}` : 'menu'} ref={menu} onToggle={(event) => setOpen(event.currentTarget.open)}>
      {summary ? (
        <summary className="menu-pick" onClick={enter}>
          {summary}
          <svg aria-hidden="true">
            <use href="#i-caret" />
          </svg>
        </summary>
      ) : (
        <summary className="menu-btn" aria-label={label} onClick={enter}>
          <svg aria-hidden="true">
            <use href="#i-more" />
          </svg>
        </summary>
      )}
      <div className="menu-panel" ref={panel}>
        {children}
      </div>
    </details>
  );
}

export function MenuButton({ icon, onClick, danger = false, children }: { icon: string; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button className={danger ? 'menu-item danger' : 'menu-item'} type="button" onClick={onClick}>
      <svg aria-hidden="true">
        <use href={`#${icon}`} />
      </svg>
      {children}
    </button>
  );
}
