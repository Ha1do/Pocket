import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, json } from "./client";
import type { Task, TaskInput, TaskStatus } from "./types";

const KEY = ["tasks"] as const;

export function useTasks() {
  return useQuery({ queryKey: KEY, queryFn: () => api<Task[]>("/tasks") });
}

export function useSaveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: TaskInput }) =>
      id
        ? api<Task>(`/tasks/${id}`, { method: "PUT", body: json(input) })
        : api<Task>("/tasks", { method: "POST", body: json(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSetTaskStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) =>
      api<Task>(`/tasks/${id}/status`, { method: "PATCH", body: json({ status }) }),
    // Optimistic: the checkbox flips instantly, rolls back if the request fails
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const previous = qc.getQueryData<Task[]>(KEY);
      qc.setQueryData<Task[]>(KEY, (tasks) => tasks?.map((t) => (t.id === id ? { ...t, status } : t)));
      return { previous };
    },
    onError: (_err, _vars, ctx) => qc.setQueryData(KEY, ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/tasks/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
