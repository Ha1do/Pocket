import { GraduationCap, Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../api/client";
import { useAssessments, useSubjects } from "../../api/study";
import { useDeleteTask, useSaveTask } from "../../api/tasks";
import type { Task, TaskInput, TaskPriority, TaskStatus } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { Field, FieldGroup, FieldRow, Input, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { Segmented } from "../../components/ui/Segmented";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { shortTime } from "../../lib/dates";
import styles from "./TaskForm.module.css";

/** What the form opens with: an existing task, or defaults for a new one. */
export type TaskFormTarget = { task: Task } | { defaults: Partial<TaskInput> };

interface Draft {
  title: string;
  notes: string;
  status: TaskStatus;
  priority: TaskPriority;
  plannedDate: string;
  startTime: string;
  endTime: string;
  dueDate: string;
  dueTime: string;
  location: string;
  assessmentId: number | null;
}

function toDraft(target: TaskFormTarget): Draft {
  const t: Partial<TaskInput> = "task" in target ? target.task : target.defaults;
  return {
    title: t.title ?? "",
    notes: t.notes ?? "",
    status: t.status ?? "TODO",
    priority: t.priority ?? "MEDIUM",
    plannedDate: t.plannedDate ?? "",
    startTime: shortTime(t.startTime),
    endTime: shortTime(t.endTime),
    dueDate: t.dueDate ?? "",
    dueTime: shortTime(t.dueTime),
    location: t.location ?? "",
    assessmentId: t.assessmentId ?? null,
  };
}

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

function toInput(d: Draft): TaskInput {
  return {
    title: d.title.trim(),
    notes: orNull(d.notes),
    status: d.status,
    priority: d.priority,
    plannedDate: orNull(d.plannedDate),
    startTime: orNull(d.startTime),
    endTime: orNull(d.endTime),
    dueDate: orNull(d.dueDate),
    dueTime: orNull(d.dueTime),
    location: orNull(d.location),
    assessmentId: d.assessmentId,
  };
}

const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];

export function TaskForm({ target, onClose }: { target: TaskFormTarget; onClose: () => void }) {
  const existing = "task" in target ? target.task : null;
  const [draft, setDraft] = useState<Draft>(() => toDraft(target));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSaveTask();
  const remove = useDeleteTask();
  const toast = useToast();
  const { t } = useI18n();
  const f = t.taskForm;
  const assessments = useAssessments().data;
  const subjects = useSubjects().data;
  const linked = assessments?.find((a) => a.id === draft.assessmentId);
  const linkedSubject = subjects?.find((s) => s.id === linked?.subjectId);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const submit = () => {
    if (!draft.title.trim()) {
      setErrors({ title: f.titleRequired });
      return;
    }
    save.mutate(
      { id: existing?.id, input: toInput(draft) },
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
            {existing ? t.common.save : f.submitNew}
          </Button>
        </>
      }
    >
      <Field label={f.title} error={errors.title}>
        {(id) => (
          <Input
            id={id}
            autoFocus
            value={draft.title}
            placeholder={f.titlePlaceholder}
            aria-invalid={!!errors.title}
            onChange={(e) => set("title", e.target.value)}
          />
        )}
      </Field>

      {linked && (
        <p className={styles.linked}>
          <GraduationCap />
          {linkedSubject ? `${linkedSubject.name} · ` : ""}
          {t.assessmentKind[linked.kind]}: {linked.title}
        </p>
      )}

      <Field label={f.priority}>
        {() => (
          <Segmented
            ariaLabel={f.priority}
            fullWidth
            value={draft.priority}
            onChange={(v) => set("priority", v)}
            options={PRIORITIES.map((p) => ({ value: p, label: t.priority[p] }))}
          />
        )}
      </Field>

      {existing && (
        <Field label={f.status}>
          {() => (
            <Segmented
              ariaLabel={f.status}
              fullWidth
              value={draft.status}
              onChange={(v) => set("status", v)}
              options={STATUSES.map((s) => ({ value: s, label: t.status[s] }))}
            />
          )}
        </Field>
      )}

      <FieldGroup title={f.when}>
        <Field label={f.day} error={errors.plannedDate} hint={f.dayHint}>
          {(id) => (
            <Input id={id} type="date" value={draft.plannedDate} onChange={(e) => set("plannedDate", e.target.value)} />
          )}
        </Field>
        <FieldRow>
          <Field label={f.from} error={errors.startTime}>
            {(id) => (
              <Input id={id} type="time" value={draft.startTime} onChange={(e) => set("startTime", e.target.value)} />
            )}
          </Field>
          <Field label={f.to} error={errors.endTime}>
            {(id) => <Input id={id} type="time" value={draft.endTime} onChange={(e) => set("endTime", e.target.value)} />}
          </Field>
        </FieldRow>
      </FieldGroup>

      <FieldGroup title={f.deadline}>
        <FieldRow>
          <Field label={f.date} error={errors.dueDate}>
            {(id) => <Input id={id} type="date" value={draft.dueDate} onChange={(e) => set("dueDate", e.target.value)} />}
          </Field>
          <Field label={f.time} error={errors.dueTime}>
            {(id) => <Input id={id} type="time" value={draft.dueTime} onChange={(e) => set("dueTime", e.target.value)} />}
          </Field>
        </FieldRow>
      </FieldGroup>

      <Field label={t.common.location}>
        {(id) => (
          <Input
            id={id}
            value={draft.location}
            placeholder={f.locationPlaceholder}
            onChange={(e) => set("location", e.target.value)}
          />
        )}
      </Field>

      <Field label={t.common.notes}>
        {(id) => <Textarea id={id} value={draft.notes} rows={3} onChange={(e) => set("notes", e.target.value)} />}
      </Field>
    </Modal>
  );
}
