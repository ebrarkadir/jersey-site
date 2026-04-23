import api from './axios';

export const getMyConversations = async (params = {}) => {
  const response = await api.get('/messages', { params });
  return response.data;
};

export const getConversationById = async (id) => {
  const response = await api.get(`/messages/${id}`);
  return response.data;
};

export const createConversation = async (payload) => {
  const response = await api.post('/messages', payload);
  return response.data;
};

export const replyToConversation = async (id, payload) => {
  const response = await api.post(`/messages/${id}/reply`, payload);
  return response.data;
};

export const closeConversation = async (id) => {
  const response = await api.put(`/messages/${id}/close`);
  return response.data;
};
