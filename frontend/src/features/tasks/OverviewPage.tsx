import { addDays, format } from "date-fns";
import { ChevronDown, ListTodo } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useCancellations } from "../../api/schedule";
import { useSemester } from "../../api/study";
import type { Task } from "../../api/types";
import { Page, Panel } from "../../components/layout/Page";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/EmptyState";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { formatDuration, minutesOf, occursOn, relativeDay, toISODate, todayISO } from "../../lib/dates";
import { PRIORITY_RANK } from "../../lib/labels";
import { byDeadline, cancelledSet, isCancelled, isDone, isOverdue, semesterWeek } from "../../lib/study";
import { capitalize } from "../../lib/text";
import { AssessmentForm, type AssessmentFormTarget } from "../study/AssessmentForm";
import { AssessmentRow, planTaskDefaults } from "../study/AssessmentRow";
import { useStudyData } from "../study/useStudyData";
import { PlannerTabs } from "./PlannerTabs";
import { QuickAdd } from "./QuickAdd";
import { TaskForm, type TaskFormTarget } from "./TaskForm";
import { TaskItem } from "./TaskItem";
import styles from "./OverviewPage.module.css";

const DAYS_AHEAD = 14;

/** Nearest date first (planned day or deadline), undated last, then by priority. */
function byDate(a: Task, b: Task) {
  const dateOf = (t: Task) => [t.plannedDate, t.dueDate].filter(Boolean).sort()[0] ?? "9999";
  return (
    dateOf(a).localeCompare(dateOf(b)) || PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || a.id - b.id
  );
}

