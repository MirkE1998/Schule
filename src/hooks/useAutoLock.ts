import { useEffect } from 'react';
import { getState, lock } from '../db/store';

let holds = 0;
/** Auto-Sperre vorübergehend aussetzen (z. B. während der Zirkeltimer läuft). */
export function holdAutoLock() {
  holds++;
  let released = false;
  return () => { if (!released) { released = true; holds--; } };
}

let last = Date.now();
export const markActivity = () => { last = Date.now(); };

export function useAutoLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    last = Date.now();
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, markActivity, { passive: true, capture: true }));
    const check = () => {
      if (holds > 0) { last = Date.now(); return; }
      const minutes = getState().settings.autoLockMinutes || 5;
      if (Date.now() - last > minutes * 60_000) lock();
    };
    const t = setInterval(check, 5000);
    const vis = () => (document.visibilityState === 'visible' ? check() : undefined);
    document.addEventListener('visibilitychange', vis);
    return () => {
      events.forEach((e) => window.removeEventListener(e, markActivity, { capture: true }));
      clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [active]);
}
