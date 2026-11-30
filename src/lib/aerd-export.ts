import { SUPPORT_EMAIL } from './aerd-data';
import { Capacitor } from '@capacitor/core';
import { toast } from 'sonner';

export async function exportFile(content: BlobPart, name: string, type: string) {
  const blob = new Blob([content], { type });
  if (!Capacitor.isNativePlatform()) {
    // Phone browsers: open the share sheet over the app so a PDF never replaces the page.
    const file = typeof File === 'function' ? new File([blob], name, { type }) : null;
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    if (file && touch && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (error) { if (error instanceof Error && error.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.target = '_blank'; a.rel = 'noopener'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return;
  }
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  const { Share } = await import('@capacitor/share');
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') { reject(new Error('Could not prepare file')); return; }
      resolve(reader.result.split(',')[1] ?? '');
    };
    reader.onerror = () => reject(new Error('Could not prepare file'));
    reader.readAsDataURL(blob);
  });
  // Reuse this cache filename; keep it available until the receiving app reads it.
  const path = `aerdaily-exports/${name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const { uri } = await Filesystem.writeFile({ path, data, directory: Directory.Cache, recursive: true });
  try {
    await Share.share({ files: [uri] });
  } catch (error) {
    // Closing the share sheet without choosing a destination is not an export failure.
    if (!(error instanceof Error) || !/cancel|dismiss/i.test(error.message)) throw error;
  }
}

export function download(content: BlobPart, name: string, type: string) {
  void exportFile(content, name, type).catch(() => toast.error('Could not share the file. Please try again.'));
}

export function suggestionEmail(message: string) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Feature suggestion for BroncDaily')}&body=${encodeURIComponent(message)}`;
}