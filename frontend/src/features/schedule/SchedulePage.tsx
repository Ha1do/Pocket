import { MapPin, Plus } from "lucide-react";
import type { CSSProperties } from "react";
import { useMemo, useState } from "react";
import { useSchedule } from "../../api/schedule";
import type { DayOfWeek, ScheduleKind } from "../../api/types";
import { Page, Panel } from "../../components/layout/Page";
import { Button } from "../../components/ui/Button";
import { ErrorState, LoadingState } from "../../components/ui/EmptyState";
import { cx } from "../../lib/cx";
import { useI18n } from "../../i18n/i18n";
import { DAYS, dayOfWeek, dayShort, formatDuration, minutesOf, shortTime } from "../../lib/dates";
import { layoutSpans } from "../../lib/overlap";
import { PlannerTabs } from "../tasks/PlannerTabs";
import { ScheduleForm, type ScheduleFormTarget } from "./ScheduleForm";
import styles from "./SchedulePage.module.css";

const HOUR_PX = 52;
const DEFAULT_LENGTH_MIN = 90;

const pad = (n: number) => String(n).padStart(2, "0");
const toTime = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;

export function SchedulePage() {
  const query = useSchedule();
  const [form, setForm] = useState<ScheduleFormTarget | null>(null);
  const entries = useMemo(() => query.data ?? [], [query.data]);
  const today = dayOfWeek(new Date());
  const { t, dateLocale } = useI18n();

  const spans = useMemo(
    () => entries.map((entry) => ({ entry, start: minutesOf(entry.startTime), end: minutesOf(entry.endTime) })),
    [entries],
  );

  const firstHour = Math.min(8, ...spans.map((s) => Math.floor(s.start / 60)));
  const lastHour = Math.min(24, Math.max(20, ...spans.map((s) => Math.ceil(s.end / 60))));
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i);
  const top = (minutes: number) => ((minutes - firstHour * 60) / 60) * HOUR_PX;

  const totals = useMemo(() => {
    const byKind = new Map<ScheduleKind, number>();
    spans.forEach((s) => byKind.set(s.entry.kind, (byKind.get(s.entry.kind) ?? 0) + s.end - s.start));
    return [...byKind.entries()].map(([kind, minutes]) => `${t.kind[kind]}: ${formatDuration(minutes, t)}`);
  }, [spans, t]);

  const createAt = (day: DayOfWeek, hour: number) =>
    setForm({
      defaults: { dayOfWeek: day, startTime: toTime(hour * 60), endTime: toTime(hour * 60 + DEFAULT_LENGTH_MIN) },
    });

  return (
    <Page
      title={t.schedule.title}
      subtitle={totals.length ? t.schedule.perWeek(totals.join(" · ")) : t.schedule.subtitleEmpty}
      actions={
        <Button variant="primary" icon={<Plus />} onClick={() => setForm({ defaults: {} })}>
          {t.schedule.addEntry}
        </Button>
      }
      toolbar={<PlannerTabs />}
    >
      {query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <LoadingState />
      ) : (
        <Panel className={styles.panel}>
          <div className={styles.scroller}>
            <div className={styles.grid}>
              <div className={styles.corner} />
              {DAYS.map((day) => (
                <div key={day} className={cx(styles.dayHead, day === today && styles.today)}>
                  {dayShort(day, dateLocale)}
                </div>
              ))}

              <div className={styles.gutter} style={{ height: hours.length * HOUR_PX }}>
                {hours.map((h) => (
                  <span key={h} className={styles.hourLabel} style={{ top: top(h * 60) }}>
                    {pad(h)}:00
                  </span>
                ))}
              </div>

              {DAYS.map((day) => (
                <div key={day} className={cx(styles.column, day === today && styles.todayColumn)} style={{ height: hours.length * HOUR_PX }}>
                  {hours.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={styles.slot}
                      style={{ top: top(h * 60), height: HOUR_PX }}
                      aria-label={t.schedule.addAt(dayShort(day, dateLocale), `${pad(h)}:00`)}
                      onClick={() => createAt(day, h)}
                    />
                  ))}
                  {layoutSpans(spans.filter((s) => s.entry.dayOfWeek === day)).map(({ item, lane, lanes }) => {
                    const { entry } = item;
                    const height = Math.max(((item.end - item.start) / 60) * HOUR_PX - 2, 22);
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        className={cx(styles.block, styles[`kind${entry.kind}`])}
                        style={{ top: top(item.start) + 1, height, "--lane": lane, "--lanes": lanes } as CSSProperties}
                        onClick={() => setForm({ entry })}
                        title={`${entry.title} · ${shortTime(entry.startTime)}–${shortTime(entry.endTime)}`}
                      >
                        <span className={styles.blockTitle}>{entry.title}</span>
                        <span className={styles.blockMeta}>
                          {shortTime(entry.startTime)}–{shortTime(entry.endTime)}
                          {entry.classType && ` · ${t.classTypeShort[entry.classType]}`}
                        </span>
                        {entry.location && height > 60 && (
                          <span className={styles.blockMeta}>
                            <MapPin /> {entry.location}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          {entries.length === 0 && (
            <p className={styles.emptyHint}>{t.schedule.emptyHint}</p>
          )}
        </Panel>
      )}

      {form && <ScheduleForm target={form} onClose={() => setForm(null)} />}
    </Page>
  );
}
