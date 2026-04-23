import { useState, useEffect } from 'react';
import { getMyOrders, confirmDelivery } from '../api/orders';
import { getImageUrl } from '../utils/imageUtils';
import { formatPriceUSD, formatLineTotalUSD } from '../utils/formatPrice';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

const MyOrders = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copySuccessId, setCopySuccessId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const res = await getMyOrders();
        const ordersData = res.data?.data || res.data || [];
        setOrders(Array.isArray(ordersData) ? ordersData : []);
      } catch (error) {
        console.error('Siparişler yüklenemedi', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const handleCopyTracking = (trackingNumber, orderId) => {
    if (trackingNumber) {
      navigator.clipboard.writeText(trackingNumber);
      setCopySuccessId(orderId);
      toast.success(t('orders.copied') + ' ✓');
      setTimeout(() => setCopySuccessId(null), 2000);
    }
  };

  const handleConfirmDelivery = async (orderId) => {
    try {
      setConfirmingId(orderId);
      await confirmDelivery(orderId);
      toast.success(t('orders.deliverySuccess'));
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: 'delivered' } : o));
    } catch (err) {
      toast.error(err.response?.data?.message || t('common.error'));
    } finally {
      setConfirmingId(null);
    }
  };

  const getStatusUI = (status) => {
    const map = {
      pending:    { bg: '#fef3c7', text: '#92400e', border: '#fde68a', label: t('orders.status.pending'), icon: '⏳' },
      processing: { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd', label: t('orders.status.processing'), icon: '🔄' },
      ordered:    { bg: '#e0e7ff', text: '#4338ca', border: '#a5b4fc', label: t('orders.status.ordered'), icon: '📋' },
      shipped:    { bg: '#f3e8ff', text: '#7e22ce', border: '#c4b5fd', label: t('orders.status.shipped'), icon: '🚚' },
      delivered:  { bg: '#dcfce7', text: '#166534', border: '#86efac', label: t('orders.status.delivered'), icon: '✅' },
      cancelled:  { bg: '#fef2f2', text: '#991b1b', border: '#fca5a5', label: t('orders.status.cancelled'), icon: '✕' },
    };
    return map[status?.toLowerCase()] || { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1', label: status, icon: '📦' };
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="loading-spinner" />
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title">{t('orders.title')}</h1>
        <p className="section-subtitle" style={{ marginBottom: 0 }}>
          {orders.length > 0 ? t('orders.countSub').replace('{count}', orders.length) : t('orders.emptySub')}
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="empty-state" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📦</div>
          <h3>{t('orders.emptySub')}</h3>
          <p>{t('orders.emptyDesc')}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {orders.map((order, i) => {
            const s = getStatusUI(order.status);
            return (
              <div key={order._id || i} className="card" style={{ padding: '0', overflow: 'hidden' }}>
                {/* Header */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '1.25rem 1.75rem', background: '#f8fafc', borderBottom: '1px solid var(--border-color)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>{t('orders.orderNo')}</span>
                      <span style={{ fontWeight: 700, fontSize: '1rem' }}>#{order.orderNumber || (order._id && order._id.substring(0, 8))}</span>
                    </div>
                    <div style={{ height: '30px', width: '1px', background: 'var(--border-color)' }} />
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>{t('orders.date')}</span>
                      <span style={{ fontWeight: 500, fontSize: '0.95rem' }}>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('tr-TR') : '-'}</span>
                    </div>
                    <div style={{ height: '30px', width: '1px', background: 'var(--border-color)' }} />
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>{t('orders.total')}</span>
                      <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{formatPriceUSD(order.totalAmount || order.totalPrice)}</span>
                    </div>
                  </div>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
                    padding: '0.375rem 0.875rem', backgroundColor: s.bg, color: s.text,
                    borderRadius: 'var(--radius-full)', fontSize: '0.85rem', fontWeight: 600,
                    border: `1px solid ${s.border}`
                  }}>
                    {s.icon} {s.label}
                  </span>
                </div>

                {/* Items */}
                <div style={{ padding: '1.25rem 1.75rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', marginBottom: '1.25rem' }}>
                    {order.items?.map((item, idx) => (
                      <div key={idx} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        backgroundColor: '#fafbfc', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)',
                        border: '1px solid #f1f5f9'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                          <div style={{
                            width: '44px', height: '44px', backgroundColor: '#fff',
                            borderRadius: 'var(--radius-sm)', padding: '3px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            overflow: 'hidden', border: '1px solid var(--border-color)'
                          }}>
                            <img src={getImageUrl(item.product?.image || (item.product?.images && item.product?.images[0]))} alt={item.product?.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                          </div>
                          <div>
                            <span style={{ fontWeight: 600, display: 'block', fontSize: '0.95rem' }}>{item.product?.name || t('orders.product')}</span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {t('orders.size')} {item.size || '-'} • {t('orders.pieces')} {item.quantity}
                            </span>
                          </div>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem', flexShrink: 0 }}>
                          {formatLineTotalUSD(item.price ?? item.product?.price, item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Footer Info */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>{t('orders.shippingInfo')}</span>
                      {order.trackingNumber ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 500 }}>{order.shippingCompany || t('orders.shippingInfo')}:</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ color: 'var(--text-primary)', fontWeight: 600, background: '#f8fafc', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                              {order.trackingNumber}
                            </span>
                            <button 
                              onClick={() => handleCopyTracking(order.trackingNumber, order._id)}
                              style={{ 
                                background: 'white', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', 
                                padding: '0.25rem', color: copySuccessId === order._id ? 'var(--success-color)' : 'var(--text-muted)', 
                                display: 'flex', alignItems: 'center', transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' 
                              }}
                              title={t('orders.trackingCopy')}
                            >
                              {copySuccessId === order._id ? (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                              ) : (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                              )}
                            </button>
                            {copySuccessId === order._id && <span style={{ fontSize: '0.75rem', color: 'var(--success-color)', fontWeight: 500 }}>{t('orders.copied')}</span>}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>{t('orders.notShipped')}</span>
                      )}
                    </div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>{t('orders.paymentStatus')}</span>
                      <span style={{ fontWeight: 500 }}>
                        {order.paymentStatus === 'paid' ? t('orders.paid') : (order.paymentStatus === 'refunded' ? t('orders.refunded') : t('orders.paymentPending'))}
                      </span>
                    </div>
                  </div>

                  {order.adminNote && (
                    <div style={{
                      marginTop: '1rem', padding: '0.875rem 1rem',
                      backgroundColor: '#fffbeb', borderRadius: 'var(--radius-md)',
                      color: '#92400e', fontSize: '0.9rem', border: '1px solid #fde68a'
                    }}>
                      <strong>{t('orders.sellerNote')}</strong> {order.adminNote}
                    </div>
                  )}

                  {order.status === 'shipped' && (
                    <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                      <button 
                        onClick={() => handleConfirmDelivery(order._id)} 
                        className="btn btn-accent" 
                        disabled={confirmingId === order._id}
                        style={{ padding: '0.5rem 1.25rem', fontSize: '0.95rem' }}
                      >
                        {confirmingId === order._id ? <Spinner size="1rem" /> : t('orders.confirmDelivery')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrders;
