import axiosInstance from './axios';

export const getProducts = async (filters = {}) => {
  const params = {};
  if (filters.category) params.category = filters.category;
  if (filters.search) params.search = filters.search;
  if (filters.inStock) params.inStock = filters.inStock;
  
  const response = await axiosInstance.get('/products', { params });
  return response.data;
};

export const getProductById = async (id) => {
  const response = await axiosInstance.get(`/products/${id}`);
  return response.data;
};
