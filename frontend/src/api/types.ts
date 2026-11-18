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
}

export type ScheduleInput = Omit<ScheduleEntry, "id">;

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
