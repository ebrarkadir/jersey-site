import React, { useState, useEffect, useCallback } from 'react';
import { FiUser, FiBell, FiSearch } from 'react-icons/fi';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../api';

const Topbar = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.get('/notifications/unread-count');
      const data = res.data?.data || res.data;
      setUnreadCount(data?.unreadCount || data || 0);
    } catch {
      setUnreadCount(0);
    }
  }, []);

  // Fetch on mount and on route change
  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount, location.pathname]);

  // Expose for child pages to trigger refresh
  useEffect(() => {
    window.__adminRefreshNotifBadge = fetchUnreadCount;
    return () => { delete window.__adminRefreshNotifBadge; };
  }, [fetchUnreadCount]);

  return (
    <header style={{
      height: '64px',
      background: 'white',
      borderBottom: '1px solid var(--border)',
      padding: '0 2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 10
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        background: 'var(--background)',
        padding: '0.5rem 1rem',
        borderRadius: '8px',
        width: '300px',
        gap: '0.75rem'
      }}>
        <FiSearch color="var(--text-muted)" />
        <input 
          placeholder="Hızlı arama..." 
          style={{
            border: 'none',
            background: 'transparent',
            outline: 'none',
            fontSize: '0.875rem',
            width: '100%'
          }} 
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <button 
          onClick={() => navigate('/notifications')}
          style={{ 
            position: 'relative', 
            background: 'transparent', 
            border: 'none', 
            cursor: 'pointer',
            color: 'var(--text-muted)'
          }}
        >
          <FiBell fontSize={20} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-6px',
              right: '-8px',
              minWidth: '18px',
              height: '18px',
              background: 'var(--danger)',
              borderRadius: '99px',
              border: '2px solid white',
              color: 'white',
              fontSize: '0.65rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px'
            }}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
        
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          paddingLeft: '1.5rem',
          borderLeft: '1px solid var(--border)'
        }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Admin User</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Administrator</div>
          </div>
          <div style={{
            width: '36px',
            height: '36px',
            background: 'var(--background)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)'
          }}>
            <FiUser />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
