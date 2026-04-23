import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { FiArrowLeft, FiSend, FiUser, FiClock, FiLock, FiXCircle } from 'react-icons/fi';

const MessageDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const messagesEndRef = useRef(null);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/messages/${id}`);
      setMsg(res.data?.data || res.data);
    } catch (err) {
      console.error('Mesaj detayı yüklenemedi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [msg?.messages?.length]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    
    try {
      setSending(true);
      await api.post(`/admin/messages/${id}/reply`, { text });
      setText('');
      fetchDetail();
    } catch (err) {
      alert(err.response?.data?.message || 'Cevap gönderilemedi');
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    if (!window.confirm('Bu konuşmayı sonlandırmak istediğinize emin misiniz? Sonlandırılan konuşmaya yeni mesaj gönderilemez.')) return;
    try {
      setClosing(true);
      await api.put(`/admin/messages/${id}/close`);
      fetchDetail();
    } catch (err) {
      alert(err.response?.data?.message || 'Konuşma kapatılamadı');
    } finally {
      setClosing(false);
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>Yükleniyor...</div>;
  if (!msg) return <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>Mesaj bulunamadı.</div>;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 128px)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button onClick={() => navigate('/')} className="btn btn-outline" style={{ padding: '0.5rem' }}>
            <FiArrowLeft size={20} />
          </button>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{msg.subject}</h1>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.25rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <FiUser size={14} /> {msg.user?.name} ({msg.user?.email})
              </span>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                padding: '0.2rem 0.6rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 600,
                backgroundColor: msg.isClosed ? '#fef2f2' : '#f0fdf4',
                color: msg.isClosed ? '#dc2626' : '#16a34a',
                border: msg.isClosed ? '1px solid #fecaca' : '1px solid #bbf7d0'
              }}>
                {msg.isClosed ? <><FiLock size={11} /> Kapalı</> : '🟢 Açık'}
              </span>
            </div>
          </div>
        </div>
        
        {!msg.isClosed && (
          <button 
            onClick={handleClose} 
            disabled={closing}
            className="btn"
            style={{ 
              padding: '0.5rem 1rem', fontSize: '0.85rem',
              background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca',
              display: 'flex', alignItems: 'center', gap: '0.375rem',
              fontWeight: 600
            }}
          >
            <FiXCircle size={16} />
            {closing ? 'Kapatılıyor...' : 'Konuşmayı Sonlandır'}
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="card" style={{ flex: 1, overflowY: 'auto', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem', background: '#fcfcfc' }}>
        {msg.messages?.map((m, i) => {
          const isAdmin = m.senderRole === 'admin';
          return (
            <div 
              key={m._id || i} 
              style={{ 
                maxWidth: '75%', 
                alignSelf: isAdmin ? 'flex-end' : 'flex-start',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isAdmin ? 'flex-end' : 'flex-start'
              }}
            >
              <div 
                style={{ 
                  padding: '1rem', 
                  borderRadius: isAdmin ? '16px 16px 0 16px' : '16px 16px 16px 0',
                  background: isAdmin ? 'var(--primary)' : 'white',
                  color: isAdmin ? 'white' : 'var(--text-main)',
                  border: isAdmin ? 'none' : '1px solid var(--border)',
                  boxShadow: 'var(--shadow-sm)',
                  fontSize: '0.9375rem',
                  lineHeight: '1.5',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {m.text}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.375rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <FiClock size={10} /> {formatDate(m.createdAt || new Date())}
                <span style={{ marginLeft: '0.5rem', fontWeight: 600 }}>{isAdmin ? '(Admin)' : `(${msg.user?.name || 'Müşteri'})`}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply form or closed notice */}
      {msg.isClosed ? (
        <div style={{
          padding: '1.25rem 1.5rem',
          backgroundColor: '#fef2f2',
          borderRadius: '16px',
          border: '1px solid #fecaca',
          textAlign: 'center',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem'
        }}>
          <FiLock size={18} />
          <div>
            <strong>Konuşma sonlandırıldı.</strong>
            <span style={{ marginLeft: '0.5rem', fontSize: '0.875rem', color: '#dc2626' }}>Bu konuşmaya artık yeni mesaj gönderilemez.</span>
          </div>
        </div>
      ) : (
        <form onSubmit={handleReply} className="card" style={{ padding: '1rem', display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
          <textarea 
            className="form-input" 
            placeholder="Cevabınızı buraya yazın..." 
            rows="3"
            value={text}
            onChange={e => setText(e.target.value)}
            style={{ resize: 'none' }}
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 1.5rem', height: 'fit-content' }} disabled={sending || !text.trim()}>
            <FiSend /> {sending ? 'Gönderiliyor...' : 'Gönder'}
          </button>
        </form>
      )}
    </div>
  );
};

export default MessageDetail;
