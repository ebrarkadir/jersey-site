import axiosInstance from './axios';

export const getProductReviews = async (productId, page = 1, limit = 10) => {
  const response = await axiosInstance.get(`/products/${productId}/reviews`, {
    params: { page, limit }
  });
  return response.data;
};

export const createReview = async (productId, data) => {
  const response = await axiosInstance.post(`/products/${productId}/reviews`, data);
  return response.data;
};

export const updateReview = async (productId, data) => {
  const response = await axiosInstance.put(`/products/${productId}/reviews`, data);
  return response.data;
};
