import api from './axios';

export const getMyOrders = async () => {
  const response = await api.get('/orders');
  // Backend returns data inside res.data.data commonly, check and return
  return response.data;
};

export const createOrderFromCart = async (shippingAddress) => {
  const response = await api.post('/orders/from-cart', { shippingAddress });
  return response.data;
};

export const confirmDelivery = async (id) => {
  const response = await api.put(`/orders/${id}/confirm-delivered`);
  return response.data;
};
