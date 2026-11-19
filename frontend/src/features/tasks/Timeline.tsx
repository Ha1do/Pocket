import { MapPin } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { useSetTaskStatus } from "../../api/tasks";
import type { Assessment, ScheduleEntry, Task } from "../../api/types";
import { Checkbox } from "../../components/ui/Checkbox";
import { cx } from "../../lib/cx";
import { minutesOf, shortTime } from "../../lib/dates";
import { useI18n } from "../../i18n/i18n";
import { layoutSpans } from "../../lib/overlap";
import { priorityColor } from "./TaskItem";
import styles from "./Timeline.module.css";

const HOUR_PX = 56;
const MIN_TASK_MINUTES = 30;

type Block =
  | { type: "entry"; key: string; start: number; end: number; entry: ScheduleEntry }
  | { type: "task"; key: string; start: number; end: number; task: Task };

function useNowMinutes() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now.getHours() * 60 + now.getMinutes();
}

/** Extra info for a class on this particular day. */
export interface ClassAnnotation {
  /** "No class this day": the block stays visible but the time is free */
  cancelled: boolean;
  /** Tests/exams written during this class */
  tests: Assessment[];
  absent: boolean;
}

interface TimelineProps {
  isToday: boolean;
  entries: ScheduleEntry[];
  tasks: Task[];
  annotations?: Map<number, ClassAnnotation>;
  onOpenTask: (task: Task) => void;
  onOpenEntry: (entry: ScheduleEntry) => void;
  onCreateAt: (time: string) => void;
}

export function Timeline({ isToday, entries, tasks, annotations, onOpenTask, onOpenEntry, onCreateAt }: TimelineProps) {
  const nowMinutes = useNowMinutes();
  const setStatus = useSetTaskStatus();
  const { t } = useI18n();

  const blocks = useMemo<Block[]>(
    () => [
      ...entries.map((entry) => ({
        type: "entry" as const,
        key: `e${entry.id}`,
        start: minutesOf(entry.startTime),
        end: minutesOf(entry.endTime),
        entry,
      })),
      ...tasks.map((task) => {
        const start = minutesOf(task.startTime!);
        const end = task.endTime ? minutesOf(task.endTime) : start + MIN_TASK_MINUTES;
        return { type: "task" as const, key: `t${task.id}`, start, end, task };
      }),
    ],
    [entries, tasks],
  );

  const firstHour = Math.min(8, ...blocks.map((b) => Math.floor(b.start / 60)));
  const lastHour = Math.min(24, Math.max(21, ...blocks.map((b) => Math.ceil(b.end / 60))));
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i);
  const top = (minutes: number) => ((minutes - firstHour * 60) / 60) * HOUR_PX;

  return (
    <div className={styles.timeline} style={{ height: hours.length * HOUR_PX }}>
      {hours.map((hour) => (
        <button
          key={hour}
          type="button"
          className={styles.hour}
          style={{ top: top(hour * 60), height: HOUR_PX }}
          onClick={() => onCreateAt(`${String(hour).padStart(2, "0")}:00`)}
          aria-label={t.tasks.addAt(`${String(hour).padStart(2, "0")}:00`)}
        >
          <span className={styles.hourLabel}>{String(hour).padStart(2, "0")}:00</span>
        </button>
      ))}

      {layoutSpans(blocks).map(({ item: block, lane, lanes }) => {
        const height = Math.max(((block.end - block.start) / 60) * HOUR_PX - 3, 24);
        const compact = height < 44;
        const style = {
          top: top(block.start) + 1,
          height,
          "--lane": lane,
          "--lanes": lanes,
        } as CSSProperties;

        if (block.type === "entry") {
          const { entry } = block;
          const note = annotations?.get(entry.id);
          return (
            <button
              key={block.key}
              type="button"
              className={cx(
                styles.block,
                styles[`kind${entry.kind}`],
                compact && styles.compact,
                note?.absent && !note.cancelled && styles.absent,
                note?.cancelled && styles.cancelled,
              )}
              style={style}
              onClick={() => onOpenEntry(entry)}
            >
              <span className={styles.blockTitle}>
                {entry.title}
                {note?.tests.map((test) => (
                  <span key={test.id} className={styles.testTag}>
                    {t.assessmentKind[test.kind]}: {test.title}
                  </span>
                ))}
                {note?.cancelled ? (
                  <span className={styles.cancelledTag}>{t.tasks.cancelled}</span>
                ) : (
                  note?.absent && <span className={styles.absentTag}>{t.tasks.absent}</span>
                )}
              </span>
              <span className={styles.blockMeta}>
                {shortTime(entry.startTime)}–{shortTime(entry.endTime)} ·{" "}
                {entry.classType ? t.classType[entry.classType] : t.kind[entry.kind]}
                {entry.location && (
                  <>
                    {" "}
                    · <MapPin /> {entry.location}
                  </>
                )}
              </span>
            </button>
          );
        }

        const { task } = block;
        const done = task.status === "DONE";
        return (
          <div
            key={block.key}
            role="button"
            tabIndex={0}
            className={cx(styles.block, styles.task, done && styles.done, compact && styles.compact)}
            style={{ ...style, "--prio": priorityColor(task) } as CSSProperties}
            onClick={() => onOpenTask(task)}
            onKeyDown={(e) => e.key === "Enter" && onOpenTask(task)}
          >
            <div className={styles.taskRow}>
              <Checkbox
                checked={done}
                label={done ? t.tasks.reopen(task.title) : t.tasks.complete(task.title)}
                color={priorityColor(task)}
                onChange={(checked) => setStatus.mutate({ id: task.id, status: checked ? "DONE" : "TODO" })}
              />
              <span className={styles.blockTitle}>{task.title}</span>
            </div>
            <span className={styles.blockMeta}>
              {shortTime(task.startTime)}
              {task.endTime && `–${shortTime(task.endTime)}`}
              {task.location && (
                <>
                  {" "}
                  · <MapPin /> {task.location}
                </>
              )}
            </span>
          </div>
        );
      })}

      {isToday && nowMinutes >= firstHour * 60 && nowMinutes <= lastHour * 60 && (
        <div className={styles.now} style={{ top: top(nowMinutes) }} aria-hidden />
      )}
    </div>
  );
}
