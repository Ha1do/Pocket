import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, json } from "./client";
import type { Cancellation, ScheduleEntry, ScheduleInput } from "./types";

const KEY = ["schedule"] as const;

export function useSchedule() {
  return useQuery({ queryKey: KEY, queryFn: () => api<ScheduleEntry[]>("/schedule") });
}

export function useSaveScheduleEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: ScheduleInput }) =>
      id
        ? api<ScheduleEntry>(`/schedule/${id}`, { method: "PUT", body: json(input) })
        : api<ScheduleEntry>("/schedule", { method: "POST", body: json(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteScheduleEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/schedule/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["assessments"] }); // tests lose their class link
    },
  });
}

const CANCELLATIONS = ["cancellations"] as const;

export function useCancellations() {
  return useQuery({ queryKey: CANCELLATIONS, queryFn: () => api<Cancellation[]>("/schedule/cancellations") });
}

/** Cancel / restore one occurrence. Cancelling may also drop that day's absence, so absences refresh too. */
export function useToggleCancellation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, date, cancelled }: { entryId: number; date: string; cancelled: boolean }) =>
      cancelled
        ? api<Cancellation>(`/schedule/${entryId}/cancellations/${date}`, { method: "PUT" }).then(() => undefined)
        : api<void>(`/schedule/${entryId}/cancellations/${date}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CANCELLATIONS });
      void qc.invalidateQueries({ queryKey: ["absences"] });
    },
  });
}
