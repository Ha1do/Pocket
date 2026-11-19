// Mirrors the backend DTOs (com.pocket.backend.*Dtos). Dates are ISO strings:
// LocalDate -> "2026-11-17", LocalTime -> "09:30:00", Instant -> ISO timestamp.

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface Task {
  id: number;
  title: string;
  notes: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  plannedDate: string | null;
  startTime: string | null;
  endTime: string | null;
  dueDate: string | null;
  dueTime: string | null;
  location: string | null;
  /** Set when the task is time planned for a test/assignment. */
  assessmentId: number | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskInput = Omit<Task, "id" | "completedAt" | "createdAt" | "updatedAt">;

export type ScheduleKind = "CLASS" | "WORK" | "SPORT" | "OTHER";
export type DayOfWeek = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

export interface ScheduleEntry {
  id: number;
  title: string;
  kind: ScheduleKind;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  location: string | null;
  notes: string | null;
  validFrom: string | null;
  validUntil: string | null;
  /** Classes only: the subject, prednáška/cvičenie, and whether missing it counts as an absence. */
  subjectId: number | null;
  classType: ClassType | null;
  attendanceRequired: boolean;
}

export type ScheduleInput = Omit<ScheduleEntry, "id">;

export type ClassType = "LECTURE" | "EXERCISE";

/** SPLIT = zápočet + skúška (e.g. 40/60); CLASSIFIED = the whole grade is earned in the semester. */
export type Grading = "SPLIT" | "CLASSIFIED";

export interface Subject {
  id: number;
  name: string;
  code: string | null;
  grading: Grading;
  creditPoints: number;
  creditMin: number | null;
  examPoints: number;
  absenceLimit: number;
  notes: string | null;
}

export type SubjectInput = Omit<Subject, "id">;

export type AssessmentKind = "TEST" | "ASSIGNMENT" | "PROJECT" | "EXAM" | "OTHER";
export type AssessmentPart = "CREDIT" | "EXAM";

export interface Assessment {
  id: number;
  subjectId: number;
  title: string;
  kind: AssessmentKind;
  part: AssessmentPart;
  classEntryId: number | null;
  /** Takes place during that class, so the deadline is the class start. */
  atClass: boolean;
  dueDate: string | null;
  dueTime: string | null;
  maxPoints: number | null;
  points: number | null;
  completedAt: string | null;
  notes: string | null;
}

export type AssessmentInput = Omit<Assessment, "id" | "completedAt"> & { completed: boolean };

export interface Absence {
  id: number;
  subjectId: number;
  date: string;
  note: string | null;
}

export type StorageLocation = "FRIDGE" | "FREEZER" | "PANTRY" | "OTHER";

export interface InventoryItem {
  id: number;
  name: string;
  storage: StorageLocation;
  quantity: number | null;
  unit: string | null;
  shared: boolean;
  purchasedOn: string | null;
  expiresOn: string | null;
  notes: string | null;
  consumedAt: string | null;
  createdAt: string;
}

export type InventoryInput = Omit<InventoryItem, "id" | "consumedAt" | "createdAt">;

/** One skipped occurrence of a weekly entry ("no class on this day"). */
export interface Cancellation {
  id: number;
  scheduleEntryId: number;
  date: string;
  note: string | null;
}

/** Teaching period: week 1 starts on startDate. */
export interface Semester {
  startDate: string;
  weeks: number;
  endDate: string;
}

export interface ImportItem {
  subjectName: string;
  subjectCode: string | null;
  newSubject: boolean;
  typeLabel: string | null;
  classType: ClassType | null;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  location: string | null;
  validFrom: string | null;
  validUntil: string | null;
  status: "NEW" | "DUPLICATE";
}

export interface ImportResult {
  items: ImportItem[];
  newSubjects: number;
  newClasses: number;
  duplicates: number;
  skippedEvents: number;
  /** Classes without a subject that "remove old classes" would delete */
  unlinkedClasses: number;
  applied: boolean;
}
