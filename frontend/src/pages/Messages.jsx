import { useState, useEffect, useRef } from 'react';
import { getMyConversations, getConversationById, createConversation, replyToConversation, closeConversation } from '../api/messages';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

const Messages = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // View states: 'list', 'new', 'detail'
  const [view, setView] = useState('list');
  
  // Form states
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState(null);
  
  // Detail state
  const [selectedId, setSelectedId] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [closingConv, setClosingConv] = useState(false);
  const messagesEndRef = useRef(null);

  const fetchConversations = async () => {
    setLoading(true);
    try {
      const res = await getMyConversations();
      const data = res.data?.data || res.data || res || [];
      setConversations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Mesajlar yüklenemedi', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  // Scroll to bottom of messages
  useEffect(() => {
    if (view === 'detail' && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [conversation?.messages?.length, view]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(null);
    setLoadingSubmit(true);
    try {
      await createConversation({ subject, text });
      setSubject('');
      setText('');
      setView('list');
      fetchConversations();
      toast.success(t('messages.btnSend') + ' ✓');
    } catch (err) {
      setError(err.response?.data?.message || t('messages.msgFail'));
    } finally {
      setLoadingSubmit(false);
    }
  };

  const openDetail = async (id) => {
    setSelectedId(id);
    setView('detail');
    setLoadingDetail(true);
    setReplyText('');
    try {
      const res = await getConversationById(id);
      setConversation(res.data || res);
    } catch (err) {
      console.error('Detay yüklenemedi', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      await replyToConversation(selectedId, { text: replyText });
      setReplyText('');
      // Refresh conversation detail
      const res = await getConversationById(selectedId);
      setConversation(res.data || res);
      toast.success(t('messages.btnReply') + ' ✓');
    } catch (err) {
      toast.error(err.response?.data?.message || t('messages.msgFail'));
    } finally {
      setSendingReply(false);
    }
  };

  const handleClose = async () => {
    if (!window.confirm(t('messages.closeConfirm'))) return;
    setClosingConv(true);
    try {
      await closeConversation(selectedId);
      // Refresh conversation detail
      const res = await getConversationById(selectedId);
      setConversation(res.data || res);
      fetchConversations(); // refresh list too
    } catch (err) {
      toast.error(err.response?.data?.message || t('messages.closeFail'));
    } finally {
      setClosingConv(false);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('tr-TR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div style={{maxWidth:'1000px', margin:'0 auto'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2rem'}}>
        <div>
          <h1 className="section-title" style={{marginBottom:'0.25rem'}}>{t('messages.title')}</h1>
          <p className="section-subtitle" style={{marginBottom:0}}>{t('messages.subtitle')}</p>
        </div>
        {view === 'list' && (
          <button onClick={() => setView('new')} className="btn btn-accent">
            {t('messages.newMsg')}
          </button>
        )}
        {(view === 'new' || view === 'detail') && (
          <button onClick={() => { setView('list'); setConversation(null); setSelectedId(null); }} className="btn" style={{backgroundColor:'var(--bg-color)', color:'var(--text-primary)'}}>
            {t('messages.backToList')}
          </button>
        )}
      </div>

      {/* NEW CONVERSATION FORM */}
      {view === 'new' && (
        <div className="card" style={{marginBottom:'2rem'}}>
          <h3 style={{marginBottom:'1.5rem'}}>{t('messages.contactStore')}</h3>
          {error && <div style={{ backgroundColor: '#fef2f2', color: 'var(--danger-color)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize:'0.9rem', border:'1px solid #fecaca' }}>{error}</div>}
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>{t('messages.subjectLabel')}</label>
              <input type="text" value={subject} onChange={e=>setSubject(e.target.value)} placeholder={t('messages.subjectPlace')} required />
            </div>
            <div className="form-group">
              <label>{t('messages.msgLabel')}</label>
              <textarea 
                value={text} 
                onChange={e=>setText(e.target.value)} 
                required 
                placeholder={t('messages.msgPlace')}
                style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', outline: 'none', fontFamily: 'inherit', resize: 'vertical', minHeight: '120px' }}
              />
            </div>
            <button type="submit" className="btn btn-accent" disabled={loadingSubmit}>
              {loadingSubmit ? <Spinner size="1.1rem" /> : t('messages.btnSend')}
            </button>
          </form>
        </div>
      )}

      {/* CONVERSATION DETAIL */}
      {view === 'detail' && (
        <div>
          {loadingDetail || !conversation ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><div className="loading-spinner" /></div>
          ) : (
            <>
              {/* Header */}
              <div className="card" style={{marginBottom:'1rem', display:'flex', justifyContent:'space-between', alignItems:'center', padding:'1.25rem 1.5rem'}}>
                <div>
                  <h3 style={{fontSize:'1.25rem', marginBottom:'0.25rem'}}>{conversation.subject || t('messages.noSubject')}</h3>
                  <small style={{color:'var(--text-secondary)'}}>{formatDate(conversation.createdAt)}</small>
                </div>
                <div style={{display:'flex', gap:'0.75rem', alignItems:'center'}}>
                  <span style={{display:'inline-block', padding:'0.25rem 0.75rem', backgroundColor: conversation.isClosed ? '#fef2f2' : '#f0fdf4', color: conversation.isClosed ? '#dc2626' : '#16a34a', borderRadius:'99px', fontSize:'0.8rem', fontWeight:'600', border: conversation.isClosed ? '1px solid #fecaca' : '1px solid #bbf7d0'}}>
                    {conversation.isClosed ? t('messages.closed') : t('messages.open')}
                  </span>
                  {!conversation.isClosed && (
                    <button 
                      onClick={handleClose} 
                      disabled={closingConv}
                      style={{padding:'0.4rem 0.8rem', fontSize:'0.8rem', borderRadius:'var(--radius-md)', border:'1px solid #fecaca', background:'#fef2f2', color:'#dc2626', cursor:'pointer', fontWeight:600}}
                    >
                      {closingConv ? '...' : t('messages.btnClose')}
                    </button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="card" style={{maxHeight:'50vh', overflowY:'auto', marginBottom:'1rem', padding:'1.5rem'}}>
                <div style={{display:'flex', flexDirection:'column', gap:'1rem'}}>
                  {conversation.messages?.map((msg, idx) => {
                    const isAdmin = msg.senderRole === 'admin';
                    return (
                      <div key={msg._id || idx} style={{display:'flex', flexDirection:'column', alignItems: isAdmin ? 'flex-end' : 'flex-start'}}>
                        <div style={{
                          maxWidth:'80%', 
                          padding:'1rem 1.25rem', 
                          borderRadius: isAdmin ? '16px 16px 0 16px' : '16px 16px 16px 0',
                          backgroundColor: isAdmin ? '#eff6ff' : 'var(--bg-color)', 
                          border: isAdmin ? '1px solid #bfdbfe' : '1px solid var(--border-color)'
                        }}>
                          <div style={{display:'flex', justifyContent:'space-between', gap:'1rem', marginBottom:'0.4rem', fontSize:'0.8rem', color: isAdmin ? '#1d4ed8' : 'var(--text-secondary)'}}>
                            <strong>{isAdmin ? t('messages.cs') : t('messages.you')}</strong>
                          </div>
                          <p style={{margin:0, color: isAdmin ? '#1e3a8a' : 'var(--text-primary)', whiteSpace:'pre-wrap', lineHeight:'1.5'}}>{msg.text}</p>
                        </div>
                        <small style={{color:'var(--text-secondary)', marginTop:'0.25rem', fontSize:'0.75rem'}}>{formatDate(msg.createdAt)}</small>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* Reply form or closed notice */}
              {conversation.isClosed ? (
                <div style={{
                  padding:'1.25rem 1.5rem', 
                  backgroundColor:'#fef2f2', 
                  borderRadius:'var(--radius-lg)', 
                  border:'1px solid #fecaca',
                  textAlign:'center',
                  color:'#991b1b'
                }}>
                  <strong>{t('messages.closedNotice')}</strong>
                  <p style={{margin:'0.5rem 0 0', fontSize:'0.9rem', color:'#dc2626'}}>{t('messages.closedDesc')}</p>
                </div>
              ) : (
                <form onSubmit={handleReply} className="card" style={{padding:'1rem 1.5rem', display:'flex', gap:'1rem', alignItems:'flex-end'}}>
                  <textarea 
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    placeholder={t('messages.replyPlace')} 
                    rows="3"
                    required
                    disabled={sendingReply}
                    style={{ 
                      flex:1, width:'100%', padding:'0.75rem 1rem', 
                      border:'1px solid var(--border-color)', borderRadius:'var(--radius-md)', 
                      outline:'none', fontFamily:'inherit', resize:'vertical', minHeight:'80px',
                      fontSize:'0.95rem'
                    }}
                  />
                  <button 
                    type="submit" 
                    className="btn btn-accent" 
                    disabled={sendingReply || !replyText.trim()}
                    style={{padding:'0.75rem 1.5rem', height:'fit-content', whiteSpace:'nowrap'}}
                  >
                    {sendingReply ? <Spinner size="1.1rem" /> : t('messages.btnReply')}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {/* CONVERSATION LIST */}
      {view === 'list' && (
        <>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><div className="loading-spinner" /></div>
          ) : conversations.length === 0 ? (
            <div className="empty-state">
              <div style={{fontSize:'3rem', marginBottom:'1rem'}}>✉️</div>
              <h3>{t('messages.emptyTitle')}</h3>
              <p>{t('messages.emptyDesc')}</p>
            </div>
          ) : (
            <div style={{display:'flex', flexDirection:'column', gap:'1rem'}}>
              {conversations.map((conv, i) => (
                <div key={conv._id || i} onClick={() => openDetail(conv._id)} className="card" style={{ padding: '1.5rem', display:'flex', gap:'1.5rem', alignItems:'center', cursor: 'pointer', transition: 'var(--transition)' }}>
                  <div style={{fontSize:'2rem', opacity: 0.8}}>{conv.isClosed ? '🔒' : '💬'}</div>
                  <div style={{flexGrow: 1}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'0.5rem'}}>
                      <h4 style={{fontSize:'1.1rem', color:'var(--text-primary)'}}>{conv.subject || t('messages.noSubject')}</h4>
                      <small style={{color:'var(--text-secondary)'}}>{conv.lastMessageAt ? formatDate(conv.lastMessageAt) : '-'}</small>
                    </div>
                    <span style={{display:'inline-block', padding:'0.2rem 0.6rem', backgroundColor: conv.isClosed ? '#fef2f2' : '#f0fdf4', color: conv.isClosed ? '#dc2626' : '#16a34a', borderRadius:'99px', fontSize:'0.75rem', fontWeight:'600'}}>
                      {conv.isClosed ? t('messages.closed').replace('🔒 ', '') : t('messages.open').replace('🟢 ', '')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default Messages;
