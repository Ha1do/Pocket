import { CalendarClock, CalendarDays, Flag, GraduationCap, MapPin } from "lucide-react";
import { useSetTaskStatus } from "../../api/tasks";
import type { Task } from "../../api/types";
import { Badge } from "../../components/ui/Badge";
import { Checkbox } from "../../components/ui/Checkbox";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { daysFromToday, relativeDay, shortTime, todayISO } from "../../lib/dates";
import styles from "./TaskItem.module.css";

export const priorityColor = (task: Pick<Task, "priority">) => `var(--prio-${task.priority.toLowerCase()})`;

function DueBadge({ task }: { task: Task }) {
  const { t, dateLocale } = useI18n();
  if (!task.dueDate) return null;
  const days = daysFromToday(task.dueDate);
  const overdue = days < 0 && task.status !== "DONE";
  const tone = task.status === "DONE" ? "neutral" : days < 0 ? "danger" : days <= 1 ? "warning" : "neutral";
  const when = `${relativeDay(task.dueDate, t, dateLocale)}${task.dueTime ? ` ${shortTime(task.dueTime)}` : ""}`;
  return (
    <Badge tone={tone} icon={<CalendarClock />} title={t.tasks.deadline}>
      {overdue ? t.tasks.overdueDue(when) : t.tasks.due(when)}
    </Badge>
  );
}

/** One task row: complete-checkbox + title + compact metadata. Click opens the editor. */
export function TaskItem({
  task,
  onOpen,
  showPlanned,
}: {
  task: Task;
  onOpen: (task: Task) => void;
  /** Also show upcoming planned days (lists that mix days, e.g. the overview). */
  showPlanned?: boolean;
}) {
  const setStatus = useSetTaskStatus();
  const { t, dateLocale } = useI18n();
  const done = task.status === "DONE";
  const planOverdue = !done && task.plannedDate && task.plannedDate < todayISO();
  const planUpcoming = showPlanned && !done && task.plannedDate && task.plannedDate >= todayISO();

  return (
    <div
      className={cx(styles.item, done && styles.done)}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(task);
      }}
    >
      <Checkbox
        checked={done}
        label={done ? t.tasks.reopen(task.title) : t.tasks.complete(task.title)}
        color={priorityColor(task)}
        onChange={(checked) => setStatus.mutate({ id: task.id, status: checked ? "DONE" : "TODO" })}
      />
      <div className={styles.main}>
        <span className={styles.title}>{task.title}</span>
        <div className={styles.meta}>
          {(task.priority === "URGENT" || task.priority === "HIGH") && !done && (
            <Badge tone={task.priority === "URGENT" ? "danger" : "warning"} icon={<Flag />}>
              {t.priority[task.priority]}
            </Badge>
          )}
          {task.status === "IN_PROGRESS" && <Badge tone="accent">{t.status.IN_PROGRESS}</Badge>}
          {planOverdue && <Badge tone="danger">{t.tasks.planned(relativeDay(task.plannedDate!, t, dateLocale))}</Badge>}
          {planUpcoming && (
            <Badge tone="accent" icon={<CalendarDays />}>
              {t.tasks.plannedOn(relativeDay(task.plannedDate!, t, dateLocale))}
            </Badge>
          )}
          {task.assessmentId !== null && !done && <GraduationCap className={styles.studyIcon} aria-hidden />}
          <DueBadge task={task} />
          {task.location && (
            <span className={styles.location}>
              <MapPin />
              {task.location}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
