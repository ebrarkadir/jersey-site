import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getCart, updateItemQuantity, removeItem, clearCart } from '../api/cart';
import { getImageUrl } from '../utils/imageUtils';
import { useLanguage } from '../context/LanguageContext';
import { formatPriceUSD, formatLineTotalUSD } from '../utils/formatPrice';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

const Cart = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [cartItems, setCartItems] = useState([]);
  const [summary, setSummary] = useState({ itemCount: 0, subtotal: 0 });
  const [loading, setLoading] = useState(true);

  const fetchCart = async () => {
    try {
      setLoading(true);
      const res = await getCart();
      setCartItems(res.data?.items || []);
      setSummary(res.summary || { itemCount: 0, subtotal: 0 });
    } catch (error) {
      console.error('Sepet yüklenemedi', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCart(); }, []);

  const handleQuantityChange = async (productId, size, currentQuantity, change) => {
    const newQuantity = currentQuantity + change;
    if (newQuantity < 1) return;
    try {
      await updateItemQuantity(productId, size, newQuantity);
      fetchCart();
      if (window.__refreshCartBadge) window.__refreshCartBadge();
    } catch (error) {
      toast.error(error.response?.data?.message || t('cart.alertQuantity'));
    }
  };

  const handleRemove = async (productId, size) => {
    try { 
      await removeItem(productId, size); 
      fetchCart(); 
      if (window.__refreshCartBadge) window.__refreshCartBadge();
      toast.success(t('cart.remove') + ' ✓');
    }
    catch (error) { toast.error(t('cart.alertRemove')); }
  };

  const [clearing, setClearing] = useState(false);

  const handleClearCart = async () => {
    if (!window.confirm(t('cart.alertClearConfirm'))) return;
    try { 
      setClearing(true);
      await clearCart(); 
      fetchCart(); 
      if (window.__refreshCartBadge) window.__refreshCartBadge();
      toast.success(t('cart.clearBtn') + ' ✓');
    }
    catch (error) { toast.error(t('cart.alertClearFail')); }
    finally { setClearing(false); }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="loading-spinner" />
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title">{t('cart.title')}</h1>
        <p className="section-subtitle" style={{ marginBottom: 0 }}>
          {cartItems.length > 0 ? t('cart.hasItems').replace('{count}', summary.itemCount) : t('cart.empty')}
        </p>
      </div>

      {cartItems.length === 0 ? (
        <div className="empty-state" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🛒</div>
          <h3>{t('cart.emptyTitle')}</h3>
          <p>{t('cart.emptyDesc')}</p>
          <Link to="/products" className="btn btn-accent" style={{ borderRadius: 'var(--radius-full)', padding: '0.75rem 2rem' }}>
            {t('cart.startShopping')}
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2rem', alignItems: 'start' }}>
          {/* Cart Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {cartItems.map((item, index) => (
              <div key={index} className="card" style={{ padding: '1.25rem', display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
                {/* Image */}
                <Link to={`/products/${item.product?._id}`} style={{
                  height: '90px', width: '90px', flexShrink: 0,
                  backgroundColor: '#f8fafc', borderRadius: 'var(--radius-md)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px solid var(--border-color)', overflow: 'hidden'
                }}>
                  <img src={getImageUrl(item.product?.image || (item.product?.images && item.product?.images[0]))} style={{ maxHeight: '70px', maxWidth: '70px', objectFit: 'contain' }} alt={item.product?.name || t('cart.unknownProduct')} />
                </Link>

                {/* Info */}
                <div style={{ flexGrow: 1, minWidth: 0 }}>
                  <Link to={`/products/${item.product?._id}`} style={{ textDecoration: 'none' }}>
                    <h4 style={{ fontSize: '1rem', marginBottom: '0.25rem', fontWeight: 600 }}>{item.product?.name || t('cart.unknownProduct')}</h4>
                  </Link>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span style={{
                      background: 'var(--bg-color)', padding: '0.15rem 0.5rem',
                      borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', fontWeight: 600,
                      border: '1px solid var(--border-color)'
                    }}>
                      {t('cart.size')}: {item.size}
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{formatPriceUSD(item.product?.price)} {t('cart.pricePer')}</span>
                  </div>

                  {/* Quantity Control */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
                    <button onClick={() => handleQuantityChange(item.product._id, item.size, item.quantity, -1)}
                      style={{
                        width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        border: '1.5px solid var(--border-color)', borderRight: 'none',
                        borderRadius: 'var(--radius-md) 0 0 var(--radius-md)',
                        background: 'white', cursor: 'pointer', fontSize: '1rem', fontWeight: 600,
                        color: 'var(--text-secondary)', transition: 'all 0.15s'
                      }}>−</button>
                    <span style={{
                      width: '44px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      borderTop: '1.5px solid var(--border-color)', borderBottom: '1.5px solid var(--border-color)',
                      fontWeight: 700, fontSize: '0.95rem', background: '#f8fafc'
                    }}>{item.quantity}</span>
                    <button onClick={() => handleQuantityChange(item.product._id, item.size, item.quantity, 1)}
                      style={{
                        width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        border: '1.5px solid var(--border-color)', borderLeft: 'none',
                        borderRadius: '0 var(--radius-md) var(--radius-md) 0',
                        background: 'white', cursor: 'pointer', fontSize: '1rem', fontWeight: 600,
                        color: 'var(--text-secondary)', transition: 'all 0.15s'
                      }}>+</button>
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ fontWeight: 800, fontSize: '1.15rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    {formatLineTotalUSD(item.product?.price, item.quantity)}
                  </p>
                  <button onClick={() => handleRemove(item.product._id, item.size)}
                    style={{ color: 'var(--danger-color)', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, padding: '0.25rem 0' }}>
                    {t('cart.remove')}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="card" style={{ position: 'sticky', top: '6rem', padding: '2rem' }}>
            <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem', fontSize: '1.2rem' }}>{t('cart.summaryTitle')}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                <span>{t('cart.itemsTitle').replace('{count}', summary.itemCount)}</span>
                <span>{formatPriceUSD(summary.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                <span>{t('cart.shipping')}</span>
                <span style={{ color: 'var(--success-color)', fontWeight: 600 }}>{t('cart.free')}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid var(--text-primary)', paddingTop: '1rem', marginBottom: '1.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>{t('cart.total')}</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 800 }}>{formatPriceUSD(summary.subtotal)}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link to="/checkout" className="btn btn-accent btn-lg" style={{ width: '100%', borderRadius: 'var(--radius-lg)', fontSize: '1.05rem' }}>
                {t('cart.checkoutBtn')}
              </Link>
              <button onClick={handleClearCart} className="btn btn-danger" style={{ width: '100%' }} disabled={clearing}>
                {clearing ? <Spinner /> : t('cart.clearBtn')}
              </button>
            </div>

            {/* Trust */}
            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[t('cart.trust1'), t('cart.trust2'), t('cart.trust3')].map((text, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{text}</div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
