import { api } from "./api";
import type { TaskerDetail, TaskerListItem, Trade } from "./types";

export const marketplaceApi = {
  listTaskers: (params?: { trade?: Trade; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.trade) qs.set("trade", params.trade);
    if (params?.search) qs.set("search", params.search);
    const query = qs.toString();
    return api.get<TaskerListItem[]>(
      `/api/taskers/${query ? `?${query}` : ""}`,
    );
  },

  getTasker: (id: number) =>
    api.get<TaskerDetail>(`/api/taskers/${id}/`),
};
