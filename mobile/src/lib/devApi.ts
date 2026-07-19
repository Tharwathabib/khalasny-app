import { api } from "./api";
import type { PendingTasker } from "./types";

export const devApi = {
  listPending: (token: string) =>
    api.get<PendingTasker[]>("/api/dev/taskers/pending/", token),

  approve: (id: number, token: string) =>
    api.post<PendingTasker>(`/api/dev/taskers/${id}/approve/`, {}, token),

  reject: (id: number, note: string, token: string) =>
    api.post<PendingTasker>(`/api/dev/taskers/${id}/reject/`, { note }, token),
};
