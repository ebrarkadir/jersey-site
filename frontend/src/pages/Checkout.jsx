import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrderFromCart } from '../api/orders';
import { getCart } from '../api/cart';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import { formatPriceUSD, formatLineTotalUSD } from '../utils/formatPrice';

const Checkout = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cartSummary, setCartSummary] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkCart = async () => {
      try {
        const res = await getCart();
        if (!res.data?.items || res.data.items.length === 0) {
          toast.error(t('checkout.alertEmptyCart'));
          navigate('/products');
        } else {
          setCartSummary({ items: res.data.items, ...res.summary });
        }
      } catch (err) {
        console.error(err);
      }
    };
    checkCart();
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await createOrderFromCart({ address, city, postalCode });
      toast.success(t('checkout.btnSubmit') + ' ✓');
      navigate('/orders');
    } catch (err) {
      toast.error(err.response?.data?.message || t('checkout.alertOrderFail'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title">{t('checkout.title')}</h1>
        <p className="section-subtitle" style={{ marginBottom: 0 }}>{t('checkout.sub')}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem', alignItems: 'start' }}>
        {/* Address Form */}
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.75rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-md)', background: 'var(--accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>📍</div>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{t('checkout.addressTitle')}</h3>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>{error}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>{t('checkout.addressLabel')}</label>
              <textarea
                value={address} onChange={e => setAddress(e.target.value)}
                placeholder={t('checkout.addressPlaceholder')}
                style={{ width: '100%', padding: '0.75rem 1rem', border: '1.5px solid var(--border-color)', borderRadius: 'var(--radius-md)', outline: 'none', fontFamily: 'inherit', resize: 'vertical', minHeight: '100px', fontSize: '0.95rem' }}
                required
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>{t('checkout.cityLabel')}</label>
                <input type="text" value={city} onChange={e => setCity(e.target.value)} placeholder={t('checkout.cityPlaceholder')} required />
              </div>
              <div className="form-group">
                <label>{t('checkout.postalLabel')}</label>
                <input type="text" value={postalCode} onChange={e => setPostalCode(e.target.value)} placeholder={t('checkout.postalPlaceholder')} required />
              </div>
            </div>
            <button type="submit" className="btn btn-accent btn-lg" style={{ width: '100%', marginTop: '1rem', borderRadius: 'var(--radius-lg)' }} disabled={loading}>
              {loading ? <Spinner /> : t('checkout.btnSubmit')}
            </button>
          </form>
        </div>

        {/* Order Summary */}
        <div className="card" style={{ position: 'sticky', top: '6rem', padding: '1.75rem' }}>
          <h4 style={{ marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', fontSize: '1.05rem' }}>{t('checkout.summaryTitle')}</h4>
          {cartSummary && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem', maxHeight: '250px', overflowY: 'auto' }}>
                {cartSummary.items?.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0, flex: 1 }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', flexShrink: 0 }}>{item.quantity}x</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.product?.name}</span>
                    </div>
                    <span style={{ fontWeight: 600, flexShrink: 0, marginLeft: '0.5rem' }}>
                      {formatLineTotalUSD(item.product?.price, item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  <span>{t('checkout.shipping')}</span>
                  <span style={{ color: 'var(--success-color)', fontWeight: 600 }}>{t('checkout.free')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid var(--text-primary)', paddingTop: '0.75rem', marginTop: '0.25rem' }}>
                  <span style={{ fontWeight: 700 }}>{t('checkout.total')}</span>
                  <span style={{ fontWeight: 800, fontSize: '1.25rem' }}>{formatPriceUSD(cartSummary.subtotal)}</span>
                </div>
              </div>
            </>
          )}
          <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            {[t('checkout.trust1'), t('checkout.trust2'), t('checkout.trust3')].map((text, i) => (
              <span key={i} style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{text}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
