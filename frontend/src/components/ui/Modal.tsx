import { X } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n/i18n";
import { IconButton } from "./Button";
import styles from "./Modal.module.css";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Buttons row; rendered inside the form so a submit button submits it. */
  footer?: ReactNode;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
}

/**
 * Built on the native <dialog>: focus trapping, Esc-to-close and the
 * backdrop come from the browser instead of hand-written JS.
 */
export function Modal({ open, onClose, title, children, footer, onSubmit }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        // a press that starts on the backdrop (the dialog element itself) closes it
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <form
          className={styles.box}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.(e);
          }}
        >
          <header className={styles.header}>
            <h2 className={styles.title}>{title}</h2>
            <IconButton label={t.common.close} onClick={onClose}>
              <X />
            </IconButton>
          </header>
          <div className={styles.body}>{children}</div>
          {footer && <footer className={styles.footer}>{footer}</footer>}
        </form>
      )}
    </dialog>
  );
}
