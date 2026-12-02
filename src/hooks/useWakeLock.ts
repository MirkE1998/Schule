import { useEffect } from 'react';

/** Bildschirm anlassen, solange `active` (z. B. Timer läuft). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let cancelled = false;
    const req = async () => {
      try { lock = await navigator.wakeLock.request('screen'); if (cancelled) lock.release(); } catch { /* nicht unterstützt */ }
    };
    req();
    const vis = () => document.visibilityState === 'visible' && req();
    document.addEventListener('visibilitychange', vis);
    return () => { cancelled = true; lock?.release().catch(() => {}); document.removeEventListener('visibilitychange', vis); };
  }, [active]);
}
