import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, json } from "./client";
import type { InventoryInput, InventoryItem } from "./types";

const KEY = ["inventory"] as const;

export function useInventory() {
  return useQuery({ queryKey: KEY, queryFn: () => api<InventoryItem[]>("/inventory") });
}

export function useSaveInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: InventoryInput }) =>
      id
        ? api<InventoryItem>(`/inventory/${id}`, { method: "PUT", body: json(input) })
        : api<InventoryItem>("/inventory", { method: "POST", body: json(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useConsumeItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<InventoryItem>(`/inventory/${id}/consume`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRestoreItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<InventoryItem>(`/inventory/${id}/restore`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/inventory/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
