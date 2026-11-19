import { useMemo } from "react";
import { useSchedule } from "../../api/schedule";
import { useAbsences, useAssessments, useSubjects } from "../../api/study";
import { useTasks } from "../../api/tasks";

/** Everything the study screens combine: subjects, their tests, absences, classes and planned tasks. */
export function useStudyData() {
  const subjects = useSubjects();
  const assessments = useAssessments();
  const absences = useAbsences();
  const schedule = useSchedule();
  const tasks = useTasks();
  const queries = [subjects, assessments, absences, schedule, tasks];

  const data = useMemo(() => {
    const taskList = tasks.data ?? [];
    // How many open tasks were planned for each assessment ("Plan time")
    const plannedCount = new Map<number, number>();
    taskList.forEach((task) => {
      if (task.assessmentId !== null && task.status !== "DONE") {
        plannedCount.set(task.assessmentId, (plannedCount.get(task.assessmentId) ?? 0) + 1);
      }
    });
    return {
      subjects: subjects.data ?? [],
      assessments: assessments.data ?? [],
      absences: absences.data ?? [],
      schedule: schedule.data ?? [],
      tasks: taskList,
      plannedCount,
    };
  }, [subjects.data, assessments.data, absences.data, schedule.data, tasks.data]);

  return {
    ...data,
    error: queries.find((q) => q.error)?.error ?? null,
    loading: queries.some((q) => q.isPending),
    retry: () => queries.forEach((q) => void q.refetch()),
  };
}
