import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useContext, useState, useEffect, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getUnreadCount } from '../api/notifications';
import { getCart } from '../api/cart';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from '../components/LanguageSwitcher';

const Footer = () => {
  const { t } = useLanguage();
  return (
  <footer className="site-footer">
    <div className="container">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '3rem', marginBottom: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
            <img src="/logo.png" alt="Jersey Store" style={{ height: '32px', width: 'auto', filter: 'brightness(2)' }} />
            <span style={{ color: 'white', fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.03em' }}>Jersey Store</span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: '1.6', maxWidth: '280px', margin: 0 }}>
            {t('footer.slogan')}
          </p>
        </div>
        <div>
          <h4>{t('footer.quickLinks')}</h4>
          <Link to="/products">{t('nav.products')}</Link>
          <Link to="/orders">{t('nav.orders')}</Link>
          <Link to="/messages">{t('nav.messages')}</Link>
          <Link to="/profile">{t('nav.profile')}</Link>
        </div>
        <div>
          <h4>{t('footer.help')}</h4>
          <Link to="/messages">{t('footer.contact')}</Link>
          <Link to="/messages">{t('footer.faq')}</Link>
          <Link to="/messages">{t('footer.returns')}</Link>
          <Link to="/messages">{t('footer.shipping')}</Link>
        </div>
        <div>
          <h4>{t('footer.contact')}</h4>
          <p style={{ fontSize: '0.9rem', color: '#94a3b8', margin: '0.3rem 0' }}>📧 info@jerseystore.com</p>
          <p style={{ fontSize: '0.9rem', color: '#94a3b8', margin: '0.3rem 0' }}>📞 0850 123 45 67</p>
          <p style={{ fontSize: '0.9rem', color: '#94a3b8', margin: '0.3rem 0' }}>📍 İstanbul, Türkiye</p>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} Jersey Store. {t('footer.rights')}
      </div>
    </div>
  </footer>
  );
};

const AppLayout = () => {
  const { user, logout } = useContext(AuthContext);
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) { setUnreadCount(0); return; }
    try {
      const res = await getUnreadCount();
      setUnreadCount(res.unreadCount || 0);
    } catch { setUnreadCount(0); }
  }, [user]);

  const fetchCartCount = useCallback(async () => {
    if (!user) { setCartCount(0); return; }
    try {
      const res = await getCart();
      setCartCount(res.summary?.itemCount || 0);
    } catch { setCartCount(0); }
  }, [user]);

  useEffect(() => { 
    fetchUnreadCount(); 
    fetchCartCount();
  }, [fetchUnreadCount, fetchCartCount, location.pathname]);

  useEffect(() => {
    window.__refreshNotifBadge = fetchUnreadCount;
    window.__refreshCartBadge = fetchCartCount;
    return () => { 
      delete window.__refreshNotifBadge; 
      delete window.__refreshCartBadge;
    };
  }, [fetchUnreadCount, fetchCartCount]);

  const handleLogout = () => { logout(); navigate('/login'); };
  const isActive = (path) => location.pathname === path
    ? { color: 'var(--text-primary)', background: 'var(--bg-color)', fontWeight: 600 }
    : {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <nav className="navbar">
        <div className="container">
          <Link to="/" className="navbar-brand">
            <img src="/logo.png" alt="Jersey Store Logo" />
            Jersey Store
          </Link>
          <div className="navbar-nav">
            <Link to="/products" style={isActive('/products')}>{t('nav.products')}</Link>
            {user ? (
              <>
                <Link to="/cart" style={{...isActive('/cart'), position: 'relative'}}>
                  {t('nav.cart')}
                  {cartCount > 0 && (
                    <span style={{
                      position:'absolute', top:'-6px', right:'-10px',
                      backgroundColor:'var(--accent-color)', color:'white',
                      fontSize:'0.6rem', padding:'1px 5px', borderRadius:'99px',
                      fontWeight:'700', border:'2px solid white',
                      minWidth: '16px', textAlign: 'center', lineHeight: '1.3',
                      pointerEvents: 'none'
                    }}>
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </Link>
                <Link to="/orders" style={isActive('/orders')}>{t('nav.orders')}</Link>
                <Link to="/messages" style={isActive('/messages')}>{t('nav.messages')}</Link>
                <Link to="/notifications" style={{...isActive('/notifications'), position: 'relative'}}>
                  {t('nav.notifications')}
                  {unreadCount > 0 && (
                    <span style={{
                      position:'absolute', top:'-6px', right:'-10px',
                      backgroundColor:'var(--danger-color)', color:'white',
                      fontSize:'0.6rem', padding:'1px 5px', borderRadius:'99px',
                      fontWeight:'700', border:'2px solid white',
                      minWidth: '16px', textAlign: 'center', lineHeight: '1.3',
                      pointerEvents: 'none'
                    }}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                <div className="navbar-actions">
                  <Link to="/profile" style={{
                    ...isActive('/profile'),
                    fontSize: '0.8125rem', fontWeight: 500, padding: '0.35rem 0.6rem',
                    borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)',
                    transition: 'color 0.2s, background 0.2s'
                  }}>{t('nav.profile')}</Link>
                  <button onClick={handleLogout} style={{
                    background: 'transparent', border:'1px solid var(--border-color)',
                    cursor:'pointer', fontWeight:'600', padding: '0.3rem 0.65rem',
                    color: 'var(--text-secondary)', borderRadius: 'var(--radius-md)',
                    fontSize: '0.78rem', transition: 'all 0.2s', whiteSpace: 'nowrap'
                  }}>
                    {t('nav.logout')}
                  </button>
                  <LanguageSwitcher />
                </div>
              </>
            ) : (
              <>
                <Link to="/login" style={isActive('/login')}>{t('nav.login')}</Link>
                <Link to="/register" className="btn btn-accent" style={{ padding: '0.35rem 0.9rem', fontSize: '0.8rem', borderRadius: 'var(--radius-full)', marginLeft: '0.25rem' }}>
                  {t('nav.register')}
                </Link>
                <div className="navbar-actions">
                  <LanguageSwitcher />
                </div>
              </>
            )}
          </div>
        </div>
      </nav>
      <main className="page-content container-wide" style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default AppLayout;
