import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal, Toast } from '@/components/ui/overlay';
import { downloadFile } from '@/lib/reports';
import { useApp } from '@/state/app-store';

/** Confirm dialog, text-report preview and toast, driven by the app store. */
export function GlobalOverlays() {
  const { confirm, closeConfirm, preview, showPreview, toast, showToast } = useApp();
  return (
    <>
      {confirm && (
        <Modal
          label={confirm.title}
          onClose={closeConfirm}
          footer={
            <>
              <Button onClick={closeConfirm}>Cancel</Button>
              <Button
                data-autofocus
                variant={confirm.danger ? 'danger' : 'primary'}
                onClick={() => {
                  closeConfirm();
                  confirm.onConfirm();
                }}
              >
                {confirm.okLabel}
              </Button>
            </>
          }
        >
          <h3 className="m-0 text-base font-semibold">{confirm.title}</h3>
          <p className="m-0 text-[13px] text-muted-foreground">{confirm.body}</p>
        </Modal>
      )}

      {preview && (
        <Modal
          wide
          label={preview.title}
          onClose={() => showPreview(null)}
          footer={
            <>
              <Button onClick={() => showPreview(null)}>Close</Button>
              <Button
                onClick={() =>
                  navigator.clipboard
                    ?.writeText(preview.text)
                    .then(() => showToast('Report copied.'), () => showToast('Copy blocked by the browser.'))
                }
              >
                Copy
              </Button>
              <Button
                data-autofocus
                variant="primary"
                onClick={() =>
                  showToast(
                    downloadFile(preview.name, 'text/plain;charset=utf-8', preview.text)
                      ? 'Exported ' + preview.name
                      : 'The browser blocked the download.'
                  )
                }
              >
                <Download aria-hidden />
                Download .txt
              </Button>
            </>
          }
        >
          <h3 className="m-0 text-base font-semibold">{preview.title}</h3>
          <p className="m-0 font-mono text-[13px] text-muted-foreground">{preview.name}</p>
          <pre className="m-0 max-h-[60vh] overflow-auto whitespace-pre rounded-md border bg-muted p-3.5 font-mono text-[11.5px] leading-[15px] text-foreground">
            {preview.text}
          </pre>
        </Modal>
      )}

      {toast && <Toast text={toast} />}
    </>
  );
}
