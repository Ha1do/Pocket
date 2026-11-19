import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../api/client";
import { useDeleteSubject, useSaveSubject } from "../../api/study";
import type { Grading, Subject, SubjectInput } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { Field, FieldGroup, FieldRow, Input, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { Segmented } from "../../components/ui/Segmented";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";

/** Common credit/exam splits, picked with one click. */
const SPLITS = [
  [30, 70],
  [40, 60],
  [50, 50],
] as const;

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());
const toInt = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN);

export function SubjectForm({
  subject,
  onClose,
  onDeleted,
}: {
  subject?: Subject;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const { t } = useI18n();
  const f = t.subjectForm;
  const save = useSaveSubject();
  const remove = useDeleteSubject();
  const toast = useToast();

  const [name, setName] = useState(subject?.name ?? "");
  const [code, setCode] = useState(subject?.code ?? "");
  const [grading, setGrading] = useState<Grading>(subject?.grading ?? "SPLIT");
  const [creditPoints, setCreditPoints] = useState(String(subject?.creditPoints ?? 40));
  const [examPoints, setExamPoints] = useState(String(subject?.examPoints || 60));
  const [creditMin, setCreditMin] = useState(subject?.creditMin?.toString() ?? "");
  const [absenceLimit, setAbsenceLimit] = useState(String(subject?.absenceLimit ?? 3));
  const [notes, setNotes] = useState(subject?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: "" }));

  const changeGrading = (next: Grading) => {
    setGrading(next);
    // Sensible totals when switching: classified is out of 100, split defaults to 40/60
    if (next === "CLASSIFIED" && creditPoints === "40") setCreditPoints("100");
    if (next === "SPLIT" && creditPoints === "100") setCreditPoints("40");
  };

  const submit = () => {
    const local: Record<string, string> = {};
    if (!name.trim()) local.name = f.nameRequired;
    const credit = toInt(creditPoints);
    const exam = grading === "SPLIT" ? toInt(examPoints) : 0;
    const min = creditMin.trim() === "" ? null : toInt(creditMin);
    const limit = toInt(absenceLimit);
    if (Number.isNaN(credit) || credit < 1) local.creditPoints = f.notANumber;
    if (Number.isNaN(exam)) local.examPoints = f.notANumber;
    if (min !== null && Number.isNaN(min)) local.creditMin = f.notANumber;
    if (Number.isNaN(limit)) local.absenceLimit = f.notANumber;
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }

    const input: SubjectInput = {
      name: name.trim(),
      code: orNull(code),
      grading,
      creditPoints: credit,
      examPoints: exam,
      creditMin: min,
      absenceLimit: limit,
      notes: orNull(notes),
    };
    save.mutate(
      { id: subject?.id, input },
      {
        onSuccess: () => {
          toast({ message: subject ? f.updated : f.added });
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
    if (!subject || !confirm(f.confirmDelete(subject.name))) return;
    remove.mutate(subject.id, {
      onSuccess: () => {
        toast({ message: f.deleted });
        onClose();
        onDeleted?.();
      },
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={subject ? f.editTitle : f.newTitle}
      onSubmit={submit}
      footer={
        <>
          {subject && (
            <Button variant="danger" icon={<Trash2 />} onClick={onDelete} loading={remove.isPending}>
              {t.common.delete}
            </Button>
          )}
          <span style={{ flex: 1 }} />
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" type="submit" loading={save.isPending}>
            {subject ? t.common.save : t.common.add}
          </Button>
        </>
      }
    >
      <FieldRow>
        <Field label={f.name} error={errors.name}>
          {(id) => (
            <Input
              id={id}
              autoFocus
              value={name}
              placeholder={f.namePlaceholder}
              aria-invalid={!!errors.name}
              onChange={(e) => {
                setName(e.target.value);
                clear("name");
              }}
            />
          )}
        </Field>
        <Field label={f.code} error={errors.code}>
          {(id) => <Input id={id} value={code} placeholder={f.codePlaceholder} onChange={(e) => setCode(e.target.value)} />}
        </Field>
      </FieldRow>

      <FieldGroup title={f.grading}>
        <Field label={f.grading} hint={grading === "SPLIT" ? f.splitHint : f.classifiedHint}>
          {() => (
            <Segmented
              ariaLabel={f.grading}
              fullWidth
              value={grading}
              onChange={changeGrading}
              options={[
                { value: "SPLIT", label: f.split },
                { value: "CLASSIFIED", label: f.classified },
              ]}
            />
          )}
        </Field>

        {grading === "SPLIT" && (
          <Segmented
            ariaLabel={f.grading}
            size="sm"
            value={`${creditPoints}/${examPoints}`}
            onChange={(v) => {
              const [c = "40", e = "60"] = v.split("/");
              setCreditPoints(c);
              setExamPoints(e);
              clear("creditPoints");
              clear("examPoints");
            }}
            options={SPLITS.map(([c, e]) => ({ value: `${c}/${e}`, label: `${c}/${e}` }))}
          />
        )}

        <FieldRow>
          <Field label={grading === "SPLIT" ? f.creditPoints : f.totalPoints} error={errors.creditPoints}>
            {(id) => (
              <Input
                id={id}
                inputMode="numeric"
                value={creditPoints}
                aria-invalid={!!errors.creditPoints}
                onChange={(e) => {
                  setCreditPoints(e.target.value);
                  clear("creditPoints");
                }}
              />
            )}
          </Field>
          {grading === "SPLIT" && (
            <Field label={f.examPoints} error={errors.examPoints}>
              {(id) => (
                <Input
                  id={id}
                  inputMode="numeric"
                  value={examPoints}
                  aria-invalid={!!errors.examPoints}
                  onChange={(e) => {
                    setExamPoints(e.target.value);
                    clear("examPoints");
                  }}
                />
              )}
            </Field>
          )}
        </FieldRow>

        <Field label={f.creditMin} error={errors.creditMin} hint={f.creditMinHint}>
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              value={creditMin}
              aria-invalid={!!errors.creditMin}
              onChange={(e) => {
                setCreditMin(e.target.value);
                clear("creditMin");
              }}
            />
          )}
        </Field>
      </FieldGroup>

      <Field label={f.absenceLimit} error={errors.absenceLimit} hint={f.absenceLimitHint}>
        {(id) => (
          <Input
            id={id}
            inputMode="numeric"
            value={absenceLimit}
            aria-invalid={!!errors.absenceLimit}
            onChange={(e) => {
              setAbsenceLimit(e.target.value);
              clear("absenceLimit");
            }}
          />
        )}
      </Field>

      <Field label={t.common.notes}>
        {(id) => <Textarea id={id} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />}
      </Field>
    </Modal>
  );
}
