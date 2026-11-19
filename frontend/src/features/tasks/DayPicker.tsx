import { addDays, format, isSameDay, isToday } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, IconButton } from "../../components/ui/Button";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { weekDays } from "../../lib/dates";
import styles from "./DayPicker.module.css";

interface DayPickerProps {
  value: Date;
  onChange: (date: Date) => void;
  /** Days that have something planned get a dot. */
  hasItems: (date: Date) => boolean;
}

export function DayPicker({ value, onChange, hasItems }: DayPickerProps) {
  const { t, dateLocale } = useI18n();
  return (
    <div className={styles.picker}>
      <IconButton label={t.tasks.previousWeek} onClick={() => onChange(addDays(value, -7))}>
        <ChevronLeft />
      </IconButton>
      <div className={styles.days} role="listbox" aria-label={t.planner.day}>
        {weekDays(value).map((day) => {
          const selected = isSameDay(day, value);
          return (
            <button
              key={day.toISOString()}
              type="button"
              role="option"
              aria-selected={selected}
              className={cx(styles.day, selected && styles.selected, isToday(day) && styles.today)}
              onClick={() => onChange(day)}
            >
              <span className={styles.weekday}>{format(day, "EEEEEE", { locale: dateLocale })}</span>
              <span className={styles.number}>{format(day, "d")}</span>
              <span className={cx(styles.dot, hasItems(day) && styles.dotOn)} />
            </button>
          );
        })}
      </div>
      <IconButton label={t.tasks.nextWeek} onClick={() => onChange(addDays(value, 7))}>
        <ChevronRight />
      </IconButton>
      {!isToday(value) && (
        <Button size="sm" variant="ghost" onClick={() => onChange(new Date())}>
          {t.common.today}
        </Button>
      )}
    </div>
  );
}
