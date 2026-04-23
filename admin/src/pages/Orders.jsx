import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getOrders, processOrder, confirmOrder, shipOrder, deliverOrder, cancelOrder, updateAdminNote } from '../api/orders';
import { formatPriceUSD, formatLineTotalUSD } from '../utils/formatPrice';

const STATUS_COLORS = {
  pending: 'var(--warning-color)',
  processing: '#3b82f6',
  ordered: '#8b5cf6',
  shipped: '#f59e0b',
  delivered: 'var(--success-color)',
  cancelled: 'var(--danger-color)',
};

const STATUS_LABELS = {
  pending: 'Bekliyor',
  processing: 'İşleniyor',
  ordered: 'Sipariş Verildi',
  shipped: 'Kargolandı',
  delivered: 'Teslim Edildi',
  cancelled: 'İptal Edildi',
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // Form states
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingCompany, setShippingCompany] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [adminNote, setAdminNote] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await getOrders();
      setOrders(res.data || []);
    } catch (error) {
      console.error('Siparişler yüklenemedi', error);
      alert('Siparişler yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setTrackingNumber(order.trackingNumber || '');
    setShippingCompany(order.shippingCompany || '');
    setStatusNote('');
    setAdminNote(order.adminNote || '');
    setShowModal(true);
  };

  const closeOrderModal = () => {
    setShowModal(false);
    setSelectedOrder(null);
    setCopySuccess(false);
  };

  const handleCopyTracking = () => {
    if (selectedOrder?.trackingNumber) {
      navigator.clipboard.writeText(selectedOrder.trackingNumber);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const handleAction = async (actionType) => {
    if (!selectedOrder) return;
    try {
      setActionLoading(true);
      let res;
      if (actionType === 'processing') {
        res = await processOrder(selectedOrder._id, { note: statusNote });
      } else if (actionType === 'ordered') {
        res = await confirmOrder(selectedOrder._id, { note: statusNote });
      } else if (actionType === 'shipped') {
        if (!trackingNumber || !shippingCompany) {
          alert('Kargo takip no ve firma zorunludur!');
          return;
        }
        res = await shipOrder(selectedOrder._id, { trackingNumber, shippingCompany, note: statusNote });
      } else if (actionType === 'delivered') {
        res = await deliverOrder(selectedOrder._id, { note: statusNote });
      } else if (actionType === 'cancelled') {
        if (!window.confirm('Emin misiniz? Sipariş iptal edilecek ve ürün stokları iade edilecek.')) return;
        res = await cancelOrder(selectedOrder._id, { note: statusNote });
      }
      alert(res.message || 'Durum başarıyla güncellendi');
      setSelectedOrder(res.data);
      fetchOrders();
    } catch (error) {
      alert(error.response?.data?.message || 'Bir hata oluştu');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateNote = async () => {
    try {
      setActionLoading(true);
      const res = await updateAdminNote(selectedOrder._id, { adminNote });
      alert('Admin notu güncellendi.');
      setSelectedOrder(res.data);
      fetchOrders();
    } catch (error) {
      alert(error.response?.data?.message || 'Bir hata oluştu');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="orders-page" style={{ padding: '2rem' }}>
      <h1 className="page-title">Sipariş Yönetimi</h1>

      {loading ? (
        <div className="loading-spinner" />
      ) : (
        <div className="card" style={{ padding: '0', overflowX: 'auto', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)' }}>
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', margin: 0, minWidth: '800px' }}>
            <thead style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
              <tr>
                <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Sipariş No</th>
                <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Müşteri</th>
                <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Tarih</th>
                <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Tutar</th>
                <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Durum</th>
                <th style={{ padding: '1rem 1.5rem', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-secondary)' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order, idx) => (
                <tr key={order._id} style={{ borderBottom: idx === orders.length - 1 ? 'none' : '1px solid var(--border-color)', transition: 'background-color 0.2s', ':hover': { backgroundColor: '#f8fafc' }}}>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.95rem' }}>{order.orderNumber}</div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{order.user?.name || 'Bilinmiyor'}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{order.user?.email}</div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                    {new Date(order.createdAt).toLocaleDateString('tr-TR')}
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{formatPriceUSD(order.totalAmount)}</div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <span className="badge" style={{ backgroundColor: STATUS_COLORS[order.status] || '#94a3b8', color: 'white', padding: '0.35rem 0.6rem', fontSize: '0.8rem', borderRadius: '999px', fontWeight: 600 }}>
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', textAlign: 'center' }}>
                    <button onClick={() => openOrderModal(order)} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: '#fff', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                      Yönet
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem 2rem', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📦</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 500 }}>Henüz sipariş bulunmuyor</div>
                    <div style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Dükkanınız için verilen siparişler burada listelenecektir.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Modal */}
      {showModal && selectedOrder && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(15, 23, 42, 0.75)',
            zIndex: 100000,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-start',
            overflowY: 'auto',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            padding: '2rem 1rem'
          }}
          onClick={closeOrderModal}
        >
          <div
            className="animate-fade-in"
            style={{
              width: '100%',
              maxWidth: '850px',
              background: '#ffffff',
              borderRadius: '24px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              margin: 'auto 0'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ padding: '1.75rem 2rem', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>Sipariş Detayı <span style={{ color: '#94a3b8', fontSize: '1rem', fontWeight: 400 }}>#{selectedOrder.orderNumber}</span></h2>
                <span className="badge" style={{ backgroundColor: STATUS_COLORS[selectedOrder.status] || '#94a3b8', color: 'white', fontSize: '0.85rem' }}>
                  {STATUS_LABELS[selectedOrder.status] || selectedOrder.status}
                </span>
              </div>
              <button onClick={closeOrderModal} style={{ background: '#f8fafc', border: 'none', cursor: 'pointer', color: '#64748b', width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', transition: 'background 0.2s' }}>✖</button>
            </div>

            {/* Modal Body - Scrollable */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '2rem', overflowY: 'auto', flex: 1, background: '#ffffff' }}>
              
              {/* Info Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div className="card" style={{ padding: '1.25rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', boxShadow: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.2rem' }}>👤</span>
                    <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>Müşteri Bilgileri</h4>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>İsim:</span> <span style={{ fontWeight: 500 }}>{selectedOrder.user?.name}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Email:</span> <span>{selectedOrder.user?.email}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Tarih:</span> <span>{new Date(selectedOrder.createdAt).toLocaleString('tr-TR')}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Toplam Tutar:</span> <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>{formatPriceUSD(selectedOrder.totalAmount)}</span></div>
                  </div>
                </div>

                <div className="card" style={{ padding: '1.25rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', boxShadow: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.2rem' }}>📍</span>
                    <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>Teslimat & Kargo</h4>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.9rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>Adres:</span> 
                      <span style={{ fontWeight: 500 }}>{selectedOrder.shippingAddress?.address},<br/>{selectedOrder.shippingAddress?.city} - {selectedOrder.shippingAddress?.postalCode}</span>
                    </div>
                  
                  {(selectedOrder.trackingNumber || selectedOrder.shippingCompany) && (
                    <div style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Kargo Firması:</span>
                        <span style={{ fontWeight: 600 }}>{selectedOrder.shippingCompany}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Takip No:</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 600, background: 'var(--bg-primary)', padding: '0.2rem 0.6rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>{selectedOrder.trackingNumber}</span>
                          <button 
                            onClick={handleCopyTracking}
                            style={{ background: 'white', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', padding: '0.3rem', color: copySuccess ? 'var(--success-color)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                            title="Kopyala"
                          >
                            {copySuccess ? (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            ) : (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                            )}
                          </button>
                        </div>
                      </div>
                      {copySuccess && <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--success-color)', marginTop: '0.3rem', fontWeight: 500 }}>Kopyalandı!</div>}
                    </div>
                  )}
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="card" style={{ padding: '0', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', boxShadow: 'none', background: 'var(--bg-primary)' }}>
                <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-secondary)', borderTopLeftRadius: 'var(--radius-md)', borderTopRightRadius: 'var(--radius-md)' }}>
                  <h3 style={{ fontSize: '1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                    <span>📦</span> Sipariş İçeriği
                  </h3>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table" style={{ margin: 0, width: '100%', border: 'none' }}>
                      <thead style={{ background: 'transparent' }}>
                        <tr>
                          <th style={{ borderTop: 'none', paddingLeft: '1.5rem' }}>Ürün</th>
                          <th style={{ borderTop: 'none' }}>Beden</th>
                          <th style={{ borderTop: 'none' }}>Birim Fiyat</th>
                          <th style={{ borderTop: 'none', textAlign: 'center' }}>Adet</th>
                          <th style={{ borderTop: 'none', paddingRight: '1.5rem', textAlign: 'right' }}>Toplam</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedOrder.items.map((item, idx) => (
                          <tr key={idx}>
                            <td style={{ paddingLeft: '1.5rem', fontWeight: 500 }}>{item.product?.name || 'Silinmiş Ürün'}</td>
                            <td><span style={{ background: 'var(--bg-secondary)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 600 }}>{item.size}</span></td>
                            <td>{formatPriceUSD(item.price)}</td>
                            <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                            <td style={{ paddingRight: '1.5rem', fontWeight: 600, textAlign: 'right' }}>{formatLineTotalUSD(item.price, item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                </div>
              </div>

              <hr />

              {/* Actions */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', margin: '0 0 1rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span>🔄</span> Durum İşlemleri</h3>
                  
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.3rem', display: 'block' }}>Durum Notu (Müşteri Görebilir)</label>
                    <input type="text" value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="Örn: Sipariş depodan çıktı" style={{ width: '100%', padding: '0.6rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }} />
                  </div>

                  {selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'delivered' && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem' }}>
                      {selectedOrder.status === 'pending' && (
                        <button onClick={() => handleAction('processing')} className="btn" style={{ background: STATUS_COLORS.processing, color: 'white', flex: 1, padding: '0.6rem' }} disabled={actionLoading}>İşleme Al</button>
                      )}
                      {selectedOrder.status === 'processing' && (
                        <button onClick={() => handleAction('ordered')} className="btn" style={{ background: STATUS_COLORS.ordered, color: 'white', flex: 1, padding: '0.6rem' }} disabled={actionLoading}>Sipariş Verildi Yap</button>
                      )}
                      {selectedOrder.status === 'shipped' && (
                        <button onClick={() => handleAction('delivered')} className="btn" style={{ background: STATUS_COLORS.delivered, color: 'white', flex: 1, padding: '0.6rem' }} disabled={actionLoading}>Teslim Edildi İşaretle</button>
                      )}
                      
                      <button onClick={() => handleAction('cancelled')} className="btn btn-outline" style={{ borderColor: 'var(--danger-color)', color: 'var(--danger-color)', flex: 1, padding: '0.6rem' }} disabled={actionLoading}>⚠️ İptal Et</button>
                    </div>
                  )}

                  {selectedOrder.status === 'ordered' && (
                    <div className="card" style={{ padding: '1rem', border: '1px solid var(--border-color)', background: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                      <h4 style={{ margin: '0 0 0.8rem 0', fontSize: '0.95rem' }}>📦 Kargoya Ver (Shipped)</h4>
                      <input type="text" value={shippingCompany} onChange={e => setShippingCompany(e.target.value)} placeholder="Kargo Firması (Örn: Yurtiçi)" style={{ width: '100%', marginBottom: '0.5rem', padding: '0.6rem', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.9rem' }} />
                      <input type="text" value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)} placeholder="Takip Numarası" style={{ width: '100%', marginBottom: '0.8rem', padding: '0.6rem', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.9rem' }} />
                      <button onClick={() => handleAction('shipped')} className="btn" style={{ width: '100%', background: STATUS_COLORS.shipped, color: 'white', padding: '0.6rem' }} disabled={actionLoading}>Kargolandı İşaretle</button>
                    </div>
                  )}
                  
                  {selectedOrder.status === 'delivered' && (
                    <div className="alert alert-success" style={{ margin: 0, padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>✓ Sipariş başarıyla teslim edildi.</div>
                  )}
                  {selectedOrder.status === 'cancelled' && (
                    <div className="alert alert-error" style={{ margin: 0, padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>✖ Sipariş iptal edilmiş.</div>
                  )}
                </div>

                <div>
                  <h3 style={{ fontSize: '1.05rem', margin: '0 0 1rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span>🔒</span> Dahili Not (Sadece Adminler)</h3>
                  <textarea 
                    value={adminNote} 
                    onChange={e => setAdminNote(e.target.value)}
                    style={{ width: '100%', height: '140px', padding: '0.8rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', resize: 'vertical', fontSize: '0.9rem', fontFamily: 'inherit', background: '#fff' }}
                    placeholder="Müşteriye görünmez, sadece yöneticiler içindir..."
                  />
                  <button onClick={handleUpdateNote} className="btn btn-primary" style={{ marginTop: '0.8rem', width: '100%', padding: '0.6rem' }} disabled={actionLoading}>Notu Kaydet</button>
                </div>
              </div>

            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Orders;
