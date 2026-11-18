import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, json } from "./client";
import type { ScheduleEntry, ScheduleInput } from "./types";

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
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
