import { apiClient } from './client';

export interface AuthResponse {
  token: string;
  expiresAt: string;
}

export const authApi = {
  login: async (credentials: any) => {
    const res = await apiClient.post<{ data: AuthResponse }>('/auth/login', credentials);
    return res.data.data;
  },
  register: async (credentials: any) => {
    const res = await apiClient.post<{ data: AuthResponse }>('/auth/register', credentials);
    return res.data.data;
  },
};
