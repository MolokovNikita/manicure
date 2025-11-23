import apiClient from './apiClient';

export const designCommentsApi = {
  getComments: async (designId, params = {}) => {
    const response = await apiClient.get(`/designs/${designId}/comments`, { params });
    return response.data;
  },

  createComment: async (designId, data) => {
    const response = await apiClient.post(`/designs/${designId}/comments`, data);
    return response.data;
  },

  updateComment: async (commentId, data) => {
    const response = await apiClient.patch(`/designs/comments/${commentId}`, data);
    return response.data;
  },

  deleteComment: async (commentId) => {
    const response = await apiClient.delete(`/designs/comments/${commentId}`);
    return response.data;
  },
};

