import api from '../api';

export const getCategories = () => api.get('/admin/categories');
export const createCategory = (data) => api.post('/admin/categories', data, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const updateCategory = (id, data) => api.put(`/admin/categories/${id}`, data, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const deleteCategory = (id) => api.delete(`/admin/categories/${id}`);
