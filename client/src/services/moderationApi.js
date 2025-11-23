import apiClient from './apiClient';

export const moderationApi = {
  // Получить дизайн для редактирования
  getDesignForEdit: async (id) => {
    const response = await apiClient.get(`/moderation/designs/${id}`);
    return response.data;
  },

  // Обновить дизайн
  updateDesign: async (id, data) => {
    const response = await apiClient.patch(`/moderation/designs/${id}`, data);
    return response.data;
  },

  // Удалить дизайн (только админ)
  deleteDesign: async (id) => {
    const response = await apiClient.delete(`/moderation/designs/${id}`);
    return response.data;
  },

  // Получить статистику модерации
  getModerationStats: async () => {
    const response = await apiClient.get('/moderation/stats');
    return response.data;
  },

  // Получить все дизайны на модерации
  getSubmissions: async () => {
    const response = await apiClient.get('/moderation/submissions');
    return response.data;
  },
};

