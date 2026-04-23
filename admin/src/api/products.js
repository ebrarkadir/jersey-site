import api from '../api';

export const getProducts = () => api.get('/admin/products');
export const getProduct = (id) => api.get(`/admin/products/${id}`);

export const createProduct = (formData) => api.post('/admin/products', formData, {
  headers: {
    'Content-Type': 'multipart/form-data'
  }
});

export const updateProduct = (id, formData) => api.put(`/admin/products/${id}`, formData, {
  headers: {
    'Content-Type': 'multipart/form-data'
  }
});

export const deleteProduct = (id) => api.delete(`/admin/products/${id}`);
