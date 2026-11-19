import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import type { Absence, Assessment, Cancellation, ScheduleEntry, Semester, Subject } from "../api/types";
import { occursOn, toISODate, todayISO } from "./dates";

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
/** Keeps 7.5 as 7.5 but turns 7.499999 into 7.5 */
export const roundPoints = (n: number) => Math.round(n * 100) / 100;

export interface PartSummary {
  /** Points available for this part (subject setting, e.g. 40). */
  max: number;
  /** Points earned so far. */
  earned: number;
  /** Max points of the items already graded; earned/graded = how well it is going. */
  graded: number;
  /** Max points of items not graded yet: what can still be won. */
  open: number;
  /** Items in this part that have points assigned. */
  gradedCount: number;
}

export interface GradeSummary {
  credit: PartSummary;
  /** null for classified subjects (no skúška). */
  exam: PartSummary | null;
  total: number;
  totalMax: number;
  /** null when the subject has no minimum for the zápočet */
  creditReached: boolean | null;
}

function part(items: Assessment[], max: number): PartSummary {
  const graded = items.filter((a) => a.points !== null);
  const ungraded = items.filter((a) => a.points === null);
  return {
    max,
    earned: roundPoints(sum(graded.map((a) => a.points!))),
    graded: roundPoints(sum(graded.map((a) => a.maxPoints ?? 0))),
    open: roundPoints(sum(ungraded.map((a) => a.maxPoints ?? 0))),
    gradedCount: graded.length,
  };
}

export function gradeSummary(subject: Subject, assessments: Assessment[]): GradeSummary {
  const own = assessments.filter((a) => a.subjectId === subject.id);
  const credit = part(
    own.filter((a) => a.part === "CREDIT" || subject.grading === "CLASSIFIED"),
    subject.creditPoints,
  );
  const exam =
    subject.grading === "SPLIT"
      ? part(
          own.filter((a) => a.part === "EXAM"),
          subject.examPoints,
        )
      : null;
  return {
    credit,
    exam,
    total: roundPoints(credit.earned + (exam?.earned ?? 0)),
    totalMax: subject.creditPoints + (exam ? subject.examPoints : 0),
    creditReached: subject.creditMin === null ? null : credit.earned >= subject.creditMin,
  };
}

export interface AbsenceSummary {
  count: number;
  limit: number;
  left: number;
  tone: "neutral" | "warning" | "danger";
}

export function absenceSummary(subject: Subject, absences: Absence[]): AbsenceSummary {
  const count = absences.filter((a) => a.subjectId === subject.id).length;
  const left = subject.absenceLimit - count;
  return {
    count,
    limit: subject.absenceLimit,
    left,
    tone: left < 0 ? "danger" : left <= 1 ? "warning" : "neutral",
  };
}

/** Next dates (from today on) when a weekly class takes place, respecting its semester bounds. */
export function nextOccurrences(entry: ScheduleEntry, count: number, from = new Date()): string[] {
  const dates: string[] = [];
  for (let i = 0; i < 7 * 30 && dates.length < count; i++) {
    const day = addDays(from, i);
    if (occursOn(entry, day)) dates.push(toISODate(day));
  }
  return dates;
}

/** Previous dates (before today) of a weekly class, most recent first. */
export function pastOccurrences(entry: ScheduleEntry, count: number, from = new Date()): string[] {
  const dates: string[] = [];
  for (let i = 1; i < 7 * 30 && dates.length < count; i++) {
    const day = addDays(from, -i);
    if (occursOn(entry, day)) dates.push(toISODate(day));
  }
  return dates;
}

export const isDone = (a: Assessment) => a.completedAt !== null;

/** Open first by deadline (no deadline last), then done ones. */
export function byDeadline(a: Assessment, b: Assessment) {
  return (
    Number(isDone(a)) - Number(isDone(b)) ||
    (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
    (a.dueTime ?? "").localeCompare(b.dueTime ?? "") ||
    a.id - b.id
  );
}

/** The nearest open assessment of a subject (today or later). */
export function nextAssessment(subjectId: number, assessments: Assessment[]): Assessment | undefined {
  const today = todayISO();
  return assessments
    .filter((a) => a.subjectId === subjectId && !isDone(a) && a.dueDate !== null && a.dueDate >= today)
    .sort(byDeadline)[0];
}

export const isOverdue = (a: Assessment) => !isDone(a) && a.dueDate !== null && a.dueDate < todayISO();


/** Teaching week (1..weeks) that `date` falls into, or null outside the semester. */
export function semesterWeek(semester: Semester | null | undefined, date: Date): number | null {
  if (!semester) return null;
  const days = differenceInCalendarDays(date, parseISO(semester.startDate));
  if (days < 0) return null;
  const week = Math.floor(days / 7) + 1;
  return week <= semester.weeks ? week : null;
}

/** Fast "is this occurrence cancelled?" lookup. */
export function cancelledSet(cancellations: Cancellation[] | undefined): Set<string> {
  return new Set((cancellations ?? []).map((c) => `${c.scheduleEntryId}|${c.date}`));
}

export const isCancelled = (set: Set<string>, entryId: number, iso: string) => set.has(`${entryId}|${iso}`);
