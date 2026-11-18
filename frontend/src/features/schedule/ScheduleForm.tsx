import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../api/client";
import { useDeleteScheduleEntry, useSaveScheduleEntry } from "../../api/schedule";
import type { DayOfWeek, ScheduleEntry, ScheduleInput, ScheduleKind } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { Field, FieldGroup, FieldRow, Input, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { Segmented } from "../../components/ui/Segmented";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { DAYS, dayShort, shortTime } from "../../lib/dates";
import styles from "./ScheduleForm.module.css";

export type ScheduleFormTarget = { entry: ScheduleEntry } | { defaults: Partial<ScheduleInput> };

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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const save = useSaveScheduleEntry();
  const remove = useDeleteScheduleEntry();
  const toast = useToast();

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
