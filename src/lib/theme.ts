/** Design-Modus liegt bewusst unverschlüsselt in localStorage (keine Personendaten),
 *  damit schon der Sperrbildschirm im richtigen Modus erscheint. */
export type Theme = 'system' | 'light' | 'dark';
const KEY = 'pfiff.theme';

export function getTheme(): Theme {
  try { return (localStorage.getItem(KEY) as Theme) || 'system'; } catch { return 'system'; }
}

export function applyTheme(t: Theme = getTheme()) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#f8fafc');
}

export function setTheme(t: Theme) {
  try { localStorage.setItem(KEY, t); } catch { /* egal */ }
  applyTheme(t);
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
