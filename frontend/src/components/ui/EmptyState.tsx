import type { ReactNode } from "react";
import { useI18n } from "../../i18n/i18n";
import styles from "./EmptyState.module.css";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon, title, children, action }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <div className={styles.icon}>{icon}</div>
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.text}>{children}</p>}
      {action}
    </div>
  );
}

export function LoadingState() {
  const { t } = useI18n();
  return (
    <div className={styles.loading} role="status">
      <span className={styles.dot} />
      <span className={styles.dot} />
      <span className={styles.dot} />
      <span className="visually-hidden">{t.common.loading}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div className={styles.empty} role="alert">
      <p className={styles.title}>{t.common.loadFailed}</p>
      <p className={styles.text}>{t.common.loadFailedHint(error.message)}</p>
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          {t.common.retry}
        </button>
      )}
    </div>
  );
}
