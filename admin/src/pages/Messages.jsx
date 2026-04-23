import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { FiMessageSquare, FiUser, FiClock, FiChevronRight } from 'react-icons/fi';

const Messages = () => {
  const [msgs, setMsgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/messages');
        setMsgs(res.data?.data || res.data || []);
      } catch (err) {
        console.error('Mesajlar yüklenemedi:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMessages();
  }, []);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>Mesajlar</h1>
        <p style={{ color: 'var(--text-muted)' }}>Müşterilerden gelen destek taleplerini yanıtlayın</p>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>Yükleniyor...</div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {msgs.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              Henüz mesaj bulunmuyor.
            </div>
          ) : (
            msgs.map(m => (
              <div 
                key={m._id} 
                className="card" 
                style={{ 
                  cursor: 'pointer', 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  borderLeft: m.isClosed ? '4px solid #cbd5e1' : '4px solid var(--accent)'
                }} 
                onClick={() => navigate(`/messages/${m._id}`)}
              >
                <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flex: 1 }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: m.isClosed ? 'var(--background)' : 'rgba(37, 99, 235, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: m.isClosed ? 'var(--text-muted)' : 'var(--accent)'
                  }}>
                    <FiMessageSquare size={20} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.25rem' }}>
                      <h4 style={{ margin: 0, fontWeight: 600 }}>{m.subject}</h4>
                      <span className={`badge ${m.isClosed ? 'badge-danger' : 'badge-success'}`}>
                        {m.isClosed ? 'Kapalı' : 'Açık'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <FiUser size={14} /> {m.user?.name || 'Misafir'}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <FiClock size={14} /> {formatDate(m.createdAt || m.updatedAt)}
                      </span>
                    </div>
                  </div>
                </div>
                <FiChevronRight color="var(--text-muted)" />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Messages;
