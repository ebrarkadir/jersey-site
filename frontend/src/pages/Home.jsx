import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getProducts } from '../api/products';
import { getCategories } from '../api/categories';
import { getSliders } from '../api/sliders';
import { getImageUrl } from '../utils/imageUtils';
import { formatPriceUSD } from '../utils/formatPrice';
import { useLanguage } from '../context/LanguageContext';
import { tr } from '../i18n/tr';
import { en } from '../i18n/en';
import slide1 from '../assets/hero/slide1.png';
import slide2 from '../assets/hero/slide2.png';
import slide3 from '../assets/hero/slide3.png';

const HERO_FALLBACK_IMAGES = [slide1, slide2, slide3];

const Home = () => {
  const { t, language } = useLanguage();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredProduct, setHoveredProduct] = useState(null);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [cmsSlides, setCmsSlides] = useState(null);

  useEffect(() => {
    getSliders()
      .then((res) => {
        const raw = res?.data ?? res ?? [];
        setCmsSlides(Array.isArray(raw) ? raw : []);
      })
      .catch(() => setCmsSlides([]));
  }, []);

  const slideIdsKey = useMemo(() => {
    if (Array.isArray(cmsSlides) && cmsSlides.length > 0) {
      return cmsSlides.map((s) => String(s._id)).join('|');
    }
    return 'fallback';
  }, [cmsSlides]);

  const heroSlides = useMemo(() => {
    const hasCms = Array.isArray(cmsSlides) && cmsSlides.length > 0;
    if (hasCms) {
      return cmsSlides.map((s) => {
        const titleTr = (s.titleTr || '').trim();
        const titleEn = (s.titleEn || '').trim();
        const titleHtml = language === 'en' ? titleEn || titleTr : titleTr || titleEn;
        const subTr = (s.subtitleTr || '').trim();
        const subEn = (s.subtitleEn || '').trim();
        const description = language === 'en' ? subEn || subTr : subTr || subEn;
        const btTr = (s.buttonTextTr || '').trim();
        const btEn = (s.buttonTextEn || '').trim();
        const btnText = language === 'en' ? btEn || btTr : btTr || btEn;
        const link = (s.buttonLink || '').trim();
        const buttons = btnText.length > 0 && link.length > 0 ? [{ text: btnText, link }] : [];
        return {
          id: String(s._id),
          imageUrl: getImageUrl(s.image),
          titleHtml,
          description,
          buttons,
        };
      });
    }
    const home = language === 'en' ? en.home : tr.home;
    return HERO_FALLBACK_IMAGES.map((src, i) => ({
      id: `fb-${i}`,
      imageUrl: src,
      titleHtml: home.heroTitle,
      description: home.heroDesc,
      buttons: [
        { text: home.exploreCol, link: '/products' },
        { text: home.newArrivals, link: '/products' },
      ],
    }));
  }, [cmsSlides, language]);

  useEffect(() => {
    setHeroSlideIndex(0);
  }, [slideIdsKey]);

  useEffect(() => {
    const n = heroSlides.length;
    if (n <= 1) return undefined;
    const tmr = setInterval(() => {
      setHeroSlideIndex((i) => (i + 1) % n);
    }, 6000);
    return () => clearInterval(tmr);
  }, [heroSlides.length, slideIdsKey]);

  const goHeroPrev = () => {
    setHeroSlideIndex((i) => (i - 1 + heroSlides.length) % heroSlides.length);
  };

  const goHeroNext = () => {
    setHeroSlideIndex((i) => (i + 1) % heroSlides.length);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          getProducts({ limit: 8 }),
          getCategories()
        ]);
        setFeaturedProducts((prodRes.data || prodRes || []).slice(0, 8));
        setCategories((catRes.data || catRes || []).slice(0, 6));
      } catch (err) {
        console.error('Veri yüklenemedi', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const renderStars = (rating) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <span key={i} style={{ color: i < Math.round(rating) ? '#fbbf24' : '#e2e8f0', fontSize: '0.85rem' }}>★</span>
    ));
  };

  return (
    <div style={{ marginTop: '-2.5rem' }}>
      {/* ─── HERO SECTION ─── */}
      <section className="hero-section" style={{ marginBottom: '4rem' }}>
        <div className="hero-bg-slider" aria-hidden="true">
          {heroSlides.map((slide, i) => (
            <div
              key={slide.id}
              className="hero-bg-slide"
              style={{
                backgroundImage: `url(${slide.imageUrl})`,
                opacity: heroSlideIndex === i ? 1 : 0,
              }}
            />
          ))}
        </div>
        <div className="hero-overlay" />
        {/* Decorative pattern */}
        <div style={{ position: 'absolute', right: 0, top: 0, width: '50%', height: '100%', zIndex: 1, opacity: 0.05, backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 30px, white 30px, white 31px)' }} />
        {heroSlides.length > 1 && (
          <>
            <button type="button" className="hero-nav hero-nav--prev" onClick={goHeroPrev} aria-label={t('home.heroPrev')}>
              ‹
            </button>
            <button type="button" className="hero-nav hero-nav--next" onClick={goHeroNext} aria-label={t('home.heroNext')}>
              ›
            </button>
          </>
        )}
        <div className="hero-content">
          <div className="hero-badge">{t('home.newSeason')}</div>
          <h1 dangerouslySetInnerHTML={{ __html: heroSlides[heroSlideIndex]?.titleHtml || '' }} />
          <p>{heroSlides[heroSlideIndex]?.description}</p>
          {(heroSlides[heroSlideIndex]?.buttons || []).length > 0 && (
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              {(heroSlides[heroSlideIndex]?.buttons || []).map((b, idx) => {
                const external = /^https?:\/\//i.test(b.link);
                const outline = idx > 0;
                const className = outline ? 'btn btn-outline btn-lg' : 'btn btn-accent btn-lg';
                const extra = outline
                  ? { color: '#94a3b8', borderColor: 'rgba(148,163,184,0.3)' }
                  : {};
                if (external) {
                  return (
                    <a
                      key={`${b.text}-${idx}`}
                      href={b.link}
                      className={className}
                      style={{ borderRadius: 'var(--radius-full)', padding: outline ? '0.875rem 2rem' : '0.875rem 2.5rem', ...extra }}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {b.text}
                    </a>
                  );
                }
                return (
                  <Link
                    key={`${b.text}-${idx}`}
                    to={b.link || '/products'}
                    className={className}
                    style={{ borderRadius: 'var(--radius-full)', padding: outline ? '0.875rem 2rem' : '0.875rem 2.5rem', ...extra }}
                  >
                    {b.text}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ─── TRUST BANNER ─── */}
      <section className="trust-banner" style={{ marginBottom: '4rem' }}>
        <div className="trust-item"><span>🛡️</span> {t('home.trust.secure')}</div>
        <div className="trust-item"><span>🚚</span> {t('home.trust.fast')}</div>
        <div className="trust-item"><span>💎</span> {t('home.trust.premium')}</div>
        <div className="trust-item"><span>↩️</span> {t('home.trust.easy')}</div>
        <div className="trust-item"><span>📞</span> {t('home.trust.support')}</div>
      </section>

      {/* ─── CATEGORIES QUICK NAV ─── */}
      {categories.length > 0 && (
        <section style={{ marginBottom: '5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <h2 className="section-title">{t('home.categories.title')}</h2>
            <p className="section-subtitle">{t('home.categories.sub')}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem' }}>
            {categories.map(cat => (
              <Link
                key={cat._id}
                to={`/products?category=${cat._id}`}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'stretch',
                  borderRadius: 'var(--radius-lg)', overflow: 'hidden',
                  background: 'white', border: '1px solid var(--border-color)',
                  transition: 'all 0.25s ease', textAlign: 'center',
                  boxShadow: 'var(--shadow-xs)'
                }}
                onMouseOver={e => { e.currentTarget.style.transform='translateY(-4px)'; e.currentTarget.style.boxShadow='var(--shadow-lg)'; e.currentTarget.style.borderColor='var(--accent-color)'; }}
                onMouseOut={e => { e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='var(--shadow-xs)'; e.currentTarget.style.borderColor='var(--border-color)'; }}
              >
                <div style={{ width: '100%', height: '140px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid var(--border-color)', overflow: 'hidden' }}>
                  {cat.image ? (
                    <img 
                      src={getImageUrl(cat.image)} 
                      alt={cat.name} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/200?text=?'; }}
                    />
                  ) : (
                    <div style={{ fontSize: '3rem', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}>⚽</div>
                  )}
                </div>
                <div style={{ padding: '1rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>{cat.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ─── FEATURED PRODUCTS ─── */}
      <section style={{ marginBottom: '5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2.5rem' }}>
          <div>
            <h2 className="section-title">{t('home.featured.title')}</h2>
            <p className="section-subtitle" style={{ marginBottom: 0 }}>{t('home.featured.sub')}</p>
          </div>
          <Link to="/products" style={{ color: 'var(--accent-color)', fontWeight: 600, fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
            {t('home.featured.viewAll')}
          </Link>
        </div>

        {loading ? (
          <div className="loading-spinner" />
        ) : featuredProducts.length === 0 ? (
          <div className="empty-state">
            <h3>{t('home.featured.emptyTitle')}</h3>
            <p>{t('home.featured.emptyDesc')}</p>
          </div>
        ) : (
          <div className="products-grid">
            {featuredProducts.map(product => (
              <Link key={product._id} to={`/products/${product._id}`} style={{ textDecoration: 'none' }}>
                <div 
                  className="card product-card" 
                  style={{ height: '100%', transition: 'all 0.3s' }}
                  onMouseEnter={() => setHoveredProduct(product._id)}
                  onMouseLeave={() => setHoveredProduct(null)}
                >
                  <div className="product-image-placeholder" style={{ height: '200px', position: 'relative' }}>
                    <img
                      src={getImageUrl(hoveredProduct === product._id && product.images?.length > 1 ? product.images[1] : (product.image || (product.images && product.images[0])))}
                      style={{ height: '100%', width: '100%', objectFit: 'contain', padding: '1rem', transition: 'opacity 0.2s ease-in-out' }}
                      alt={product.name}
                    />
                    {product.stock <= 0 && (
                      <div style={{ position: 'absolute', top: '0.75rem', left: '0.75rem', background: '#ef4444', color: 'white', fontSize: '0.7rem', fontWeight: 700, padding: '0.25rem 0.6rem', borderRadius: 'var(--radius-full)' }}>
                        {t('home.outOfStock')}
                      </div>
                    )}
                  </div>
                  <div className="product-card-body">
                    <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>{product.name}</h3>
                    {product.averageRating > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                        {renderStars(product.averageRating)}
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({product.reviewCount})</span>
                      </div>
                    )}
                    <div className="product-price">{formatPriceUSD(product.price)}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ─── WHY US? FEATURES ─── */}
      <section style={{ marginBottom: '5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <h2 className="section-title">{t('home.whyUs.title')}</h2>
          <p className="section-subtitle">{t('home.whyUs.sub')}</p>
        </div>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>🏆</div>
            <h4>{t('home.whyUs.quality.title')}</h4>
            <p>{t('home.whyUs.quality.desc')}</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>🚀</div>
            <h4>{t('home.whyUs.fast.title')}</h4>
            <p>{t('home.whyUs.fast.desc')}</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon" style={{ background: '#fef3c7', color: '#d97706' }}>🔒</div>
            <h4>{t('home.whyUs.secure.title')}</h4>
            <p>{t('home.whyUs.secure.desc')}</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon" style={{ background: '#f3e8ff', color: '#9333ea' }}>💬</div>
            <h4>{t('home.whyUs.support.title')}</h4>
            <p>{t('home.whyUs.support.desc')}</p>
          </div>
        </div>
      </section>

      {/* ─── CTA BANNER ─── */}
      <section style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #334155 100%)',
        borderRadius: 'var(--radius-xl)',
        padding: '4rem 3rem',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
        marginBottom: '2rem'
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 0%, rgba(37,99,235,0.12) 0%, transparent 70%)' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2 style={{ color: 'white', fontSize: '2.25rem', fontWeight: 800, marginBottom: '1rem', letterSpacing: '-0.03em' }}>
            {t('home.cta.title')}
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '1.1rem', marginBottom: '2rem', maxWidth: '500px', margin: '0 auto 2rem' }}>
            {t('home.cta.sub')}
          </p>
          <Link to="/products" className="btn btn-accent btn-lg" style={{ borderRadius: 'var(--radius-full)', padding: '1rem 3rem', fontSize: '1.1rem' }}>
            {t('home.cta.btn')}
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
