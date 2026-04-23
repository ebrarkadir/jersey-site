import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { FiBell, FiCheck, FiCheckSquare, FiClock, FiMessageSquare, FiPackage, FiShoppingCart } from 'react-icons/fi';

const Notifications = () => {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      const data = res.data?.data || res.data || [];
      setNotifs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Bildirimler yüklenemedi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Trigger topbar badge refresh
  const refreshBadge = () => {
    if (window.__adminRefreshNotifBadge) window.__adminRefreshNotifBadge();
  };

  const handleRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifs(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      refreshBadge();
    } catch (err) {
      console.error('Bildirim okundu işaretlenemedi:', err);
    }
  };

  const handleReadAll = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
      refreshBadge();
    } catch (err) {
      console.error('Tüm bildirimler okundu işaretlenemedi:', err);
    }
  };

  const handleClick = (notif) => {
    // Mark as read first
    if (!notif.isRead) {
      handleRead(notif._id);
    }
    // Navigate to related page based on type
    if (notif.type === 'message_received' && notif.meta?.conversationId) {
      navigate(`/messages/${notif.meta.conversationId}`);
    } else if ((notif.type === 'admin_new_order' || notif.type === 'order_created') && notif.meta?.orderId) {
      navigate('/orders');
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getIcon = (type) => {
    switch(type) {
      case 'message_received': return <FiMessageSquare size={18} />;
      case 'admin_new_order': return <FiShoppingCart size={18} />;
      case 'order_created': 
      case 'order_shipped': 
      case 'order_delivered': return <FiPackage size={18} />;
      default: return <FiBell size={18} />;
    }
  };

  const getTypeColor = (type) => {
    switch(type) {
      case 'message_received': return '#3b82f6';
      case 'admin_new_order': return '#10b981';
      case 'order_shipped': return '#f59e0b';
      case 'order_delivered': return '#22c55e';
      default: return '#6366f1';
    }
  };

  const hasUnread = notifs.some(n => !n.isRead);

  return (
    <div className="animate-fade-in" style={{ padding: '0 1.5rem 2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', marginTop: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.025em', marginBottom: '0.5rem' }}>Bildirimler</h1>
          <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Sistem ve müşteri aktivitelerini takip edin</p>
        </div>
        {hasUnread && (
          <button className="btn btn-outline" onClick={handleReadAll} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FiCheckSquare /> Hepsini Okundu İşaretle
          </button>
        )}
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem' }}>
          <div style={{ width: '48px', height: '48px', border: '4px solid #f1f5f9', borderTopColor: '#0f172a', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
          <p style={{ marginTop: '1.5rem', color: '#64748b' }}>Yükleniyor...</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {notifs.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
              <FiBell size={48} style={{ margin: '0 auto 1rem', display: 'block', opacity: 0.3 }} />
              <p>Bildirim bulunmuyor.</p>
            </div>
          ) : (
            notifs.map(n => {
              const color = getTypeColor(n.type);
              return (
                <div 
                  key={n._id} 
                  className="card" 
                  onClick={() => handleClick(n)}
                  style={{ 
                    display: 'flex', 
                    gap: '1.25rem', 
                    alignItems: 'flex-start',
                    padding: '1.25rem 1.5rem',
                    background: n.isRead ? 'white' : 'rgba(37, 99, 235, 0.03)',
                    borderLeft: n.isRead ? '4px solid #e2e8f0' : `4px solid ${color}`,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    opacity: n.isRead ? 0.7 : 1
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: n.isRead ? '#f8fafc' : `${color}15`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: n.isRead ? '#94a3b8' : color,
                    flexShrink: 0
                  }}>
                    {getIcon(n.type)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', alignItems: 'flex-start', gap: '1rem' }}>
                      <h4 style={{ margin: 0, fontWeight: n.isRead ? 500 : 700, fontSize: '0.95rem', color: '#0f172a' }}>{n.title}</h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                        {!n.isRead && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleRead(n._id); }}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: color, fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.5rem', borderRadius: '6px', whiteSpace: 'nowrap' }}
                          >
                            <FiCheck size={14} /> Okundu
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ margin: '0 0 0.5rem', color: '#64748b', fontSize: '0.875rem', lineHeight: '1.5' }}>
                      {n.message}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                      <FiClock size={12} /> {formatDate(n.createdAt)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default Notifications;
