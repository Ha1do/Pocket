import type { TaskPriority } from "../api/types";

/** Higher = more important; used for sorting the backlog. Display names live in i18n. */
export const PRIORITY_RANK: Record<TaskPriority, number> = { URGENT: 3, HIGH: 2, MEDIUM: 1, LOW: 0 };
