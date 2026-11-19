import { CalendarClock, CalendarPlus, Clock } from "lucide-react";
import { useSetAssessmentCompleted } from "../../api/study";
import type { Assessment, Subject, TaskInput } from "../../api/types";
import { Badge, type BadgeTone } from "../../components/ui/Badge";
import { IconButton } from "../../components/ui/Button";
import { Checkbox } from "../../components/ui/Checkbox";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { daysFromToday, relativeDay, shortTime, todayISO } from "../../lib/dates";
import { isDone } from "../../lib/study";
import styles from "./Study.module.css";

const KIND_TONE: Record<Assessment["kind"], BadgeTone> = {
  TEST: "accent",
  EXAM: "danger",
  ASSIGNMENT: "neutral",
  PROJECT: "neutral",
  OTHER: "neutral",
};

/** Defaults for a task that sets time aside for an assessment ("Plan time"). */
export function planTaskDefaults(assessment: Assessment, subject: Subject | undefined): Partial<TaskInput> {
  const daysLeft = assessment.dueDate ? daysFromToday(assessment.dueDate) : null;
  return {
    title: subject ? `${subject.name}: ${assessment.title}` : assessment.title,
    assessmentId: assessment.id,
    plannedDate: todayISO(),
    priority: daysLeft !== null && daysLeft <= 2 ? "HIGH" : "MEDIUM",
    dueDate: assessment.dueDate,
    dueTime: assessment.dueTime,
  };
}

export function DueBadge({ assessment }: { assessment: Assessment }) {
  const { t, dateLocale } = useI18n();
  if (!assessment.dueDate) return null;
  const done = isDone(assessment);
  const days = daysFromToday(assessment.dueDate);
  const tone: BadgeTone = done ? "neutral" : days < 0 ? "danger" : days <= 1 ? "warning" : "neutral";
  const time = assessment.dueTime ? ` ${shortTime(assessment.dueTime)}` : "";
  const when = `${relativeDay(assessment.dueDate, t, dateLocale)}${time}`;
  return (
    <Badge tone={tone} icon={assessment.atClass ? <Clock /> : <CalendarClock />}>
      {!done && days < 0 ? t.tasks.overdueDue(when) : assessment.atClass ? `${when} · ${t.study.atClass}` : t.tasks.due(when)}
    </Badge>
  );
}

interface AssessmentRowProps {
  assessment: Assessment;
  subject?: Subject;
  /** Show the subject name before the title (lists mixing several subjects). */
  showSubject?: boolean;
  plannedCount?: number;
  onOpen: (assessment: Assessment) => void;
  onPlan?: (assessment: Assessment) => void;
}

export function AssessmentRow({ assessment, subject, showSubject, plannedCount = 0, onOpen, onPlan }: AssessmentRowProps) {
  const { t } = useI18n();
  const setCompleted = useSetAssessmentCompleted();
  const done = isDone(assessment);

  return (
    <div
      className={cx(styles.row, done && styles.done)}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(assessment)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(assessment)}
    >
      <Checkbox
        checked={done}
        label={done ? t.study.markNotDone(assessment.title) : t.study.markDone(assessment.title)}
        color={assessment.kind === "EXAM" ? "var(--danger)" : "var(--kind-class)"}
        onChange={(completed) => setCompleted.mutate({ id: assessment.id, completed })}
      />
      <div className={styles.rowMain}>
        <span className={styles.rowTitle}>
          {showSubject && subject && <span className={styles.rowSubject}>{subject.name} · </span>}
          {assessment.title}
        </span>
        <div className={styles.meta}>
          <Badge tone={KIND_TONE[assessment.kind]}>{t.assessmentKind[assessment.kind]}</Badge>
          <DueBadge assessment={assessment} />
          {(assessment.points !== null || assessment.maxPoints !== null) && (
            <span className={styles.score}>
              {assessment.points ?? "–"}/{assessment.maxPoints ?? "?"}
            </span>
          )}
          {plannedCount > 0 && !done && <Badge tone="success">{t.study.plannedSessions(plannedCount)}</Badge>}
        </div>
      </div>
      {onPlan && !done && (
        <IconButton
          className={styles.planButton}
          label={t.study.planTime}
          onClick={(e) => {
            e.stopPropagation();
            onPlan(assessment);
          }}
        >
          <CalendarPlus />
        </IconButton>
      )}
    </div>
  );
}
