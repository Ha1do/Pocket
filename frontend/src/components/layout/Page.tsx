import type { ReactNode } from "react";
import styles from "./Page.module.css";

/** Standard page frame: title on the left, actions on the right, content below. */
export function Page({
  title,
  subtitle,
  actions,
  toolbar,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {toolbar && <div className={styles.toolbar}>{toolbar}</div>}
      {children}
    </main>
  );
}

/** White rounded container used for page sections. */
export function Panel({
  title,
  count,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  count?: number;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className ? `${styles.panel} ${className}` : styles.panel}>
      {(title || actions) && (
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>
            {title}
            {count !== undefined && <span className={styles.count}>{count}</span>}
          </h2>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
