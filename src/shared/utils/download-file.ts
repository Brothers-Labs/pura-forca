import { Platform } from 'react-native';

/** Saving a generated file is only offered where the browser can download it. */
export const canDownloadFiles = Platform.OS === 'web';

/** Web: hands a generated text file to the browser's download, without any server round trip. */
export function downloadTextFile(fileName: string, content: string, mimeType: string): void {
  if (!canDownloadFiles || typeof document === 'undefined') return;
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  // Released after the click has started the download.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
