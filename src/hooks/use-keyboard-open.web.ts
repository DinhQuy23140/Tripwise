import { useSyncExternalStore } from 'react';

const KEYBOARD_MIN = 140;
let open = false;
const listeners = new Set<() => void>();
let started = false;

/** Browsers do not report the keyboard; a field in focus with a much shorter visible area is the sign of it. */
function start() {
  const view = window.visualViewport;
  if (started || !view) return;
  started = true;
  let tallest = view.height;
  let width = view.width;
  const check = () => {
    if (Math.abs(view.width - width) > 40) {
      width = view.width;
      tallest = view.height;
    }
    tallest = Math.max(tallest, view.height);
    const field = document.activeElement?.matches('input, textarea') ?? false;
    const next = field && view.scale < 1.05 && tallest - view.height > KEYBOARD_MIN;
    // Safari keeps the page tall behind the keyboard, so the app takes the visible height itself.
    if (view.scale < 1.05) document.documentElement.style.setProperty('--app-height', next ? `${Math.round(view.height)}px` : '100dvh');
    if (next) {
      window.scrollTo(0, 0);
      document.activeElement?.scrollIntoView({ block: 'center' });
    }
    if (next === open) return;
    open = next;
    listeners.forEach((listener) => listener());
  };
  view.addEventListener('resize', check);
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useKeyboardOpen(): boolean {
  return useSyncExternalStore(subscribe, () => open, () => false);
}
