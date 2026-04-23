import React, { useState, useEffect } from 'react';
import { getReviews, deleteReview } from '../api/reviews';
import { 
  FiStar, 
  FiTrash2, 
  FiMessageSquare, 
  FiUser, 
  FiPackage, 
  FiClock,
  FiFilter,
  FiXCircle,
  FiCheckCircle,
  FiSearch,
  FiMail
} from 'react-icons/fi';

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState({ isActive: '' });
  const [message, setMessage] = useState({ text: '', type: '' });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchReviews = async (page = 1) => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (filter.isActive !== '') params.isActive = filter.isActive;
      
      const res = await getReviews(params);
      
      // Backend handles pagination in res.data.pagination
      // Reviews are in res.data.data
      const rData = res.data?.data || [];
      const pInfo = res.data?.pagination || { page: 1, pages: 1, total: rData.length };
      
      setReviews(rData);
      setPagination(pInfo);
    } catch (err) {
      console.error('Yorumlar yüklenemedi:', err);
      showMsg('Yorumlar yüklenirken bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews(1);
  }, [filter]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const handleDeactivate = async (id) => {
    if (window.confirm('Bu yorumu pasife almak istediğinize emin misiniz? Bu işlem yorumu yayından kaldırır.')) {
      try {
        await deleteReview(id);
        showMsg('Yorum başarıyla pasife alındı');
        // Refresh the current page
        fetchReviews(pagination.page);
      } catch (err) {
        showMsg('İşlem başarısız', 'error');
      }
    }
  };

  const renderStars = (rating) => {
    return (
      <div style={{ display: 'flex', gap: '2px', color: '#fbbf24' }}>
        {[...Array(5)].map((_, i) => (
          <FiStar 
            key={i} 
            size={14} 
            fill={i < rating ? '#fbbf24' : 'none'} 
            style={{ opacity: i < rating ? 1 : 0.2 }}
          />
        ))}
      </div>
    );
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('tr-TR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // Frontend search filter (Product Name)
  const filteredReviews = reviews.filter(r => {
    const productName = r.product?.name?.toLowerCase() || '';
    const userName = r.user?.name?.toLowerCase() || '';
    const search = searchTerm.toLowerCase();
    return productName.includes(search) || userName.includes(search);
  });

  return (
    <div className="animate-fade-in" style={{ padding: '0 1.5rem 2rem' }}>
      {/* Toast Notification */}
      {message.text && (
        <div style={{
          position: 'fixed', top: '24px', right: '24px', padding: '1.25rem 2.5rem', borderRadius: '12px', zIndex: 110000,
          background: message.type === 'error' ? '#f43f5e' : '#10b981', color: 'white',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', fontWeight: 700, fontSize: '0.95rem',
          display: 'flex', alignItems: 'center', gap: '0.75rem'
        }}>
          {message.type === 'error' ? <FiXCircle /> : <FiCheckCircle />}
          {message.text}
        </div>
      )}

      {/* Header Area */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', marginTop: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.025em', marginBottom: '0.5rem' }}>Müşteri Yorumları</h1>
          <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Ürünleriniz hakkındaki geri bildirimleri yönetin.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
          {/* Search */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
             <FiSearch style={{ position: 'absolute', left: '1rem', color: '#94a3b8' }} />
             <input 
               type="text" 
               placeholder="Ürün veya kullanıcı ara..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               style={{ 
                 padding: '0.75rem 1rem 0.75rem 2.75rem', 
                 borderRadius: '14px', 
                 border: '2px solid #f1f5f9', 
                 background: 'white', 
                 fontSize: '0.9rem', 
                 width: '260px',
                 outline: 'none',
                 transition: 'border-color 0.2s'
               }}
               onFocus={(e) => e.target.style.borderColor = '#0f172a'}
               onBlur={(e) => e.target.style.borderColor = '#f1f5f9'}
             />
          </div>

          {/* Status Filter */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
             <FiFilter style={{ position: 'absolute', left: '1rem', color: '#94a3b8' }} />
             <select 
               value={filter.isActive} 
               onChange={(e) => setFilter({...filter, isActive: e.target.value})}
               style={{ 
                 padding: '0.75rem 2rem 0.75rem 2.75rem', 
                 borderRadius: '14px', 
                 border: '2px solid #f1f5f9', 
                 background: 'white', 
                 fontSize: '0.9rem', 
                 fontWeight: 600,
                 color: '#1e293b',
                 appearance: 'none',
                 cursor: 'pointer',
                 minWidth: '180px',
                 outline: 'none'
               }}
             >
               <option value="">Tüm Durumlar</option>
               <option value="true">Aktif Yorumlar</option>
               <option value="false">Pasif Yorumlar</option>
             </select>
          </div>
        </div>
      </div>

      {loading && reviews.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '8rem 2rem' }}>
           <div style={{ width: '48px', height: '48px', border: '4px solid #f1f5f9', borderTopColor: '#0f172a', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
           <p style={{ marginTop: '1.5rem', color: '#64748b', fontSize: '1.1rem', fontWeight: 500 }}>Yorumlar getiriliyor...</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '20px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Müşteri Bilgisi</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ürün</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Değerlendirme</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Durum</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {filteredReviews.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ padding: '6rem 2rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                        <FiMessageSquare size={48} color="#cbd5e1" />
                        <p style={{ color: '#64748b', fontSize: '1rem', fontWeight: 500 }}>
                          {searchTerm ? 'Aramanızla eşleşen yorum bulunamadı.' : 'Henüz yorum bulunmuyor.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredReviews.map((r) => (
                    <tr key={r._id} style={{ 
                      borderBottom: '1px solid #f1f5f9', 
                      transition: 'background 0.2s', 
                      background: r.isActive ? 'transparent' : '#f8fafc' 
                    }}>
                      <td style={{ padding: '1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
                          <div style={{ 
                            width: '40px', height: '40px', borderRadius: '12px', 
                            background: '#f1f5f9', display: 'flex', alignItems: 'center', 
                            justifyContent: 'center', color: '#475569', flexShrink: 0 
                          }}>
                            <FiUser size={20} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: '#1e293b', marginBottom: '0.125rem' }}>{r.user?.name || 'İsimsiz Kullanıcı'}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: '#64748b', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                              <FiMail size={12} /> {r.user?.email || 'E-posta yok'}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                              <FiClock size={12} /> {formatDate(r.createdAt)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', color: '#0f172a' }}>
                          <div style={{ padding: '0.5rem', background: '#eff6ff', borderRadius: '8px', color: '#2563eb' }}>
                            <FiPackage size={16} />
                          </div>
                          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{r.product?.name || 'Bilinmeyen Ürün'}</span>
                        </div>
                      </td>
                      <td style={{ padding: '1.5rem', maxWidth: '450px' }}>
                        <div style={{ marginBottom: '0.75rem' }}>{renderStars(r.rating)}</div>
                        <p style={{ 
                          margin: 0, fontSize: '0.9rem', color: '#475569', 
                          lineHeight: '1.6', wordBreak: 'break-word',
                          fontStyle: r.isActive ? 'normal' : 'italic',
                          opacity: r.isActive ? 1 : 0.6
                        }}>
                          "{r.comment}"
                        </p>
                      </td>
                      <td style={{ padding: '1.5rem' }}>
                        <span className={`badge ${r.isActive ? 'badge-success' : 'badge-danger'}`} style={{ 
                          fontWeight: 700, fontSize: '0.75rem', padding: '0.375rem 0.75rem',
                          display: 'inline-flex', alignItems: 'center', gap: '0.375rem', borderRadius: '10px'
                        }}>
                          {r.isActive ? <FiCheckCircle size={14} /> : <FiXCircle size={14} />}
                          {r.isActive ? 'YAYINDA' : 'PASİF'}
                        </span>
                      </td>
                      <td style={{ padding: '1.5rem', textAlign: 'right' }}>
                        {r.isActive && (
                          <button 
                            className="btn btn-outline" 
                            style={{ 
                              padding: '0.625rem', 
                              color: '#e11d48', 
                              borderColor: '#ffe4e6',
                              background: '#fff5f5',
                              borderRadius: '12px',
                              transition: 'all 0.2s'
                            }} 
                            onClick={() => handleDeactivate(r._id)}
                            onMouseOver={(e) => e.currentTarget.style.background = '#ffe4e6'}
                            onMouseOut={(e) => e.currentTarget.style.background = '#fff5f5'}
                            title="Yorumu Yayından Kaldır"
                          >
                            <FiTrash2 size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{ padding: '1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <p style={{ fontSize: '0.875rem', color: '#64748b' }}>
                Toplam <b>{pagination.total}</b> yorumdan sayfa <b>{pagination.page} / {pagination.pages}</b> gösteriliyor.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[...Array(pagination.pages)].map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => fetchReviews(i + 1)}
                    style={{
                      minWidth: '40px',
                      height: '40px',
                      padding: '0 0.5rem',
                      borderRadius: '10px',
                      border: '2px solid',
                      borderColor: pagination.page === i + 1 ? '#0f172a' : '#f1f5f9',
                      background: pagination.page === i + 1 ? '#0f172a' : 'white',
                      color: pagination.page === i + 1 ? 'white' : '#1e293b',
                      fontWeight: 800,
                      cursor: 'pointer',
                      transition: 'all 0.2s'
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

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .badge-success { background: #dcfce7; color: #15803d; }
        .badge-danger { background: #ffe4e6; color: #e11d48; }
      `}</style>
    </div>
  );
};

export default Reviews;
