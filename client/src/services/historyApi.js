import apiClient from './apiClient';

export const historyApi = {
  getHistory: async (params = {}) => {
    const response = await apiClient.get('/history', { params });
    return response.data;
  },

  getHistoryById: async (id) => {
    const response = await apiClient.get(`/history/${id}`);
    return response.data;
  },

  createHistory: async (data) => {
    const response = await apiClient.post('/history', data);
    return response.data;
  },

  updateHistory: async (id, data) => {
    const response = await apiClient.patch(`/history/${id}`, data);
    return response.data;
  },

  deleteHistory: async (id) => {
    const response = await apiClient.delete(`/history/${id}`);
    return response.data;
  },
};

