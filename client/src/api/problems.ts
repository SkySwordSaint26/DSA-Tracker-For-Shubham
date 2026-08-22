import { apiClient } from './client';

export interface Problem {
  id: string;
  title: string;
  slug: string;
  url: string | null;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  notes: string | null;
  timeTaken: number | null;
  dateSolved: string;
  tags: string[];
  ef: number;
  repetitionCount: number;
  interval: number;
  nextReviewDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListProblemsResponse {
  data: Problem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const problemsApi = {
  list: async (page = 1, limit = 20) => {
    const res = await apiClient.get<ListProblemsResponse>(`/problems?page=${page}&limit=${limit}`);
    return res.data;
  },
  get: async (id: string) => {
    const res = await apiClient.get<{ data: Problem }>(`/problems/${id}`);
    return res.data.data;
  },
  create: async (data: any) => {
    const res = await apiClient.post<{ data: Problem }>('/problems', data);
    return res.data.data;
  },
  update: async (id: string, data: any) => {
    const res = await apiClient.put<{ data: Problem }>(`/problems/${id}`, data);
    return res.data.data;
  },
  delete: async (id: string) => {
    await apiClient.delete(`/problems/${id}`);
  },
};
