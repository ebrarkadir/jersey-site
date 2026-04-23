import api from '../api';

export const getSliders = () => api.get('/admin/sliders');
export const createSlider = (data) =>
  api.post('/admin/sliders', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const updateSlider = (id, data) =>
  api.put(`/admin/sliders/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const deleteSlider = (id) => api.delete(`/admin/sliders/${id}`);
