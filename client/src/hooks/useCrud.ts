"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface CrudService<T> { list: () => Promise<T[]>; save: (item: T) => Promise<unknown>; remove: (id: string) => Promise<unknown> }

/** List + save + delete with automatic refresh and toasts. Used by the admin tables. */
export function useCrud<T extends { id: string }>(queryKey: readonly string[], service: CrudService<T>, noun: string) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey, queryFn: service.list });
  const refresh = () => qc.invalidateQueries({ queryKey });

  const save = useMutation({
    mutationFn: service.save,
    onSuccess: () => { refresh(); toast.success(`${noun} saved`); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: service.remove,
    onSuccess: () => { refresh(); toast.success(`${noun} deleted`); },
    onError: (e: Error) => toast.error(e.message),
  });
  return { list, save, remove };
}
