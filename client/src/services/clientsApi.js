import apiClient from './apiClient';

export const clientsApi = {
  getProfile: async () => {
    const response = await apiClient.get('/clients/me');
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await apiClient.patch('/clients/me', data);
    return response.data;
  },

  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await apiClient.post('/clients/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  changePassword: async (currentPassword, newPassword) => {
    const response = await apiClient.post('/clients/me/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },

  changeEmail: async (newEmail, password) => {
    const response = await apiClient.post('/clients/me/change-email', {
      newEmail,
      password,
    });
    return response.data;
  },

  getSettings: async () => {
    const response = await apiClient.get('/clients/me/settings');
    return response.data;
  },

  updateSettings: async (data) => {
    const response = await apiClient.patch('/clients/me/settings', data);
    return response.data;
  },

  getFavorites: async () => {
    const response = await apiClient.get('/clients/me/favorites');
    return response.data;
  },
};

