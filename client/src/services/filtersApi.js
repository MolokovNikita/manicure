import apiClient from './apiClient';

export const filtersApi = {
  getTags: async () => {
    const response = await apiClient.get('/filters/tags');
    return response.data;
  },

  getColors: async () => {
    const response = await apiClient.get('/filters/colors');
    return response.data;
  },

  getTechniques: async () => {
    const response = await apiClient.get('/filters/techniques');
    return response.data;
  },

  getNailShapes: async () => {
    const response = await apiClient.get('/nail-shapes');
    return response.data;
  },
};

