import { createContext, useState, useEffect } from 'react';
import api from '../api/axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkToken();
  }, []);

  const checkToken = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await api.get('/auth/me');
      const userData = response.data.data || response.data;
      if (userData.role !== 'customer') {
        throw new Error('Sadece müşterilere özel alan');
      }
      setUser(userData);
    } catch (error) {
      console.error('Auth verification failed', error);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const userData = response.data.data || response.data.user;
    const token = response.data.token || userData?.token;
    
    if (userData.role !== 'customer') {
      throw { response: { data: { message: 'Bu uygulama sadece müşteri kullanıcılar içindir. Admin panelini kullanın.' } } };
    }
    
    localStorage.setItem('token', token);
    setUser(userData);
    return response.data;
  };

  const register = async (name, email, password) => {
    const response = await api.post('/auth/register', { name, email, password });
    const userData = response.data.data || response.data.user;
    const token = response.data.token || userData?.token;

    if (userData.role !== 'customer') {
      throw { response: { data: { message: 'Kayıt olurken geçersiz rol.' } } };
    }

    localStorage.setItem('token', token);
    setUser(userData);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
