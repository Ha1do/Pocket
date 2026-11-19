import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, json } from "./client";
import type { Absence, Assessment, AssessmentInput, ImportResult, Semester, Subject, SubjectInput } from "./types";

const SUBJECTS = ["subjects"] as const;
const ASSESSMENTS = ["assessments"] as const;
const ABSENCES = ["absences"] as const;

export function useSubjects() {
  return useQuery({ queryKey: SUBJECTS, queryFn: () => api<Subject[]>("/subjects") });
}

export function useAssessments() {
  return useQuery({ queryKey: ASSESSMENTS, queryFn: () => api<Assessment[]>("/assessments") });
}

export function useAbsences() {
  return useQuery({ queryKey: ABSENCES, queryFn: () => api<Absence[]>("/absences") });
}

export function useSaveSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: SubjectInput }) =>
      id
        ? api<Subject>(`/subjects/${id}`, { method: "PUT", body: json(input) })
        : api<Subject>("/subjects", { method: "POST", body: json(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: SUBJECTS }),
  });
}

export function useDeleteSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/subjects/${id}`, { method: "DELETE" }),
    // Deleting a subject removes its assessments/absences and unlinks its classes
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSaveAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: AssessmentInput }) =>
      id
        ? api<Assessment>(`/assessments/${id}`, { method: "PUT", body: json(input) })
        : api<Assessment>("/assessments", { method: "POST", body: json(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ASSESSMENTS }),
  });
}

export function useSetAssessmentCompleted() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, completed }: { id: number; completed: boolean }) =>
      api<Assessment>(`/assessments/${id}/completed`, { method: "PATCH", body: json({ completed }) }),
    // Optimistic, like task checkboxes
    onMutate: async ({ id, completed }) => {
      await qc.cancelQueries({ queryKey: ASSESSMENTS });
      const previous = qc.getQueryData<Assessment[]>(ASSESSMENTS);
      qc.setQueryData<Assessment[]>(ASSESSMENTS, (list) =>
        list?.map((a) => (a.id === id ? { ...a, completedAt: completed ? new Date().toISOString() : null } : a)),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => qc.setQueryData(ASSESSMENTS, ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: ASSESSMENTS }),
  });
}

export function useDeleteAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/assessments/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ASSESSMENTS });
      void qc.invalidateQueries({ queryKey: ["tasks"] }); // linked tasks lose their link
    },
  });
}

export function useMarkAbsence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { subjectId: number; date: string; note?: string | null }) =>
      api<Absence>("/absences", { method: "POST", body: json(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ABSENCES }),
  });
}

export function useDeleteAbsence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/absences/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ABSENCES }),
  });
}

const SEMESTER = ["semester"] as const;

/** null until the semester is set up (the API answers 204). */
export function useSemester() {
  return useQuery({
    queryKey: SEMESTER,
    queryFn: async () => (await api<Semester | undefined>("/semester")) ?? null,
  });
}

export function useSaveSemester() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { startDate: string; weeks: number }) =>
      api<Semester>("/semester", { method: "PUT", body: json(input) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SEMESTER });
      void qc.invalidateQueries({ queryKey: ["schedule"] }); // classes get the new period
    },
  });
}

/** Timetable .ics import: apply=false is a preview, nothing is saved. */
export function useImportIcs() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ics, apply, removeUnlinked }: { ics: string; apply: boolean; removeUnlinked: boolean }) =>
      api<ImportResult>(`/import/ics?apply=${apply}&removeUnlinked=${removeUnlinked}`, {
        method: "POST",
        body: ics,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      }),
    onSuccess: (result) => {
      if (result.applied) void qc.invalidateQueries(); // new subjects and classes everywhere
    },
  });
}
