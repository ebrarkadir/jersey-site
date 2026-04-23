import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import api from './api';
import Layout from './components/Layout';
import Login from './pages/Login';
import Messages from './pages/Messages';
import MessageDetail from './pages/MessageDetail';
import Notifications from './pages/Notifications';
import Categories from './pages/Categories';
import Products from './pages/Products';
import Reviews from './pages/Reviews';
import AuditLogs from './pages/AuditLogs';
import Orders from './pages/Orders';
import Dashboard from './pages/Dashboard';
import Sliders from './pages/Sliders';

const App = () => {
  const [auth, setAuth] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setAuth(false);
        setLoading(false);
        return;
      }
      
      try {
        const res = await api.get('/auth/me');
        const user = res.data?.data || res.data;
        if (user.role !== 'admin') {
          localStorage.removeItem('adminToken');
          setAuth(false);
        } else {
          setAuth(true);
        }
      } catch (err) {
        localStorage.removeItem('adminToken');
        setAuth(false);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  if (loading) return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'var(--background)'
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          border: '3px solid var(--border)', 
          borderTopColor: 'var(--primary)', 
          borderRadius: '50%', 
          animation: 'spin 1s linear infinite',
          margin: '0 auto 1rem'
        }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Oturum kontrol ediliyor...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );

  if (!auth) return <Login setAuth={setAuth} />;

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Messages />} />
          <Route path="/messages/:id" element={<MessageDetail />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/sliders" element={<Sliders />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/products" element={<Products />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/audit-logs" element={<AuditLogs />} />
          {/* Redirect to messages for root or unknown */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
