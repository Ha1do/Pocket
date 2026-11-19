import { format, parseISO } from "date-fns";
import { ChevronLeft, ClipboardList, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useDeleteAbsence, useMarkAbsence } from "../../api/study";
import { Page, Panel } from "../../components/layout/Page";
import { Badge } from "../../components/ui/Badge";
import { Button, IconButton } from "../../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Field";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { DAYS, dayShort, shortTime, todayISO } from "../../lib/dates";
import { absenceSummary, byDeadline } from "../../lib/study";
import { capitalize } from "../../lib/text";
import { ScheduleForm, type ScheduleFormTarget } from "../schedule/ScheduleForm";
import { TaskForm, type TaskFormTarget } from "../tasks/TaskForm";
import { AssessmentForm, type AssessmentFormTarget } from "./AssessmentForm";
import { AssessmentRow, planTaskDefaults } from "./AssessmentRow";
import { AbsenceDots, GradeBars } from "./Metrics";
import { SubjectForm } from "./SubjectForm";
import { useStudyData } from "./useStudyData";
import styles from "./Study.module.css";

export function SubjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const data = useStudyData();
  const { t, dateLocale } = useI18n();
  const toast = useToast();
  const markAbsence = useMarkAbsence();
  const deleteAbsence = useDeleteAbsence();

  const [editing, setEditing] = useState(false);
  const [assessmentForm, setAssessmentForm] = useState<AssessmentFormTarget | null>(null);
  const [taskForm, setTaskForm] = useState<TaskFormTarget | null>(null);
  const [entryForm, setEntryForm] = useState<ScheduleFormTarget | null>(null);
  const [absenceDate, setAbsenceDate] = useState(todayISO);

  const subject = data.subjects.find((s) => String(s.id) === id);
  const back = (
    <Link to="/study" className={styles.back}>
      <ChevronLeft /> {t.study.allSubjects}
    </Link>
  );

  if (data.error || data.loading || !subject) {
    return (
      <Page title={subject?.name ?? t.study.title} toolbar={back}>
        {data.error ? (
          <ErrorState error={data.error} onRetry={data.retry} />
        ) : data.loading ? (
          <LoadingState />
        ) : (
          <Panel>
            <EmptyState icon={<ClipboardList />} title={t.study.notFound} />
          </Panel>
        )}
      </Page>
    );
  }

  const assessments = data.assessments.filter((a) => a.subjectId === subject.id).sort(byDeadline);
  const absences = data.absences.filter((a) => a.subjectId === subject.id).sort((a, b) => b.date.localeCompare(a.date));
  const classes = data.schedule
    .filter((e) => e.subjectId === subject.id)
    .sort((a, b) => DAYS.indexOf(a.dayOfWeek) - DAYS.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime));
  const longDate = (iso: string) => capitalize(format(parseISO(iso), "EEEE d MMMM", { locale: dateLocale }));

  const addAbsence = () => {
    if (!absenceDate) return;
    markAbsence.mutate(
      { subjectId: subject.id, date: absenceDate },
      {
        onSuccess: () => toast({ message: t.scheduleForm.absentMarked }),
        onError: (err) => toast({ message: err.message, tone: "error" }),
      },
    );
  };

  return (
    <Page
      title={subject.name}
      subtitle={[
        subject.code,
        subject.grading === "SPLIT"
          ? t.study.gradingSplit(subject.creditPoints, subject.examPoints)
          : t.study.gradingClassified,
      ]
        .filter(Boolean)
        .join(" · ")}
      actions={
        <>
          <Button icon={<Pencil />} onClick={() => setEditing(true)}>
            {t.study.editSubject}
          </Button>
          <Button
            variant="primary"
            icon={<Plus />}
            onClick={() => setAssessmentForm({ defaults: { subjectId: subject.id } })}
          >
            {t.study.addAssessment}
          </Button>
        </>
      }
      toolbar={back}
    >
      <div className={styles.layout}>
        <Panel title={t.study.assessments} count={assessments.filter((a) => a.completedAt === null).length}>
          {assessments.length === 0 ? (
            <EmptyState icon={<ClipboardList />} title={t.study.assessmentsEmptyTitle}>
              {t.study.assessmentsEmptyText}
            </EmptyState>
          ) : (
            assessments.map((a) => (
              <AssessmentRow
                key={a.id}
                assessment={a}
                subject={subject}
                plannedCount={data.plannedCount.get(a.id)}
                onOpen={(assessment) => setAssessmentForm({ assessment })}
                onPlan={(assessment) => setTaskForm({ defaults: planTaskDefaults(assessment, subject) })}
              />
            ))
          )}
        </Panel>

        <div className={styles.side}>
          <Panel title={t.study.grade}>
            <div className={styles.panelBody}>
              <GradeBars subject={subject} assessments={data.assessments} detailed />
            </div>
          </Panel>

          <Panel title={t.study.absences}>
            <div className={styles.panelBody}>
              <AbsenceDots summary={absenceSummary(subject, data.absences)} />
            </div>
            <form
              className={styles.addAbsence}
              onSubmit={(e) => {
                e.preventDefault();
                addAbsence();
              }}
            >
              <Input
                type="date"
                value={absenceDate}
                max={todayISO()}
                aria-label={t.assessmentForm.date}
                onChange={(e) => setAbsenceDate(e.target.value)}
              />
              <Button type="submit" loading={markAbsence.isPending}>
                {t.study.markAbsence}
              </Button>
            </form>
            {absences.length === 0 ? (
              <p className={styles.hint}>{t.study.noAbsences}</p>
            ) : (
              <div className={styles.list}>
                {absences.map((a) => (
                  <div key={a.id} className={styles.listItem}>
                    <span className={styles.listMain}>
                      <span>{longDate(a.date)}</span>
                      {a.note && <span className={styles.listMeta}>{a.note}</span>}
                    </span>
                    <IconButton
                      label={t.study.removeAbsence(longDate(a.date))}
                      onClick={() =>
                        deleteAbsence.mutate(a.id, { onSuccess: () => toast({ message: t.scheduleForm.absentRemoved }) })
                      }
                    >
                      <X />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel
            title={t.study.classes}
            actions={
              <Button
                size="sm"
                variant="ghost"
                icon={<Plus />}
                onClick={() =>
                  setEntryForm({
                    defaults: {
                      title: subject.name,
                      kind: "CLASS",
                      subjectId: subject.id,
                      classType: "EXERCISE",
                      attendanceRequired: true,
                    },
                  })
                }
              >
                {t.study.addClass}
              </Button>
            }
          >
            {classes.length === 0 ? (
              <p className={styles.hint}>{t.study.classesEmpty}</p>
            ) : (
              <div className={styles.list}>
                {classes.map((e) => (
                  <button key={e.id} type="button" className={styles.listItem} onClick={() => setEntryForm({ entry: e })}>
                    <span className={cx(styles.swatch, e.classType === "LECTURE" && styles.lecture)} />
                    <span className={styles.listMain}>
                      <span className={styles.listTitle}>
                        {capitalize(dayShort(e.dayOfWeek, dateLocale))} {shortTime(e.startTime)}–{shortTime(e.endTime)}
                      </span>
                      <span className={styles.listMeta}>
                        {[e.classType ? t.classType[e.classType] : e.title, e.location].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {e.attendanceRequired && <Badge tone="warning">{t.study.required}</Badge>}
                  </button>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>

      {editing && <SubjectForm subject={subject} onClose={() => setEditing(false)} onDeleted={() => navigate("/study")} />}
      {assessmentForm && <AssessmentForm target={assessmentForm} onClose={() => setAssessmentForm(null)} />}
      {taskForm && <TaskForm target={taskForm} onClose={() => setTaskForm(null)} />}
      {entryForm && <ScheduleForm target={entryForm} onClose={() => setEntryForm(null)} />}
    </Page>
  );
}
