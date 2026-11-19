import type { Subject } from "../../api/types";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import type { AbsenceSummary, PartSummary } from "../../lib/study";
import { gradeSummary, roundPoints } from "../../lib/study";
import type { Assessment } from "../../api/types";
import styles from "./Study.module.css";

const pct = (value: number, max: number) => `${Math.min(100, Math.max(0, (value / max) * 100))}%`;

/** Earned points as a bar, ungraded-but-planned points hatched, and the minimum as a tick. */
export function PointsBar({
  label,
  part,
  min,
  reached,
  detailed,
}: {
  label: string;
  part: PartSummary;
  min?: number | null;
  reached?: boolean | null;
  detailed?: boolean;
}) {
  const { t } = useI18n();
  const s = t.study;
  const lost = roundPoints(part.graded - part.earned);

  const notes: string[] = [];
  if (min !== null && min !== undefined) {
    notes.push(reached ? s.creditReached : s.creditMissing(roundPoints(min - part.earned)));
  }
  if (detailed) {
    if (part.open > 0) notes.push(s.stillOpen(part.open));
    if (lost > 0) notes.push(s.lost(lost));
    if (part.gradedCount === 0 && part.open === 0) notes.push(s.notGraded);
  }

  return (
    <div className={styles.metric}>
      <div className={styles.metricHead}>
        <span className={styles.metricLabel}>{label}</span>
        <span className={styles.metricValue}>
          {part.earned}
          <small> / {part.max}</small>
          {min !== null && min !== undefined && <small> · {s.min(min)}</small>}
        </span>
      </div>
      <div className={styles.bar}>
        <div className={cx(styles.barFill, reached && styles.reached)} style={{ width: pct(part.earned, part.max) }} />
        {detailed && part.open > 0 && (
          <div
            className={styles.barOpen}
            style={{ left: pct(part.earned, part.max), width: pct(part.open, part.max) }}
          />
        )}
        {min !== null && min !== undefined && <div className={styles.barMin} style={{ left: pct(min, part.max) }} />}
      </div>
      {notes.length > 0 && (
        <span className={cx(styles.metricNote, reached && styles.success)}>{notes.join(" · ")}</span>
      )}
    </div>
  );
}

export function AbsenceDots({ summary }: { summary: AbsenceSummary }) {
  const { t } = useI18n();
  const slots = Math.max(summary.limit, summary.count);
  return (
    <div className={styles.metric}>
      <div className={styles.metricHead}>
        <span className={styles.metricLabel}>{t.study.absences}</span>
        <span
          className={cx(
            styles.metricValue,
            summary.tone === "warning" && styles.toneWarning,
            summary.tone === "danger" && styles.toneDanger,
          )}
        >
          {summary.count}
          <small> / {summary.limit}</small>
        </span>
      </div>
      <div className={styles.absenceRow}>
        <div className={styles.dots} aria-hidden>
          {Array.from({ length: slots }, (_, i) => (
            <span
              key={i}
              className={cx(styles.dot, i < summary.count && (i >= summary.limit ? styles.over : styles.used))}
            />
          ))}
        </div>
        <span
          className={cx(
            styles.metricNote,
            summary.tone === "warning" && styles.toneWarning,
            summary.tone === "danger" && styles.toneDanger,
          )}
        >
          {t.study.absencesLeft(summary.left)}
        </span>
      </div>
    </div>
  );
}

/** Credit (+ exam) bars for a subject. */
export function GradeBars({
  subject,
  assessments,
  detailed,
}: {
  subject: Subject;
  assessments: Assessment[];
  detailed?: boolean;
}) {
  const { t } = useI18n();
  const g = gradeSummary(subject, assessments);
  const classified = subject.grading === "CLASSIFIED";
  return (
    <>
      <PointsBar
        label={classified ? t.study.grade : t.study.credit}
        part={g.credit}
        min={subject.creditMin}
        reached={g.creditReached}
        detailed={detailed}
      />
      {g.exam && <PointsBar label={t.study.exam} part={g.exam} detailed={detailed} />}
      {detailed && g.exam && (
        <div className={styles.metricHead}>
          <span className={styles.metricLabel}>{t.study.total}</span>
          <span className={styles.metricValue}>
            {g.total}
            <small> / {g.totalMax}</small>
            <small> · {Math.round((g.total / g.totalMax) * 100)}%</small>
          </span>
        </div>
      )}
    </>
  );
}
