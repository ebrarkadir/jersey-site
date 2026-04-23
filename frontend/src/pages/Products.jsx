import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/products';
import { getCategories } from '../api/categories';
import { getImageUrl } from '../utils/imageUtils';
import { formatPriceUSD } from '../utils/formatPrice';
import { useLanguage } from '../context/LanguageContext';

const Products = () => {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [hoveredProduct, setHoveredProduct] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const fetchInitData = async () => {
      setLoading(true);
      try {
        const [catRes, prodRes] = await Promise.all([
          getCategories(),
          getProducts({ category: activeCategory, search: debouncedSearch, inStock: inStockOnly })
        ]);
        setCategories(catRes.data || []);
        setProducts(prodRes.data || prodRes || []);
      } catch (error) {
        console.error('Veriler yüklenemedi', error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitData();
  }, [activeCategory, debouncedSearch, inStockOnly]);

  const renderStars = (rating) =>
    Array.from({ length: 5 }).map((_, i) => (
      <span key={i} style={{ color: i < Math.round(rating) ? '#fbbf24' : '#e2e8f0', fontSize: '0.8rem' }}>★</span>
    ));

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title" style={{ marginBottom: '0.25rem' }}>
          {activeCategory === '' ? t('products.allProducts') : categories.find(c => c._id === activeCategory)?.name || t('products.allProducts')}
        </h1>
        <p className="section-subtitle" style={{ marginBottom: 0 }}>
          {products.length} {t('products.listed')}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
        {/* ─── Sidebar ─── */}
        <aside style={{ width: '260px', flexShrink: 0, position: 'sticky', top: '6rem' }}>
          {/* Search */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '1rem' }}>🔍</span>
              <input
                type="text"
                placeholder={t('products.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%', padding: '0.75rem 1rem 0.75rem 2.75rem',
                  borderRadius: 'var(--radius-lg)', border: '1.5px solid var(--border-color)',
                  outline: 'none', fontSize: '0.9rem', background: 'white',
                  transition: 'all 0.2s'
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent-color)'}
                onBlur={e => e.target.style.borderColor = 'var(--border-color)'}
              />
            </div>
          </div>

          {/* Filters Card */}
          <div className="card" style={{ padding: '1.5rem', marginBottom: '1.25rem' }}>
            <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '1rem', fontWeight: 600 }}>{t('products.filtersTitle')}</h4>
            <label style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer',
              padding: '0.625rem 0.75rem', borderRadius: 'var(--radius-md)',
              background: inStockOnly ? 'var(--accent-subtle)' : 'transparent',
              border: `1px solid ${inStockOnly ? 'var(--accent-color)' : 'var(--border-color)'}`,
              transition: 'all 0.2s'
            }}>
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)}
                style={{ width: '1.1rem', height: '1.1rem', accentColor: 'var(--accent-color)' }} />
              <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{t('products.filtersInStock')}</span>
            </label>
          </div>

          {/* Categories Card */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '1rem', fontWeight: 600 }}>{t('products.categoriesTitle')}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <button
                onClick={() => setActiveCategory('')}
                style={{
                  width: '100%', textAlign: 'left', padding: '0.6rem 0.875rem',
                  borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer',
                  backgroundColor: activeCategory === '' ? 'var(--accent-color)' : 'transparent',
                  color: activeCategory === '' ? '#fff' : 'var(--text-primary)',
                  fontWeight: activeCategory === '' ? '600' : '400',
                  fontSize: '0.9rem', transition: 'all 0.15s'
                }}
              >
                {t('products.allProducts')}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  onClick={() => setActiveCategory(cat._id)}
                  style={{
                    width: '100%', textAlign: 'left', padding: '0.6rem 0.875rem',
                    borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer',
                    backgroundColor: activeCategory === cat._id ? 'var(--accent-color)' : 'transparent',
                    color: activeCategory === cat._id ? '#fff' : 'var(--text-primary)',
                    fontWeight: activeCategory === cat._id ? '600' : '400',
                    fontSize: '0.9rem', transition: 'all 0.15s'
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ─── Product Grid ─── */}
        <main style={{ flex: 1, minWidth: 0 }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
              <div className="loading-spinner" />
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
              <h3>{t('products.notFoundTitle')}</h3>
              <p>{t('products.notFoundDesc')}</p>
              <button onClick={() => { setActiveCategory(''); setSearchQuery(''); setInStockOnly(false); }} className="btn btn-outline">
                {t('products.clearFilters')}
              </button>
            </div>
          ) : (
            <div className="products-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
              {products.map(product => (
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
                        style={{ height: '100%', width: '100%', objectFit: 'contain', padding: '0.75rem', transition: 'opacity 0.2s ease-in-out' }} 
                        alt={product.name} 
                      />
                      {product.stock <= 0 && (
                        <div style={{ position: 'absolute', top: '0.75rem', left: '0.75rem', background: '#ef4444', color: 'white', fontSize: '0.7rem', fontWeight: 700, padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-full)' }}>
                          {t('products.outOfStock')}
                        </div>
                      )}
                    </div>
                    <div className="product-card-body">
                      <h3>{product.name}</h3>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '0.75rem' }}>
                        {(product.categories?.length > 0 ? product.categories : [product.category]).filter(Boolean).map((cat, idx) => (
                          <span key={idx} style={{ background: 'var(--accent-subtle)', color: 'var(--accent-color)', fontSize: '0.7rem', fontWeight: 700, padding: '0.2rem 0.6rem', borderRadius: 'var(--radius-sm)' }}>
                            {cat.name}
                          </span>
                        ))}
                      </div>
                      {product.averageRating > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                          {renderStars(product.averageRating)}
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>({product.reviewCount})</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                        <span className="product-price" style={{ margin: 0 }}>{formatPriceUSD(product.price)}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Products;
