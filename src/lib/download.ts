/**
 * Datei speichern. Auf iPad/iPhone (v. a. als Homescreen-App) ist das Teilen-Menü
 * zuverlässiger („In Dateien sichern“), sonst klassischer Download.
 */
export async function saveFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
