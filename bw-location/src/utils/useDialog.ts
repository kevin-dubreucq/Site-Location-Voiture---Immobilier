import { useEffect, useRef } from 'react';

/*
 * Clavier dans une fenêtre : elle prend la main à l'ouverture, Tab reste à l'intérieur, Échap la ferme,
 * puis on revient au bouton de départ. Avec plusieurs fenêtres ouvertes, seule celle du dessus réagit.
 */
const stack: HTMLElement[] = [];

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]';
const focusable = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);

/** À étaler sur l'élément qui couvre l'écran. Sans `onEscape`, Échap ne ferme pas la fenêtre. */
export const useDialog = (open: boolean, label: string, onEscape?: () => void) => {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });

  useEffect(() => {
    const node = ref.current;
    if (!open || !node) return;
    // Un champ `autoFocus` a déjà pu prendre la main : le bouton de départ n'est alors plus connu
    const active = document.activeElement as HTMLElement | null;
    const opener = active && !node.contains(active) ? active : null;
    if (opener || !active) node.focus({ preventScroll: true });
    stack.push(node);

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== node || e.defaultPrevented) return;
      if (e.key === 'Escape' && latest.current) {
        e.preventDefault();
        latest.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusable(node);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      const outside = !node.contains(current);
      if (e.shiftKey && (outside || current === first || current === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || current === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(node), 1);
      const lost = !document.activeElement || document.activeElement === document.body || node.contains(document.activeElement);
      if (lost && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  return { ref, tabIndex: -1, role: 'dialog', 'aria-modal': true, 'aria-label': label } as const;
};
