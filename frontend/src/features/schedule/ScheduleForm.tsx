import { format, parseISO } from "date-fns";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../api/client";
import {
  useCancellations,
  useDeleteScheduleEntry,
  useSaveScheduleEntry,
  useToggleCancellation,
} from "../../api/schedule";
import { useAbsences, useDeleteAbsence, useMarkAbsence, useSubjects } from "../../api/study";
import type { ClassType, DayOfWeek, ScheduleEntry, ScheduleInput, ScheduleKind } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { CheckField, Field, FieldGroup, FieldRow, Input, Select, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { Segmented } from "../../components/ui/Segmented";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { DAYS, dayShort, shortTime } from "../../lib/dates";
import { cancelledSet, isCancelled } from "../../lib/study";
import { capitalize } from "../../lib/text";
import styles from "./ScheduleForm.module.css";

/** `date`: the concrete day the entry was opened from (timeline): enables absence / "no class this day". */
export type ScheduleFormTarget = { entry: ScheduleEntry; date?: string } | { defaults: Partial<ScheduleInput> };

const KINDS: ScheduleKind[] = ["CLASS", "WORK", "SPORT", "OTHER"];
const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

export function ScheduleForm({ target, onClose }: { target: ScheduleFormTarget; onClose: () => void }) {
  const existing = "entry" in target ? target.entry : null;
  const initial: Partial<ScheduleInput> = existing ?? ("defaults" in target ? target.defaults : {});
  const { t, dateLocale } = useI18n();
  const f = t.scheduleForm;

  const [title, setTitle] = useState(initial.title ?? "");
  const [kind, setKind] = useState<ScheduleKind>(initial.kind ?? "CLASS");
  // New entries can be created on several days at once (e.g. a lecture on Mon + Thu)
  const [days, setDays] = useState<DayOfWeek[]>(initial.dayOfWeek ? [initial.dayOfWeek] : []);
  const [startTime, setStartTime] = useState(shortTime(initial.startTime));
  const [endTime, setEndTime] = useState(shortTime(initial.endTime));
  const [location, setLocation] = useState(initial.location ?? "");
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [validFrom, setValidFrom] = useState(initial.validFrom ?? "");
  const [validUntil, setValidUntil] = useState(initial.validUntil ?? "");
  const [subjectId, setSubjectId] = useState(initial.subjectId?.toString() ?? "");
  const [classType, setClassType] = useState<ClassType>(initial.classType ?? "EXERCISE");
  const [attendanceRequired, setAttendanceRequired] = useState(initial.attendanceRequired ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const save = useSaveScheduleEntry();
  const remove = useDeleteScheduleEntry();
  const toast = useToast();
  const subjects = useSubjects().data ?? [];
  const absences = useAbsences().data ?? [];
  const cancellations = useCancellations().data;
  const toggleCancellation = useToggleCancellation();
  const markAbsence = useMarkAbsence();
  const deleteAbsence = useDeleteAbsence();

  const subject = kind === "CLASS" ? subjects.find((s) => String(s.id) === subjectId) : undefined;
  const linkedSubjectId = kind === "CLASS" && subjectId !== "" ? Number(subjectId) : null;
  // Absence for the concrete day this class was opened from (only for saved classes of a subject)
  const occurrenceDate = "entry" in target ? target.date : undefined;
  const absence =
    existing?.subjectId && occurrenceDate
      ? absences.find((a) => a.subjectId === existing.subjectId && a.date === occurrenceDate)
      : undefined;

  const toggleAbsence = () => {
    if (!existing?.subjectId || !occurrenceDate) return;
    if (absence) {
      deleteAbsence.mutate(absence.id, { onSuccess: () => toast({ message: f.absentRemoved }) });
    } else {
      markAbsence.mutate(
        { subjectId: existing.subjectId, date: occurrenceDate },
        {
          onSuccess: () => toast({ message: f.absentMarked }),
          onError: (err) => toast({ message: err.message, tone: "error" }),
        },
      );
    }
  };

  // "No class this day": skips just this occurrence
  const cancelled =
    existing && occurrenceDate ? isCancelled(cancelledSet(cancellations), existing.id, occurrenceDate) : false;
  const toggleCancelled = () => {
    if (!existing || !occurrenceDate) return;
    toggleCancellation.mutate(
      { entryId: existing.id, date: occurrenceDate, cancelled: !cancelled },
      {
        onSuccess: () => {
          toast({ message: cancelled ? f.restoredToast : f.cancelledToast });
          onClose();
        },
        onError: (err) => toast({ message: err.message, tone: "error" }),
      },
    );
  };

  const changeSubject = (id: string) => {
    setSubjectId(id);
    const picked = subjects.find((s) => String(s.id) === id);
    if (picked && !title.trim()) setTitle(picked.name);
  };

  const changeClassType = (next: ClassType) => {
    setClassType(next);
    // Exercises are usually compulsory, lectures usually not; the checkbox can still be changed
    setAttendanceRequired(next === "EXERCISE");
  };

  const toggleDay = (day: DayOfWeek) => {
    setErrors((e) => ({ ...e, dayOfWeek: "" }));
    if (existing) setDays([day]);
    else setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));
  };

  const submit = async () => {
    const local: Record<string, string> = {};
    if (!title.trim()) local.title = f.titleRequired;
    if (days.length === 0) local.dayOfWeek = f.pickDay;
    if (!startTime) local.startTime = f.required;
    if (!endTime) local.endTime = f.required;
    else if (startTime && endTime <= startTime) local.endTime = f.endAfterStart;
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }

    const base = {
      title: title.trim(),
      kind,
      startTime,
      endTime,
      location: orNull(location),
      notes: orNull(notes),
      validFrom: orNull(validFrom),
      validUntil: orNull(validUntil),
      // From the form state, not the loaded list, so a slow subjects request can't drop the link
      subjectId: linkedSubjectId,
      classType: linkedSubjectId !== null ? classType : null,
      attendanceRequired: linkedSubjectId !== null ? attendanceRequired : false,
    };

    setSaving(true);
    try {
      const ordered = DAYS.filter((d) => days.includes(d));
      await Promise.all(
        ordered.map((dayOfWeek) => save.mutateAsync({ id: existing?.id, input: { ...base, dayOfWeek } })),
      );
      toast({ message: existing ? f.updated : ordered.length > 1 ? f.addedMany(ordered.length) : f.added });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else toast({ message: (err as Error).message, tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!existing || !confirm(f.confirmDelete(existing.title, dayShort(existing.dayOfWeek, dateLocale)))) return;
    remove.mutate(existing.id, {
      onSuccess: () => {
        toast({ message: f.removed });
        onClose();
      },
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={existing ? f.editTitle : f.newTitle}
      onSubmit={submit}
      footer={
        <>
          {existing && (
            <Button variant="danger" icon={<Trash2 />} onClick={onDelete} loading={remove.isPending}>
              {t.common.delete}
            </Button>
          )}
          <span style={{ flex: 1 }} />
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" type="submit" loading={saving}>
            {existing ? t.common.save : t.common.add}
          </Button>
        </>
      }
    >
      {existing && occurrenceDate && (
        <div className={cx(styles.absence, absence && styles.absent, cancelled && styles.cancelled)}>
          <span>
            {capitalize(format(parseISO(occurrenceDate), "EEEE d MMMM", { locale: dateLocale }))}
            {cancelled ? ` · ${t.tasks.cancelled}` : absence ? ` · ${t.tasks.absent}` : ""}
          </span>
          <span className={styles.occurrenceActions}>
            {cancelled ? (
              <Button size="sm" onClick={toggleCancelled} loading={toggleCancellation.isPending}>
                {f.restoreOccurrence}
              </Button>
            ) : (
              <>
                {existing.subjectId !== null && (
                  <Button
                    size="sm"
                    variant={absence ? "secondary" : "danger"}
                    onClick={toggleAbsence}
                    loading={markAbsence.isPending || deleteAbsence.isPending}
                  >
                    {absence ? f.unmarkAbsent : f.markAbsent}
                  </Button>
                )}
                <Button size="sm" onClick={toggleCancelled} loading={toggleCancellation.isPending}>
                  {f.cancelOccurrence}
                </Button>
              </>
            )}
          </span>
        </div>
      )}

      <Field label={f.title} error={errors.title}>
        {(id) => (
          <Input
            id={id}
            autoFocus
            value={title}
            placeholder={f.titlePlaceholder}
            aria-invalid={!!errors.title}
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((x) => ({ ...x, title: "" }));
            }}
          />
        )}
      </Field>

      <Field label={f.type}>
        {() => (
          <Segmented
            ariaLabel={f.type}
            fullWidth
            value={kind}
            onChange={setKind}
            options={KINDS.map((k) => ({
              value: k,
              label: (
                <>
                  <span className={styles.swatch} style={{ background: `var(--kind-${k.toLowerCase()})` }} />
                  {t.kind[k]}
                </>
              ),
            }))}
          />
        )}
      </Field>

      {kind === "CLASS" && subjects.length > 0 && (
        <Field label={f.subject} error={errors.subjectId}>
          {(id) => (
            <Select id={id} value={subjectId} onChange={(e) => changeSubject(e.target.value)}>
              <option value="">{f.noSubject}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}

      {subject && (
        <>
          <Field label={f.classType}>
            {() => (
              <Segmented
                ariaLabel={f.classType}
                fullWidth
                value={classType}
                onChange={changeClassType}
                options={[
                  { value: "LECTURE", label: t.classType.LECTURE },
                  { value: "EXERCISE", label: t.classType.EXERCISE },
                ]}
              />
            )}
          </Field>
          <CheckField
            label={f.attendanceRequired}
            hint={f.attendanceHint}
            checked={attendanceRequired}
            onChange={setAttendanceRequired}
          />
        </>
      )}

      <Field label={existing ? f.day : f.days} error={errors.dayOfWeek} hint={existing ? undefined : f.daysHint}>
        {() => (
          <div className={styles.days} role="group" aria-label={f.days}>
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                aria-pressed={days.includes(day)}
                className={cx(styles.day, days.includes(day) && styles.dayOn)}
                onClick={() => toggleDay(day)}
              >
                {dayShort(day, dateLocale)}
              </button>
            ))}
          </div>
        )}
      </Field>

      <FieldRow>
        <Field label={f.starts} error={errors.startTime}>
          {(id) => <Input id={id} type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />}
        </Field>
        <Field label={f.ends} error={errors.endTime}>
          {(id) => <Input id={id} type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />}
        </Field>
      </FieldRow>

      <Field label={t.common.location}>
        {(id) => (
          <Input id={id} value={location} placeholder={f.locationPlaceholder} onChange={(e) => setLocation(e.target.value)} />
        )}
      </Field>

      <FieldGroup title={f.period}>
        <FieldRow>
          <Field label={f.from} error={errors.validFrom}>
            {(id) => <Input id={id} type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />}
          </Field>
          <Field label={f.until} error={errors.validUntil}>
            {(id) => <Input id={id} type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />}
          </Field>
        </FieldRow>
      </FieldGroup>

      <Field label={t.common.notes}>
        {(id) => (
          <Textarea id={id} rows={2} value={notes} placeholder={f.notesPlaceholder} onChange={(e) => setNotes(e.target.value)} />
        )}
      </Field>
    </Modal>
  );
}
