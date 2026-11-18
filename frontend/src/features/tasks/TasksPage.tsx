import { format, isToday } from "date-fns";
import { CalendarCheck, ChevronDown, Inbox, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useSchedule } from "../../api/schedule";
import { useTasks } from "../../api/tasks";
import type { ScheduleEntry, Task } from "../../api/types";
import { Page, Panel } from "../../components/layout/Page";
import { Button } from "../../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/EmptyState";
import { useI18n } from "../../i18n/i18n";
import { formatDuration, minutesOf, occursOn, toISODate } from "../../lib/dates";
import { PRIORITY_RANK } from "../../lib/labels";
import { capitalize } from "../../lib/text";
import { ScheduleForm, type ScheduleFormTarget } from "../schedule/ScheduleForm";
import { DayPicker } from "./DayPicker";
import { PlannerTabs } from "./PlannerTabs";
import { QuickAdd } from "./QuickAdd";
import { TaskForm, type TaskFormTarget } from "./TaskForm";
import { TaskItem } from "./TaskItem";
import { Timeline } from "./Timeline";
import styles from "./TasksPage.module.css";

/** Most important first, then nearest deadline, then oldest. */
function byImportance(a: Task, b: Task) {
  return (
    PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
    (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
    a.id - b.id
  );
}

function TaskList({ tasks, onOpen }: { tasks: Task[]; onOpen: (t: Task) => void }) {
  const [showDone, setShowDone] = useState(false);
  const { t } = useI18n();
  const open = tasks.filter((task) => task.status !== "DONE").sort(byImportance);
  const done = tasks.filter((task) => task.status === "DONE");

  return (
    <div>
      {open.map((task) => (
        <TaskItem key={task.id} task={task} onOpen={onOpen} />
      ))}
      {done.length > 0 && (
        <>
          <button type="button" className={styles.doneToggle} onClick={() => setShowDone((v) => !v)}>
            <ChevronDown className={showDone ? styles.rotated : undefined} />
            {t.tasks.completed(done.length)}
          </button>
          {showDone && done.map((task) => <TaskItem key={task.id} task={task} onOpen={onOpen} />)}
        </>
      )}
    </div>
  );
}

export function TasksPage() {
  const [date, setDate] = useState(() => new Date());
  const [taskForm, setTaskForm] = useState<TaskFormTarget | null>(null);
  const [entryForm, setEntryForm] = useState<ScheduleFormTarget | null>(null);
  const tasksQuery = useTasks();
  const scheduleQuery = useSchedule();
  const { t, dateLocale } = useI18n();

  const iso = toISODate(date);
  const viewingToday = isToday(date);
  const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data]);
  const schedule = useMemo(() => scheduleQuery.data ?? [], [scheduleQuery.data]);

  const day = useMemo(() => {
    const entries = schedule.filter((e) => occursOn(e, date));
    const timed = tasks.filter((task) => task.plannedDate === iso && task.startTime);
    // Untimed tasks for this day; when looking at today, unfinished tasks from past days roll over here
    const untimed = tasks.filter(
      (task) =>
        !task.startTime &&
        (task.plannedDate === iso ||
          (viewingToday && task.plannedDate !== null && task.plannedDate < iso && task.status !== "DONE")),
    );
    const busyMinutes = [...entries, ...timed].reduce(
      (sum, item) => sum + (item.endTime ? minutesOf(item.endTime) - minutesOf(item.startTime!) : 30),
      0,
    );
    return { entries, timed, untimed, busyMinutes };
  }, [tasks, schedule, date, iso, viewingToday]);

  const backlog = useMemo(() => tasks.filter((task) => !task.plannedDate), [tasks]);

  const hasItems = (d: Date) => {
    const dIso = toISODate(d);
    return (
      schedule.some((e) => occursOn(e, d)) ||
      tasks.some((task) => task.plannedDate === dIso && task.status !== "DONE")
    );
  };

  const openTask = (task: Task) => setTaskForm({ task });
  const openEntry = (entry: ScheduleEntry) => setEntryForm({ entry });

  const error = tasksQuery.error ?? scheduleQuery.error;
  const loading = tasksQuery.isPending || scheduleQuery.isPending;
  const taskCount = day.timed.length + day.untimed.length;

  const summary = [
    day.entries.length > 0 && t.tasks.scheduled(day.entries.length),
    taskCount > 0 && t.tasks.tasks(taskCount),
    day.busyMinutes > 0 && t.tasks.busy(formatDuration(day.busyMinutes, t)),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Page
      title={viewingToday ? t.tasks.today : capitalize(format(date, "EEEE", { locale: dateLocale }))}
      subtitle={`${format(date, "d MMMM yyyy", { locale: dateLocale })}${summary ? ` · ${summary}` : ""}`}
      actions={
        <Button variant="primary" icon={<Plus />} onClick={() => setTaskForm({ defaults: { plannedDate: iso } })}>
          {t.tasks.newTask}
        </Button>
      }
      toolbar={
        <>
          <PlannerTabs />
          <span className={styles.spacer} />
          <DayPicker value={date} onChange={setDate} hasItems={hasItems} />
        </>
      }
    >
      {error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void tasksQuery.refetch();
            void scheduleQuery.refetch();
          }}
        />
      ) : loading ? (
        <LoadingState />
      ) : (
        <div className={styles.layout}>
          <Panel title={t.tasks.timeline} className={styles.timelinePanel}>
            {day.entries.length === 0 && day.timed.length === 0 && <p className={styles.hint}>{t.tasks.timelineEmpty}</p>}
            <Timeline
              isToday={viewingToday}
              entries={day.entries}
              tasks={day.timed}
              onOpenTask={openTask}
              onOpenEntry={openEntry}
              onCreateAt={(time) => setTaskForm({ defaults: { plannedDate: iso, startTime: time } })}
            />
          </Panel>

          <div className={styles.side}>
            <Panel
              title={viewingToday ? t.tasks.todoToday : t.tasks.todoOn(format(date, "EEE d", { locale: dateLocale }))}
              count={day.untimed.filter((task) => task.status !== "DONE").length}
            >
              <QuickAdd placeholder={t.tasks.addForDay} defaults={{ plannedDate: iso }} />
              {day.untimed.length === 0 ? (
                <EmptyState icon={<CalendarCheck />} title={t.tasks.dayEmptyTitle}>
                  {t.tasks.dayEmptyText}
                </EmptyState>
              ) : (
                <TaskList tasks={day.untimed} onOpen={openTask} />
              )}
            </Panel>

            <Panel title={t.tasks.backlog} count={backlog.filter((task) => task.status !== "DONE").length}>
              <QuickAdd placeholder={t.tasks.addToBacklog} defaults={{}} />
              {backlog.length === 0 ? (
                <EmptyState icon={<Inbox />} title={t.tasks.backlogEmptyTitle}>
                  {t.tasks.backlogEmptyText}
                </EmptyState>
              ) : (
                <TaskList tasks={backlog} onOpen={openTask} />
              )}
            </Panel>
          </div>
        </div>
      )}

      {taskForm && <TaskForm target={taskForm} onClose={() => setTaskForm(null)} />}
      {entryForm && <ScheduleForm target={entryForm} onClose={() => setEntryForm(null)} />}
    </Page>
  );
}
