import apiClient from './apiClient';

export const designsApi = {
  getDesigns: async (params = {}) => {
    const response = await apiClient.get('/designs', { params });
    return response.data;
  },

  getDesignById: async (id) => {
    const response = await apiClient.get(`/designs/${id}`);
    return response.data;
  },

  getRelatedDesigns: async (id) => {
    const response = await apiClient.get(`/designs/${id}/related`);
    return response.data;
  },

  addToFavorites: async (id, category = 'liked') => {
    const response = await apiClient.post(`/designs/${id}/favorite`, { category });
    return response.data;
  },

  removeFromFavorites: async (id) => {
    const response = await apiClient.delete(`/designs/${id}/favorite`);
    return response.data;
  },

  likeDesign: async (id) => {
    const response = await apiClient.post(`/designs/${id}/like`);
    return response.data;
  },

  unlikeDesign: async (id) => {
    const response = await apiClient.delete(`/designs/${id}/like`);
    return response.data;
  },

  reportDesign: async (id, reason, description) => {
    const response = await apiClient.post(`/designs/${id}/reports`, { reason, description });
    return response.data;
  },

  createDesign: async (data) => {
    const response = await apiClient.post('/designs', data);
    return response.data;
  },

  uploadPhoto: async (file) => {
    const formData = new FormData();
    formData.append('photo', file);
    const response = await apiClient.post('/designs/upload-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

