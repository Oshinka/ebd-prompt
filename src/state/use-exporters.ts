import { useCallback } from 'react';
import { exportPdf, type PdfSection } from '@/lib/pdf';
import { downloadFile } from '@/lib/reports';
import { useApp } from './app-store';

/** File exports that report the outcome with a toast. */
export function useExporters() {
  const { showToast } = useApp();
  const download = useCallback(
    (name: string, mime: string, text: string) =>
      showToast(downloadFile(name, mime, text) ? 'Exported ' + name : 'The browser blocked the download.'),
    [showToast]
  );
  const pdf = useCallback(
    async (title: string, meta: string[], sections: PdfSection[], filename: string) => {
      try {
        await exportPdf(title, meta, sections, filename);
        showToast('Exported ' + filename);
      } catch (e) {
        showToast('PDF export failed: ' + (e instanceof Error ? e.message : String(e)));
      }
    },
    [showToast]
  );
  return { download, pdf };
}
