import api from '../api';

export const getOrders = async (params) => {
  const response = await api.get('/admin/orders', { params });
  return response.data;
};

export const getOrderById = async (id) => {
  const response = await api.get(`/admin/orders/${id}`);
  return response.data;
};

export const processOrder = async (id, data) => {
  const response = await api.put(`/admin/orders/${id}/process`, data);
  return response.data;
};

export const confirmOrder = async (id, data) => {
  const response = await api.put(`/admin/orders/${id}/confirm`, data);
  return response.data;
};

export const shipOrder = async (id, data) => {
  const response = await api.put(`/admin/orders/${id}/ship`, data);
  return response.data;
};

export const deliverOrder = async (id, data) => {
  const response = await api.put(`/admin/orders/${id}/deliver`, data);
  return response.data;
};

export const cancelOrder = async (id, data) => {
  const response = await api.put(`/admin/orders/${id}/cancel`, data);
  return response.data;
};

export const updateAdminNote = async (id, data) => {
  const response = await api.put(`/admin/orders/${id}/note`, data);
  return response.data;
};

export const updatePaymentStatus = async (id, data) => {
  const response = await api.put(`/admin/orders/${id}/payment`, data);
  return response.data;
};
