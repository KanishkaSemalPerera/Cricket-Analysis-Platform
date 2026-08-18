import { useEffect } from 'react';

// Fast-entry shortcuts for the analyst: 0-6 = runs, W = wicket toggle, E = extras toggle
export function useKeyboardShortcuts(handlers, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (/^[0-6]$/.test(e.key) && handlers.onRun) {
        handlers.onRun(Number(e.key));
      } else if (e.key.toLowerCase() === 'w' && handlers.onWicketToggle) {
        handlers.onWicketToggle();
      } else if (e.key.toLowerCase() === 'e' && handlers.onExtrasToggle) {
        handlers.onExtrasToggle();
      } else if (e.key === 'Enter' && handlers.onSubmit) {
        handlers.onSubmit();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers, enabled]);
}