export function OverviewPage() {
  const data = useStudyData();
  const { t, dateLocale } = useI18n();
  const [taskForm, setTaskForm] = useState<TaskFormTarget | null>(null);
  const [assessmentForm, setAssessmentForm] = useState<AssessmentFormTarget | null>(null);
  const [showDone, setShowDone] = useState(false);

  const subjectById = useMemo(() => new Map(data.subjects.map((s) => [s.id, s])), [data.subjects]);
  const cancellations = useCancellations().data;
  const cancelled = useMemo(() => cancelledSet(cancellations), [cancellations]);
  const semester = useSemester().data;
  const today = todayISO();

  const days = useMemo(() => {
    return Array.from({ length: DAYS_AHEAD }, (_, i) => {
      const date = addDays(new Date(), i);
      const iso = toISODate(date);
      // Cancelled classes don't take time
      const entries = data.schedule.filter((e) => occursOn(e, date) && !isCancelled(cancelled, e.id, iso));
      const timed = data.tasks.filter((task) => task.plannedDate === iso && task.startTime);
      const busyMinutes = [...entries, ...timed].reduce(
        (sum, item) => sum + (item.endTime ? minutesOf(item.endTime) - minutesOf(item.startTime!) : 30),
        0,
      );
      const assessments = data.assessments.filter((a) => a.dueDate === iso && !isDone(a)).sort(byDeadline);
      // A task planned and due on the same day is listed once
      const tasks = data.tasks
        .filter((task) => task.status !== "DONE" && (task.plannedDate === iso || task.dueDate === iso))
        .sort(byDate);
      // Week label on Mondays (and on the first row, so the list always says which week it is)
      const week = i === 0 || date.getDay() === 1 ? semesterWeek(semester, date) : null;
      return { date, iso, busyMinutes, classes: entries.length, assessments, tasks, week };
    });
  }, [data.schedule, data.tasks, data.assessments, cancelled, semester]);

  const overdue = useMemo(
    () => ({
      assessments: data.assessments.filter(isOverdue).sort(byDeadline),
      tasks: data.tasks.filter((task) => task.status !== "DONE" && task.dueDate !== null && task.dueDate < today),
    }),
    [data.assessments, data.tasks, today],
  );

  const openTasks = data.tasks.filter((task) => task.status !== "DONE").sort(byDate);
  const doneTasks = data.tasks.filter((task) => task.status === "DONE");

  const openTask = (task: Task) => setTaskForm({ task });
  const assessmentRow = (a: (typeof data.assessments)[number]) => (
    <AssessmentRow
      key={`a${a.id}`}
      assessment={a}
      subject={subjectById.get(a.subjectId)}
      showSubject
      plannedCount={data.plannedCount.get(a.id)}
      onOpen={(assessment) => setAssessmentForm({ assessment })}
      onPlan={(assessment) => setTaskForm({ defaults: planTaskDefaults(assessment, subjectById.get(assessment.subjectId)) })}
    />
  );

  return (
    <Page title={t.overview.title} subtitle={t.overview.subtitle} toolbar={<PlannerTabs />}>
      {data.error ? (
        <ErrorState error={data.error} onRetry={data.retry} />
      ) : data.loading ? (
        <LoadingState />
      ) : (
        <div className={styles.layout}>
          <Panel title={t.overview.upcoming}>
            {(overdue.assessments.length > 0 || overdue.tasks.length > 0) && (
              <section className={cx(styles.day, styles.overdue)}>
                <div className={styles.dayHead}>
                  <span className={styles.dayName}>{t.overview.overdue}</span>
                </div>
                {overdue.assessments.map(assessmentRow)}
                {overdue.tasks.map((task) => (
                  <TaskItem key={`t${task.id}`} task={task} onOpen={openTask} />
                ))}
              </section>
            )}

            {days.map((day) => {
              const empty = day.assessments.length === 0 && day.tasks.length === 0;
              const free = day.busyMinutes === 0;
              return (
                <section key={day.iso} className={cx(styles.day, empty && styles.emptyDay)}>
                  {day.week !== null && <div className={styles.week}>{t.overview.week(day.week)}</div>}
                  <Link to={`/tasks?date=${day.iso}`} className={styles.dayHead}>
                    <span className={styles.dayName}>
                      {capitalize(format(day.date, "EEEE, d MMM", { locale: dateLocale }))}
                      {day.iso === today || day.iso === toISODate(addDays(new Date(), 1)) ? (
                        <span className={styles.relative}>{relativeDay(day.iso, t, dateLocale)}</span>
                      ) : null}
                    </span>
                    <span className={cx(styles.load, free && styles.free)}>
                      {free
                        ? t.overview.free
                        : [day.classes > 0 && t.tasks.scheduled(day.classes), t.overview.busy(formatDuration(day.busyMinutes, t))]
                            .filter(Boolean)
                            .join(" · ")}
                    </span>
                  </Link>
                  {day.assessments.map(assessmentRow)}
                  {day.tasks.map((task) => (
                    <TaskItem key={`t${task.id}`} task={task} onOpen={openTask} />
                  ))}
                </section>
              );
            })}
          </Panel>

          <Panel title={t.overview.allTasks} count={openTasks.length}>
            <QuickAdd placeholder={t.tasks.addToBacklog} defaults={{}} />
            {data.tasks.length === 0 ? (
              <EmptyState icon={<ListTodo />} title={t.overview.allTasksEmptyTitle}>
                {t.overview.allTasksEmptyText}
              </EmptyState>
            ) : (
              <>
                {openTasks.map((task) => (
                  <TaskItem key={task.id} task={task} onOpen={openTask} showPlanned />
                ))}
                {doneTasks.length > 0 && (
                  <>
                    <button type="button" className={styles.doneToggle} onClick={() => setShowDone((v) => !v)}>
                      <ChevronDown className={showDone ? styles.rotated : undefined} />
                      {t.tasks.completed(doneTasks.length)}
                    </button>
                    {showDone && doneTasks.map((task) => <TaskItem key={task.id} task={task} onOpen={openTask} />)}
                  </>
                )}
              </>
            )}
          </Panel>
        </div>
      )}

      {taskForm && <TaskForm target={taskForm} onClose={() => setTaskForm(null)} />}
      {assessmentForm && <AssessmentForm target={assessmentForm} onClose={() => setAssessmentForm(null)} />}
    </Page>
  );
}
