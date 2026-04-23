import api from './axios';

export const getCart = async () => {
  const response = await api.get('/cart');
  return response.data; // { success, data, summary }
};

export const addToCart = async (productId, quantity = 1, size) => {
  const response = await api.post('/cart/items', { product: productId, quantity, size });
  return response.data;
};

export const updateItemQuantity = async (productId, size, quantity) => {
  const response = await api.put(`/cart/items/${productId}/${size}`, { quantity });
  return response.data;
};

export const removeItem = async (productId, size) => {
  const response = await api.delete(`/cart/items/${productId}/${size}`);
  return response.data;
};

export const clearCart = async () => {
  const response = await api.delete('/cart');
  return response.data;
};
