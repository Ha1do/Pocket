import { addDays, addWeeks, format, parseISO } from "date-fns";
import { useState } from "react";
import { ApiError } from "../../api/client";
import { useSaveSemester } from "../../api/study";
import type { Semester } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { Field, FieldRow, Input } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { semesterWeek } from "../../lib/study";
import styles from "./Study.module.css";

export function SemesterForm({ semester, onClose }: { semester: Semester | null; onClose: () => void }) {
  const { t, dateLocale } = useI18n();
  const f = t.semesterForm;
  const save = useSaveSemester();
  const toast = useToast();
  const [startDate, setStartDate] = useState(semester?.startDate ?? "");
  const [weeks, setWeeks] = useState(String(semester?.weeks ?? 13));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const weekCount = /^\d+$/.test(weeks) ? Number(weeks) : NaN;
  const valid = startDate !== "" && weekCount >= 1 && weekCount <= 52;
  const preview = valid
    ? {
        end: format(addDays(addWeeks(parseISO(startDate), weekCount), -1), "EEEE d MMMM yyyy", { locale: dateLocale }),
        week: semesterWeek({ startDate, weeks: weekCount, endDate: "" }, new Date()),
      }
    : null;

  const submit = () => {
    const local: Record<string, string> = {};
    if (!startDate) local.startDate = f.pickDate;
    if (!(weekCount >= 1 && weekCount <= 52)) local.weeks = f.notANumber;
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }
    save.mutate(
      { startDate, weeks: weekCount },
      {
        onSuccess: () => {
          toast({ message: f.saved });
          onClose();
        },
        onError: (err) => {
          if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
          else toast({ message: err.message, tone: "error" });
        },
      },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={f.title}
      onSubmit={submit}
      footer={
        <>
          <span style={{ flex: 1 }} />
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" type="submit" loading={save.isPending}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <FieldRow>
        <Field label={f.start} error={errors.startDate} hint={f.startHint}>
          {(id) => (
            <Input
              id={id}
              type="date"
              autoFocus
              value={startDate}
              aria-invalid={!!errors.startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setErrors((x) => ({ ...x, startDate: "" }));
              }}
            />
          )}
        </Field>
        <Field label={f.weeks} error={errors.weeks}>
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              value={weeks}
              aria-invalid={!!errors.weeks}
              onChange={(e) => {
                setWeeks(e.target.value);
                setErrors((x) => ({ ...x, weeks: "" }));
              }}
            />
          )}
        </Field>
      </FieldRow>

      {preview && (
        <p className={styles.semesterPreview}>
          {f.ends(preview.end)}
          {preview.week !== null && ` · ${f.currentWeek(preview.week)}`}
        </p>
      )}
      <p className={styles.metricNote}>{f.hint}</p>
    </Modal>
  );
}
