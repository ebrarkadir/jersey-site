import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getProductById } from '../api/products';
import { addToCart } from '../api/cart';
import { getProductReviews, createReview, updateReview } from '../api/reviews';
import { AuthContext } from '../context/AuthContext';
import { getImageUrl } from '../utils/imageUtils';
import { formatPriceUSD } from '../utils/formatPrice';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

const SIZES = ['S', 'M', 'L', 'XL'];

const ProductDetail = () => {
  const { user } = useContext(AuthContext);
  const { t } = useLanguage();
  const { toast } = useToast();
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [mainImage, setMainImage] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ averageRating: 0, reviewCount: 0 });
  const [userReview, setUserReview] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [isEditingReview, setIsEditingReview] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(true);


  const navigate = useNavigate();

  const loadReviews = async () => {
    try {
      setReviewsLoading(true);
      const res = await getProductReviews(id, 1, 50);
      setReviews(res.data || []);
      setReviewStats({ averageRating: res.averageRating || 0, reviewCount: res.reviewCount || 0 });
      if (user) {
        const myReview = (res.data || []).find(r => r.user?._id === user._id || r.user === user._id);
        if (myReview) {
          setUserReview(myReview);
          setReviewForm({ rating: myReview.rating, comment: myReview.comment });
        }
      }
    } catch (error) {
      console.error('Yorumlar yüklenemedi', error);
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await getProductById(id);
        const p = res.data || res;
        setProduct(p);
        
        let initialImage = p.image;
        if (p.images && p.images.length > 0) {
          initialImage = p.images[0];
        }
        setMainImage(initialImage);
      } catch (error) {
        console.error('Ürün yüklenemedi', error);
      }
    };
    fetchProduct();
    loadReviews();
  }, [id, user]);

  const handlePrevImage = (e) => {
    e.preventDefault();
    if (!product?.images || product.images.length <= 1) return;
    const currentIndex = product.images.indexOf(mainImage);
    const newIndex = currentIndex <= 0 ? product.images.length - 1 : currentIndex - 1;
    setMainImage(product.images[newIndex]);
  };

  const handleNextImage = (e) => {
    e.preventDefault();
    if (!product?.images || product.images.length <= 1) return;
    const currentIndex = product.images.indexOf(mainImage);
    const newIndex = currentIndex === -1 || currentIndex >= product.images.length - 1 ? 0 : currentIndex + 1;
    setMainImage(product.images[newIndex]);
  };

  const handleAddToCart = async () => {
    if (!user) { navigate('/login'); return; }
    if (!selectedSize) { toast.warning(t('product.selectSizeAlert')); return; }
    try {
      setAddingToCart(true);
      await addToCart(product._id, 1, selectedSize);
      toast.success(t('product.cartSuccess'));
      if (window.__refreshCartBadge) window.__refreshCartBadge();
    } catch (error) {
      toast.error(error.response?.data?.message || t('product.errorAdd'));
    } finally {
      setAddingToCart(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.comment.trim()) { toast.warning(t('product.commentRequire')); return; }
    try {
      setSubmittingReview(true);
      if (userReview && isEditingReview) {
        await updateReview(id, reviewForm);
        toast.success(t('product.updateBtn') + ' ✓');
      } else {
        await createReview(id, reviewForm);
        toast.success(t('product.submitBtn') + ' ✓');
      }
      setIsEditingReview(false);
      loadReviews();
      const res = await getProductById(id);
      setProduct(res.data || res);
    } catch (error) {
      toast.error(error.response?.data?.message || t('product.commentError'));
    } finally {
      setSubmittingReview(false);
    }
  };

  const renderStars = (rating, size = '1.1rem') =>
    Array.from({ length: 5 }).map((_, i) => (
      <span key={i} style={{ color: i < Math.round(rating) ? '#fbbf24' : '#e2e8f0', fontSize: size }}>★</span>
    ));

  if (!product) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="loading-spinner" />
    </div>
  );

  const avgRating = reviewStats.averageRating || product.averageRating || 0;
  const revCount = reviewStats.reviewCount || product.reviewCount || 0;

  return (
    <div>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        <Link to="/" style={{ color: 'var(--text-muted)' }}>{t('product.home')}</Link>
        <span>›</span>
        <Link to="/products" style={{ color: 'var(--text-muted)' }}>{t('product.products')}</Link>
        <span>›</span>
        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{product.name}</span>
      </div>

      {/* ─── Product Top Area ─── */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem', alignItems: 'start', padding: '2.5rem', marginBottom: '2.5rem' }}>
        {/* Image */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            minHeight: '420px', position: 'relative',
            overflow: 'hidden'
          }}>
            <img src={getImageUrl(mainImage)}
              style={{ maxWidth: '100%', maxHeight: '380px', objectFit: 'contain' }} alt={product.name} />
            {product.stock <= 0 && (
              <div style={{ position: 'absolute', top: '1rem', left: '1rem', background: '#ef4444', color: 'white', fontSize: '0.8rem', fontWeight: 700, padding: '0.35rem 0.75rem', borderRadius: 'var(--radius-full)' }}>{t('product.outOfStock')}</div>
            )}

            {product.images && product.images.length > 1 && (
              <>
                <button 
                  onClick={handlePrevImage}
                  style={{
                    position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)',
                    width: '40px', height: '40px', borderRadius: '50%',
                    background: 'white', border: '1px solid var(--border-color)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    color: 'var(--text-primary)', zIndex: 10
                  }}
                  aria-label={t('product.prevImage')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                </button>
                <button 
                  onClick={handleNextImage}
                  style={{
                    position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)',
                    width: '40px', height: '40px', borderRadius: '50%',
                    background: 'white', border: '1px solid var(--border-color)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    color: 'var(--text-primary)', zIndex: 10
                  }}
                  aria-label={t('product.nextImage')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </button>
              </>
            )}
          </div>
          
          {product.images && product.images.length > 1 && (
            <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setMainImage(img)}
                  style={{
                    width: '80px', height: '80px', flexShrink: 0,
                    borderRadius: 'var(--radius-sm)',
                    border: mainImage === img ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                    background: '#f8fafc',
                    padding: '0.5rem',
                    transition: 'all 0.2s',
                    cursor: 'pointer'
                  }}
                >
                  <img src={getImageUrl(img)} alt={`Thumbnail ${idx}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
            {(product.categories?.length > 0 ? product.categories : [product.category]).filter(Boolean).map((cat, idx) => (
              <span key={idx} style={{ display: 'inline-block', background: 'var(--accent-subtle)', color: 'var(--accent-color)', padding: '0.3rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.8rem', fontWeight: 600 }}>
                {cat.name}
              </span>
            ))}
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.15, marginBottom: '1rem', letterSpacing: '-0.03em' }}>{product.name}</h1>

          {/* Rating */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '0.125rem' }}>{renderStars(avgRating, '1.15rem')}</div>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              {avgRating.toFixed(1)} ({revCount} {t('product.reviews')})
            </span>
          </div>

          {/* Price */}
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--accent-color)', marginBottom: '1.5rem', letterSpacing: '-0.02em' }}>
            {formatPriceUSD(product.price)}
          </div>

          {/* Description */}
          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: '1.7' }}>
            {product.description || t('product.noDesc')}
          </p>

          {/* Divider */}
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginBottom: '1.5rem' }}>
            <h4 style={{ fontSize: '0.95rem', marginBottom: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {t('product.selectSize')} <span style={{ color: 'var(--danger-color)', fontSize: '0.8rem' }}>*</span>
            </h4>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {SIZES.map(s => {
                const isAvailable = product.sizeStocks && product.sizeStocks[s] > 0;
                const isSelected = selectedSize === s;
                return (
                  <button
                    key={s}
                    disabled={!isAvailable}
                    onClick={() => isAvailable && setSelectedSize(s)}
                    style={{
                      width: '56px', height: '56px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1rem', fontWeight: 700,
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${isSelected ? 'var(--accent-color)' : isAvailable ? 'var(--border-color)' : '#f1f5f9'}`,
                      backgroundColor: !isAvailable ? '#f8fafc' : isSelected ? 'var(--accent-color)' : 'white',
                      color: !isAvailable ? '#cbd5e1' : isSelected ? '#fff' : 'var(--text-primary)',
                      cursor: !isAvailable ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s',
                      textDecoration: !isAvailable ? 'line-through' : 'none'
                    }}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            {selectedSize && (
              <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--success-color)', fontWeight: 500 }}>
                ✓ {selectedSize} {t('product.sizeSelected')} — {t('product.stockItems').replace('{count}', product.sizeStocks?.[selectedSize] || 0)}
              </p>
            )}
          </div>

          {/* Add to Cart */}
          <button
            onClick={handleAddToCart}
            className="btn btn-accent btn-lg"
            style={{ width: '100%', padding: '1rem', fontSize: '1.05rem', borderRadius: 'var(--radius-lg)', opacity: product.stock > 0 ? 1 : 0.5 }}
            disabled={product.stock <= 0 || addingToCart}
          >
            {addingToCart ? <Spinner /> : product.stock > 0 ? t('product.addToCartBtn') : t('product.outOfStockBtn')}
          </button>

          {/* Trust mini */}
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
            {[{ icon: '🚚', text: t('product.trust1').replace('🚚 ', '') }, { icon: '↩️', text: t('product.trust2').replace('↩️ ', '') }, { icon: '🛡️', text: t('product.trust3').replace('🛡️ ', '') }].map((tIcon, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <span>{tIcon.icon}</span><span>{tIcon.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Reviews Section ─── */}
      <div className="card" style={{ padding: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border-color)' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>{t('product.reviewSection')}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {renderStars(avgRating, '1.1rem')}
            <span style={{ fontWeight: 700 }}>{avgRating.toFixed(1)}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>({revCount})</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2.5rem' }}>
          {/* Review List */}
          <div>
            {reviewsLoading ? (
              <div className="loading-spinner" />
            ) : reviews.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>💬</div>
                <p>{t('product.emptyReviews')}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {reviews.map(review => (
                  <div key={review._id} style={{ paddingBottom: '1.25rem', borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                          width: '36px', height: '36px', borderRadius: '50%',
                          background: 'var(--accent-subtle)', color: 'var(--accent-color)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 700, fontSize: '0.85rem'
                        }}>
                          {(review.user?.name || 'A').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{review.user?.name || t('product.hiddenUser')}</span>
                          <div style={{ display: 'flex', gap: '0.125rem', marginTop: '0.125rem' }}>{renderStars(review.rating, '0.85rem')}</div>
                        </div>
                      </div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {new Date(review.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', margin: '0.5rem 0 0 2.8rem', fontSize: '0.95rem' }}>
                      {review.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Review Form */}
          <div style={{ background: 'var(--bg-color)', padding: '1.75rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', height: 'fit-content', position: 'sticky', top: '6rem' }}>
            {!user ? (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>🔐</div>
                <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{t('product.requireLogin')}</p>
                <Link to="/login" className="btn btn-accent" style={{ width: '100%' }}>{t('product.loginBtn')}</Link>
              </div>
            ) : (userReview && !isEditingReview) ? (
              <div>
                <h4 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>{t('product.yourReview')}</h4>
                <div style={{ marginBottom: '0.5rem' }}>{renderStars(userReview.rating)}</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.95rem' }}>{userReview.comment}</p>
                <button onClick={() => setIsEditingReview(true)} className="btn btn-outline" style={{ width: '100%' }}>{t('product.editReview')}</button>
              </div>
            ) : (
              <form onSubmit={submitReview}>
                <h4 style={{ fontSize: '1.05rem', marginBottom: '1.25rem' }}>{userReview ? t('product.updateReviewTitle') : t('product.writeReview')}</h4>
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>{t('product.ratingLabel')}</label>
                  <div style={{ display: 'flex', gap: '0.25rem', fontSize: '1.75rem' }}>
                    {[1,2,3,4,5].map(num => (
                      <span key={num} onClick={() => setReviewForm({...reviewForm, rating: num})}
                        style={{ cursor: 'pointer', color: num <= reviewForm.rating ? '#fbbf24' : '#e2e8f0', transition: 'transform 0.1s' }}
                        onMouseOver={e => e.target.style.transform = 'scale(1.2)'}
                        onMouseOut={e => e.target.style.transform = 'scale(1)'}>
                        ★
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>{t('product.commentLabel')}</label>
                  <textarea rows="4" className="form-control" style={{ resize: 'vertical' }}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({...reviewForm, comment: e.target.value})}
                    placeholder={t('product.commentPlaceholder')} />
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button type="submit" className="btn btn-accent" style={{ flex: 1 }} disabled={submittingReview}>
                    {submittingReview ? <Spinner /> : userReview ? t('product.updateBtn') : t('product.submitBtn')}
                  </button>
                  {userReview && isEditingReview && (
                    <button type="button" onClick={() => setIsEditingReview(false)} className="btn btn-outline" style={{ flex: 1 }}>{t('product.cancelBtn')}</button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
