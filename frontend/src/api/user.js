import axiosInstance from './axios';

export const getProfile = async () => {
  const response = await axiosInstance.get('/auth/me');
  return response.data;
};

export const updateProfile = async (data) => {
  const response = await axiosInstance.put('/auth/me', data);
  return response.data;
};

export const changePassword = async (data) => {
  const response = await axiosInstance.put('/auth/change-password', data);
  return response.data;
};
