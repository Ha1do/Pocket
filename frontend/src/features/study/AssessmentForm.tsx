import { format, parseISO } from "date-fns";
import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ApiError } from "../../api/client";
import { useSchedule } from "../../api/schedule";
import { useDeleteAssessment, useSaveAssessment, useSubjects } from "../../api/study";
import type { Assessment, AssessmentInput, AssessmentKind, AssessmentPart, ScheduleEntry } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { CheckField, Field, FieldGroup, FieldRow, Input, Select, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { Segmented } from "../../components/ui/Segmented";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { DAYS, dayShort, shortTime } from "../../lib/dates";
import { nextOccurrences } from "../../lib/study";
import { capitalize } from "../../lib/text";

export type AssessmentFormTarget = { assessment: Assessment } | { defaults: Partial<AssessmentInput> };

const KINDS: AssessmentKind[] = ["TEST", "ASSIGNMENT", "PROJECT", "EXAM", "OTHER"];
const orNull = (v: string) => (v.trim() === "" ? null : v.trim());
/** "" -> null, "7,5" -> 7.5, "abc" -> NaN */
const toPoints = (v: string) => (v.trim() === "" ? null : Number(v.trim().replace(",", ".")));

export function AssessmentForm({ target, onClose }: { target: AssessmentFormTarget; onClose: () => void }) {
  const existing = "assessment" in target ? target.assessment : null;
  const initial: Partial<AssessmentInput> = existing ?? ("defaults" in target ? target.defaults : {});
  const { t, dateLocale } = useI18n();
  const f = t.assessmentForm;
  const subjects = useSubjects().data ?? [];
  const schedule = useSchedule().data;
  const save = useSaveAssessment();
  const remove = useDeleteAssessment();
  const toast = useToast();

  const [subjectId, setSubjectId] = useState(initial.subjectId?.toString() ?? "");
  const [title, setTitle] = useState(initial.title ?? "");
  const [kind, setKind] = useState<AssessmentKind>(initial.kind ?? "ASSIGNMENT");
  const [part, setPart] = useState<AssessmentPart>(initial.part ?? "CREDIT");
  const [classEntryId, setClassEntryId] = useState(initial.classEntryId?.toString() ?? "");
  const [atClass, setAtClass] = useState(initial.atClass ?? false);
  const [dueDate, setDueDate] = useState(initial.dueDate ?? "");
  const [dueTime, setDueTime] = useState(shortTime(initial.dueTime));
  const [maxPoints, setMaxPoints] = useState(initial.maxPoints?.toString() ?? "");
  const [points, setPoints] = useState(initial.points?.toString() ?? "");
  const [completed, setCompleted] = useState(existing ? existing.completedAt !== null : false);
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const subject = subjects.find((s) => String(s.id) === subjectId);
  const classes = useMemo(
    () =>
      (schedule ?? [])
        .filter((e) => subject && e.subjectId === subject.id)
        .sort((a, b) => DAYS.indexOf(a.dayOfWeek) - DAYS.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime)),
    [schedule, subject],
  );
  const classEntry = classes.find((e) => String(e.id) === classEntryId);

  // For "at class": the next dates this class takes place, plus the saved date if it is in the past
  const classDates = useMemo(() => {
    if (!classEntry) return [];
    const upcoming = nextOccurrences(classEntry, 12);
    return dueDate && !upcoming.includes(dueDate) ? [dueDate, ...upcoming] : upcoming;
  }, [classEntry, dueDate]);

  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: "" }));
  const classLabel = (e: ScheduleEntry) =>
    `${dayShort(e.dayOfWeek, dateLocale)} ${shortTime(e.startTime)}–${shortTime(e.endTime)}` +
    (e.classType ? ` · ${t.classType[e.classType]}` : ` · ${e.title}`);

  const changeKind = (next: AssessmentKind) => {
    setKind(next);
    if (next === "EXAM") setPart("EXAM");
    else if (kind === "EXAM") setPart("CREDIT");
    if (next === "TEST" && classEntry) setAtClass(true);
  };

  const changeClass = (id: string) => {
    setClassEntryId(id);
    clear("classEntryId");
    if (!id) setAtClass(false);
    else if (kind === "TEST") setAtClass(true);
  };

  const submit = () => {
    const local: Record<string, string> = {};
    if (!subject) local.subjectId = f.pickSubject;
    if (!title.trim()) local.title = f.titleRequired;
    const max = toPoints(maxPoints);
    const got = toPoints(points);
    if (max !== null && Number.isNaN(max)) local.maxPoints = f.notANumber;
    if (got !== null && Number.isNaN(got)) local.points = f.notANumber;
    if (Object.keys(local).length || !subject) {
      setErrors(local);
      return;
    }

    const takesPlaceAtClass = atClass && !!classEntry;
    const input: AssessmentInput = {
      subjectId: subject.id,
      title: title.trim(),
      kind,
      part: subject.grading === "CLASSIFIED" ? "CREDIT" : part,
      classEntryId: classEntry?.id ?? null,
      atClass: takesPlaceAtClass,
      dueDate: orNull(takesPlaceAtClass ? (dueDate || classDates[0] || "") : dueDate),
      dueTime: takesPlaceAtClass ? null : orNull(dueTime),
      maxPoints: max,
      points: got,
      completed,
      notes: orNull(notes),
    };
    save.mutate(
      { id: existing?.id, input },
      {
        onSuccess: () => {
          toast({ message: existing ? f.updated : f.added });
          onClose();
        },
        onError: (err) => {
          if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
          else toast({ message: err.message, tone: "error" });
        },
      },
    );
  };

  const onDelete = () => {
    if (!existing || !confirm(f.confirmDelete(existing.title))) return;
    remove.mutate(existing.id, {
      onSuccess: () => {
        toast({ message: f.deleted });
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
          <Button variant="primary" type="submit" loading={save.isPending}>
            {existing ? t.common.save : t.common.add}
          </Button>
        </>
      }
    >
      <FieldRow>
        <Field label={f.subject} error={errors.subjectId}>
          {(id) => (
            <Select
              id={id}
              value={subjectId}
              aria-invalid={!!errors.subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setClassEntryId("");
                setAtClass(false);
                clear("subjectId");
              }}
            >
              <option value="" disabled>
                {f.pickSubject}
              </option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={f.kind}>
          {(id) => (
            <Select id={id} value={kind} onChange={(e) => changeKind(e.target.value as AssessmentKind)}>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.assessmentKind[k]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </FieldRow>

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
              clear("title");
            }}
          />
        )}
      </Field>

      {subject?.grading === "SPLIT" && (
        <Field label={f.part}>
          {() => (
            <Segmented
              ariaLabel={f.part}
              fullWidth
              value={part}
              onChange={setPart}
              options={[
                { value: "CREDIT", label: t.part.CREDIT },
                { value: "EXAM", label: t.part.EXAM },
              ]}
            />
          )}
        </Field>
      )}

      <FieldGroup title={f.deadline}>
        {classes.length > 0 && (
          <Field label={f.classLabel} error={errors.classEntryId}>
            {(id) => (
              <Select id={id} value={classEntryId} onChange={(e) => changeClass(e.target.value)}>
                <option value="">{f.noClass}</option>
                {classes.map((e) => (
                  <option key={e.id} value={e.id}>
                    {classLabel(e)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}

        {classEntry && (
          <CheckField label={f.atClass} hint={f.atClassHint} checked={atClass} onChange={setAtClass} />
        )}

        {atClass && classEntry ? (
          <Field label={f.whichClass} error={errors.dueDate}>
            {(id) =>
              classDates.length === 0 ? (
                <Input id={id} disabled value={f.noUpcoming} />
              ) : (
                <Select id={id} value={dueDate || classDates[0]} onChange={(e) => setDueDate(e.target.value)}>
                  {classDates.map((d) => (
                    <option key={d} value={d}>
                      {capitalize(format(parseISO(d), "EEEE d MMM", { locale: dateLocale }))}, {shortTime(classEntry.startTime)}
                    </option>
                  ))}
                </Select>
              )
            }
          </Field>
        ) : (
          <FieldRow>
            <Field label={f.date} error={errors.dueDate}>
              {(id) => (
                <Input
                  id={id}
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    clear("dueDate");
                  }}
                />
              )}
            </Field>
            <Field label={f.time} error={errors.dueTime}>
              {(id) => <Input id={id} type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />}
            </Field>
          </FieldRow>
        )}
      </FieldGroup>

      <FieldGroup title={f.points}>
        <FieldRow>
          <Field label={f.earned} error={errors.points} hint={f.earnedHint}>
            {(id) => (
              <Input
                id={id}
                inputMode="decimal"
                value={points}
                aria-invalid={!!errors.points}
                onChange={(e) => {
                  setPoints(e.target.value);
                  clear("points");
                }}
              />
            )}
          </Field>
          <Field label={f.maxPoints} error={errors.maxPoints}>
            {(id) => (
              <Input
                id={id}
                inputMode="decimal"
                value={maxPoints}
                aria-invalid={!!errors.maxPoints}
                onChange={(e) => {
                  setMaxPoints(e.target.value);
                  clear("maxPoints");
                }}
              />
            )}
          </Field>
        </FieldRow>
      </FieldGroup>

      <CheckField label={f.completed} checked={completed} onChange={setCompleted} />

      <Field label={t.common.notes}>
        {(id) => (
          <Textarea id={id} rows={2} value={notes} placeholder={f.notesPlaceholder} onChange={(e) => setNotes(e.target.value)} />
        )}
      </Field>
    </Modal>
  );
}
