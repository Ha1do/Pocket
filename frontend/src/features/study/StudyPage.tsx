import { format, parseISO } from "date-fns";
import { ArrowRight, CalendarRange, FileUp, GraduationCap, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useSemester } from "../../api/study";
import type { Assessment, Subject } from "../../api/types";
import { Page, Panel } from "../../components/layout/Page";
import { Button } from "../../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/EmptyState";
import { useI18n } from "../../i18n/i18n";
import { relativeDay, shortTime, todayISO } from "../../lib/dates";
import { absenceSummary, byDeadline, isDone, nextAssessment, semesterWeek } from "../../lib/study";
import { capitalize } from "../../lib/text";
import { TaskForm, type TaskFormTarget } from "../tasks/TaskForm";
import { AssessmentForm, type AssessmentFormTarget } from "./AssessmentForm";
import { AssessmentRow, planTaskDefaults } from "./AssessmentRow";
import { AbsenceDots, GradeBars } from "./Metrics";
import { ImportDialog } from "./ImportDialog";
import { SemesterForm } from "./SemesterForm";
import { SubjectForm } from "./SubjectForm";
import { useStudyData } from "./useStudyData";
import styles from "./Study.module.css";

function SubjectCard({
  subject,
  assessments,
  absences,
}: {
  subject: Subject;
  assessments: Assessment[];
  absences: ReturnType<typeof useStudyData>["absences"];
}) {
  const { t, dateLocale } = useI18n();
  const next = nextAssessment(subject.id, assessments);
  return (
    <Link to={`/study/${subject.id}`} className={styles.card}>
      <div className={styles.cardHead}>
        <span className={styles.cardTitle}>{subject.name}</span>
        {subject.code && <span className={styles.code}>{subject.code}</span>}
      </div>
      <GradeBars subject={subject} assessments={assessments} />
      <AbsenceDots summary={absenceSummary(subject, absences)} />
      <div className={styles.next}>
        <ArrowRight />
        <span>
          {next
            ? `${t.assessmentKind[next.kind]} · ${next.title} · ${relativeDay(next.dueDate!, t, dateLocale)}${
                next.dueTime ? ` ${shortTime(next.dueTime)}` : ""
              }`
            : t.study.nothingNext}
        </span>
      </div>
    </Link>
  );
}

export function StudyPage() {
  const data = useStudyData();
  const { t, dateLocale } = useI18n();
  const [subjectForm, setSubjectForm] = useState(false);
  const [assessmentForm, setAssessmentForm] = useState<AssessmentFormTarget | null>(null);
  const [taskForm, setTaskForm] = useState<TaskFormTarget | null>(null);

  const subjectById = new Map(data.subjects.map((s) => [s.id, s]));
  const open = data.assessments.filter((a) => !isDone(a)).sort(byDeadline);
  const semesterQuery = useSemester();
  const semester = semesterQuery.data ?? null;
  const [semesterForm, setSemesterForm] = useState(false);
  const [importing, setImporting] = useState(false);
  const week = semesterWeek(semester, new Date());
  const today = todayISO();
  const semesterLabel = !semester
    ? null
    : week !== null
      ? capitalize(t.tasks.week(week, semester.weeks))
      : today < semester.startDate
        ? t.study.semesterStarts(format(parseISO(semester.startDate), "d MMMM", { locale: dateLocale }))
        : t.study.semesterOver;

  return (
    <Page
      title={t.study.title}
      subtitle={
        [
          semesterLabel,
          data.subjects.length > 0 && t.study.subjects(data.subjects.length),
          data.subjects.length > 0 && t.study.openItems(open.length),
        ]
          .filter(Boolean)
          .join(" · ") || undefined
      }
      actions={
        <>
          {semester && (
            <Button icon={<CalendarRange />} onClick={() => setSemesterForm(true)}>
              {t.study.semester}
            </Button>
          )}
          <Button icon={<FileUp />} onClick={() => setImporting(true)}>
            {t.importIcs.button}
          </Button>
          {data.subjects.length > 0 && (
            <Button icon={<Plus />} onClick={() => setAssessmentForm({ defaults: {} })}>
              {t.study.addAssessment}
            </Button>
          )}
          <Button variant="primary" icon={<Plus />} onClick={() => setSubjectForm(true)}>
            {t.study.newSubject}
          </Button>
        </>
      }
    >
      {!semesterQuery.isPending && !semester && (
        <div className={styles.banner}>
          <span>{t.study.semesterNotSet}</span>
          <Button icon={<CalendarRange />} onClick={() => setSemesterForm(true)}>
            {t.study.semesterSetUp}
          </Button>
        </div>
      )}

      {data.error ? (
        <ErrorState error={data.error} onRetry={data.retry} />
      ) : data.loading ? (
        <LoadingState />
      ) : data.subjects.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<GraduationCap />}
            title={t.study.emptyTitle}
            action={
              <div className={styles.emptyActions}>
                <Button variant="primary" icon={<FileUp />} onClick={() => setImporting(true)}>
                  {t.importIcs.button}
                </Button>
                <Button icon={<Plus />} onClick={() => setSubjectForm(true)}>
                  {t.study.addFirst}
                </Button>
              </div>
            }
          >
            {t.study.emptyText}
          </EmptyState>
        </Panel>
      ) : (
        <>
          <div className={styles.grid}>
            {data.subjects.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} assessments={data.assessments} absences={data.absences} />
            ))}
          </div>

          <Panel title={t.study.upcoming} count={open.length}>
            {open.length === 0 ? (
              <p className={styles.hint}>{t.study.upcomingEmpty}</p>
            ) : (
              open.map((a) => (
                <AssessmentRow
                  key={a.id}
                  assessment={a}
                  subject={subjectById.get(a.subjectId)}
                  showSubject
                  plannedCount={data.plannedCount.get(a.id)}
                  onOpen={(assessment) => setAssessmentForm({ assessment })}
                  onPlan={(assessment) =>
                    setTaskForm({ defaults: planTaskDefaults(assessment, subjectById.get(assessment.subjectId)) })
                  }
                />
              ))
            )}
          </Panel>
        </>
      )}

      {subjectForm && <SubjectForm onClose={() => setSubjectForm(false)} />}
      {semesterForm && <SemesterForm semester={semester} onClose={() => setSemesterForm(false)} />}
      {importing && <ImportDialog onClose={() => setImporting(false)} />}
      {assessmentForm && <AssessmentForm target={assessmentForm} onClose={() => setAssessmentForm(null)} />}
      {taskForm && <TaskForm target={taskForm} onClose={() => setTaskForm(null)} />}
    </Page>
  );
}
