import React, { useState, useEffect } from 'react';
import { getAuditLogs, getAuditLogById } from '../api/auditLogs';
import { 
  FiActivity, 
  FiUser, 
  FiLayers, 
  FiClock, 
  FiInfo, 
  FiSearch, 
  FiFilter, 
  FiX, 
  FiGlobe,
  FiTerminal,
  FiChevronRight
} from 'react-icons/fi';
import { createPortal } from 'react-dom';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ action: '', entityType: '' });
  const [selectedLog, setSelectedLog] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchLogs = async (page = 1) => {
    try {
      setLoading(true);
      // Only send non-empty filter values to avoid backend validation errors
      const params = { page, limit: 15 };
      if (filters.action && filters.action.trim()) params.action = filters.action.trim();
      if (filters.entityType) params.entityType = filters.entityType;
      // actor filter is not used in UI currently, skip it
      const res = await getAuditLogs(params);
      setLogs(res.data?.data || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      console.error('Audit loglar yüklenemedi:', err);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [filters]);

  const handleShowDetail = async (id) => {
    try {
      setModalLoading(true);
      setIsModalOpen(true);
      const res = await getAuditLogById(id);
      setSelectedLog(res.data?.data || res.data);
    } catch (err) {
      console.error('Log detayı yüklenemedi:', err);
    } finally {
      setModalLoading(false);
    }
  };

  const getActionColor = (action) => {
    if (action.includes('CREATE')) return '#10b981'; // Green
    if (action.includes('UPDATE')) return '#3b82f6'; // Blue
    if (action.includes('DELETE')) return '#ef4444'; // Red
    if (action.includes('LOGIN')) return '#8b5cf6'; // Purple
    return '#64748b'; // Gray
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="animate-fade-in" style={{ padding: '0 1.5rem 2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', marginTop: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.025em', marginBottom: '0.5rem' }}>Denetim Günlükleri</h1>
          <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Sistemdeki tüm admin ve kullanıcı hareketlerini takip edin.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ position: 'relative' }}>
            <FiFilter style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <select 
              value={filters.entityType}
              onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
              style={{ padding: '0.75rem 2rem 0.75rem 2.75rem', borderRadius: '12px', border: '2px solid #f1f5f9', background: 'white', fontSize: '0.9rem', outline: 'none', appearance: 'none', cursor: 'pointer', fontWeight: 600 }}
            >
              <option value="">Tüm Varlıklar</option>
              {['User', 'Category', 'Product', 'Order', 'Review', 'Conversation', 'Notification'].map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          
          <div style={{ position: 'relative' }}>
            <FiActivity style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input 
              type="text"
              placeholder="Eylem ara (örn: PRODUCT_UPDATE)"
              value={filters.action}
              onChange={(e) => setFilters({ ...filters, action: e.target.value })}
              style={{ padding: '0.75rem 1rem 0.75rem 2.75rem', borderRadius: '12px', border: '2px solid #f1f5f9', background: 'white', fontSize: '0.9rem', outline: 'none', width: '240px' }}
            />
          </div>
        </div>
      </div>

      {loading && logs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '8rem 2rem' }}>
           <div style={{ width: '48px', height: '48px', border: '4px solid #f1f5f9', borderTopColor: '#0f172a', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
           <p style={{ marginTop: '1.5rem', color: '#64748b' }}>Loglar yükleniyor...</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: '20px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Eylem & Zaman</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Aktör</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Varlık</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>IP Adresi</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Detay</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan="5" style={{ padding: '4rem', textAlign: 'center', color: '#94a3b8' }}>Kayıtlı log bulunamadı.</td></tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.2s' }}>
                      <td style={{ padding: '1.25rem 1.5rem' }}>
                        <div style={{ display: 'inline-flex', padding: '0.3rem 0.6rem', borderRadius: '8px', background: getActionColor(log.action) + '15', color: getActionColor(log.action), fontWeight: 800, fontSize: '0.75rem', marginBottom: '0.5rem' }}>
                          {log.action}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: '#64748b', fontSize: '0.8rem' }}>
                          <FiClock size={12} /> {formatDate(log.createdAt)}
                        </div>
                      </td>
                      <td style={{ padding: '1.25rem 1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                            <FiUser size={16} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: '#1e293b' }}>
                              {log.actor?.name || (log.actorRole === 'anonymous' ? 'Misafir / Anonim' : 'Sistem')}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                              {log.actor?.email || (log.actorRole === 'anonymous' ? 'Oturum açılmamış' : '-')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '1.25rem 1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#475569', fontWeight: 600 }}>
                          <FiLayers size={14} color="#94a3b8" />
                          <span>{log.entityType}</span>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontFamily: 'monospace', marginTop: '0.25rem' }}>
                          ID: {log.entityId || 'N/A'}
                        </div>
                      </td>
                      <td style={{ padding: '1.25rem 1.5rem', color: '#64748b', fontSize: '0.875rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                          <FiGlobe size={14} /> {log.ipAddress || '-'}
                        </div>
                      </td>
                      <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                        <button 
                          className="btn btn-outline" 
                          style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem' }}
                          onClick={() => handleShowDetail(log._id)}
                        >
                          Detay <FiChevronRight />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {pagination.pages > 1 && (
            <div style={{ padding: '1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <p style={{ fontSize: '0.875rem', color: '#64748b' }}>Toplam <b>{pagination.total}</b> kayıttan <b>{logs.length}</b> tanesi gösteriliyor.</p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[...Array(pagination.pages)].map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => fetchLogs(i + 1)}
                    style={{
                      minWidth: '36px', height: '36px', borderRadius: '8px', border: '1px solid',
                      borderColor: pagination.page === i + 1 ? '#0f172a' : '#e2e8f0',
                      background: pagination.page === i + 1 ? '#0f172a' : 'white',
                      color: pagination.page === i + 1 ? 'white' : '#1e293b',
                      fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {isModalOpen && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.7)', 
          zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)'
        }} onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '700px', margin: '1rem', padding: 0, overflow: 'hidden', borderRadius: '24px' }}>
            <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Log Detayı</h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0' }}>Sistem işlem geçmişi ayrıntıları</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer', color: '#64748b', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FiX size={20} />
              </button>
            </div>

            <div style={{ padding: '2rem', maxHeight: '75vh', overflowY: 'auto', background: '#fafafa' }}>
              {modalLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>Yükleniyor...</div>
              ) : selectedLog && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <DetailItem label="Eylem" value={selectedLog.action} isBadge color={getActionColor(selectedLog.action)} />
                    <DetailItem label="Tarih" value={formatDate(selectedLog.createdAt)} icon={<FiClock />} />
                    <DetailItem label="Varlık Türü" value={selectedLog.entityType} icon={<FiLayers />} />
                    <DetailItem label="Varlık ID" value={selectedLog.entityId} icon={<FiTerminal />} isCode />
                  </div>

                  <div style={{ padding: '1.25rem', background: 'white', borderRadius: '16px', border: '1px solid #f1f5f9' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '1rem', letterSpacing: '0.05em' }}>Aktör Bilgileri</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}>
                        <FiUser size={24} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f172a' }}>{selectedLog.actor?.name || 'Sistem'}</div>
                        <div style={{ color: '#64748b', fontSize: '0.9rem' }}>{selectedLog.actor?.email || 'N/A'} • {selectedLog.actor?.role || 'automatiom'}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <DetailItem label="IP Adresi" value={selectedLog.ipAddress} icon={<FiGlobe />} />
                    <DetailItem label="User Agent" value={selectedLog.userAgent} small />
                  </div>

                  {selectedLog.message && (
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>Mesaj</div>
                      <div style={{ padding: '1rem', background: '#fff', border: '1px solid #f1f5f9', borderRadius: '12px', fontSize: '0.95rem', color: '#1e293b' }}>
                        {selectedLog.message}
                      </div>
                    </div>
                  )}

                  {selectedLog.meta && Object.keys(selectedLog.meta).length > 0 && (
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>Meta Veri (JSON)</div>
                      <pre style={{ 
                        margin: 0, padding: '1.25rem', background: '#0f172a', color: '#e2e8f0', 
                        borderRadius: '16px', fontSize: '0.85rem', overflowX: 'auto', 
                        fontFamily: 'JetBrains Mono, Fira Code, monospace',
                        lineHeight: '1.6'
                      }}>
                        {JSON.stringify(selectedLog.meta, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div style={{ padding: '1.5rem 2rem', background: 'white', borderTop: '1px solid #f1f5f9', textAlign: 'right' }}>
              <button className="btn btn-primary" onClick={() => setIsModalOpen(false)} style={{ minWidth: '120px' }}>Kapat</button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

const DetailItem = ({ label, value, icon, isBadge, color, isCode, small }) => (
  <div>
    <div style={{ fontWeight: 800, fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>{label}</div>
    <div style={{ 
      display: 'flex', alignItems: 'center', gap: '0.5rem', 
      fontSize: small ? '0.8rem' : '0.95rem', 
      fontWeight: 600, color: '#1e293b',
      wordBreak: 'break-all'
    }}>
      {isBadge ? (
        <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: color + '15', color: color }}>{value}</span>
      ) : (
        <>
          {icon && <span style={{ color: '#94a3b8' }}>{icon}</span>}
          <span style={isCode ? { fontFamily: 'monospace', fontSize: '0.85rem', background: '#f1f5f9', padding: '0.2rem 0.4rem', borderRadius: '4px' } : {}}>{value || '-'}</span>
        </>
      )}
    </div>
  </div>
);

export default AuditLogs;
