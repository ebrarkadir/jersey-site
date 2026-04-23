import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNotifications, markAsRead, markAllAsRead } from '../api/notifications';
import { useLanguage } from '../context/LanguageContext';
import Spinner from '../components/Spinner';

const Notifications = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await getNotifications();
      // API returns response.data already (axios unwrap in api layer),
      // backend sends { success, data: [...], unreadCount, pagination }
      const data = res.data || res || [];
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Bildirimler yüklenemedi', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Trigger navbar badge refresh
  const refreshBadge = () => {
    if (window.__refreshNotifBadge) window.__refreshNotifBadge();
  };

  const handleMarkAsRead = async (id) => {
    try {
      await markAsRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      refreshBadge();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAll = async () => {
    try {
      setMarkingAll(true);
      await markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      refreshBadge();
    } catch (err) {
      console.error(err);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = (notif) => {
    if (!notif.isRead) {
      handleMarkAsRead(notif._id);
    }

    if (notif.type === 'message_received') {
      navigate('/messages');
    } else if (notif.type && notif.type.startsWith('order_')) {
      navigate('/orders');
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('tr-TR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const getIcon = (type) => {
    switch(type) {
      case 'order_created': return '📦';
      case 'order_shipped': return '🚚';
      case 'order_delivered': return '✅';
      case 'message_received': return '💬';
      case 'admin_new_order': return '🛒';
      default: return '🔔';
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="loading-spinner" />
    </div>
  );

  return (
    <div style={{maxWidth:'1000px', margin:'0 auto'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2rem'}}>
        <div>
          <h1 className="section-title" style={{marginBottom:'0.25rem'}}>{t('notifications.title')}</h1>
          <p className="section-subtitle" style={{marginBottom:0}}>{t('notifications.sub')}</p>
        </div>
        {notifications.some(n => !n.isRead) && (
          <button onClick={handleMarkAll} className="btn btn-outline" style={{fontSize:'0.85rem'}} disabled={markingAll}>
            {markingAll ? <Spinner size="1rem" /> : t('notifications.markAll')}
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <div style={{fontSize:'3rem', marginBottom:'1rem'}}>🔔</div>
          <h3>{t('notifications.emptyTitle')}</h3>
          <p>{t('notifications.emptyDesc')}</p>
        </div>
      ) : (
        <div style={{display:'flex', flexDirection:'column', gap:'1rem'}}>
          {notifications.map((notif, i) => (
            <div 
              key={notif._id || i} 
              className="card" 
              onClick={() => handleNotificationClick(notif)}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0,0,0,0.1)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
              style={{ 
                padding: '1.5rem', 
                display:'flex', 
                gap:'1.5rem', 
                alignItems:'flex-start', 
                borderLeft: notif.isRead ? '3px solid transparent' : '4px solid var(--accent-color)',
                opacity: notif.isRead ? 0.7 : 1,
                transition: 'all 0.2s ease',
                cursor: 'pointer'
              }}
            >
              <div style={{fontSize:'1.75rem', opacity: notif.isRead ? 0.4 : 1}}>{getIcon(notif.type)}</div>
              <div style={{flexGrow: 1}}>
                <div style={{display:'flex', justifyContent:'space-between', marginBottom:'0.5rem', alignItems:'flex-start'}}>
                   <h4 style={{fontWeight: notif.isRead ? '500' : '700', fontSize:'1.05rem', margin:0, color: 'var(--text-primary)'}}>{notif.title || t('notifications.notification')}</h4>
                   <small style={{color:'var(--text-secondary)', whiteSpace:'nowrap', marginLeft:'1rem'}}>{formatDate(notif.createdAt)}</small>
                </div>
                <p style={{color:'var(--text-secondary)', marginBottom: notif.isRead ? '0' : '0.75rem', margin: notif.isRead ? 0 : undefined, lineHeight:'1.5'}}>{notif.message}</p>
                {!notif.isRead && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleMarkAsRead(notif._id); }} 
                    style={{
                      background:'transparent', border:'1px solid var(--accent-color)', 
                      color:'var(--accent-color)', fontWeight:'600', cursor:'pointer', 
                      padding:'0.35rem 0.75rem', borderRadius:'6px', fontSize:'0.85rem'
                    }}
                  >
                    {t('notifications.markRead')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
