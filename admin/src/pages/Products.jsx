import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../api/products';
import { getCategories } from '../api/categories';
import { 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiX, 
  FiImage, 
  FiInfo, 
  FiTag, 
  FiDollarSign,
  FiUpload
} from 'react-icons/fi';

import { formatPriceUSD } from '../utils/formatPrice';

const API_URL = 'http://localhost:5000';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [imagePreviews, setImagePreviews] = useState([]);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '', // Ana kategori (Legacy)
    categories: [], // Çoklu kategori
    images: [],
    existingImages: [],
    sizeStocks: { S: 0, M: 0, L: 0, XL: 0 },
    isActive: true
  });

  const handleCategoryToggle = (catId) => {
    setFormData(prev => {
      const isSelected = prev.categories.includes(catId);
      const newCategories = isSelected
        ? prev.categories.filter(id => id !== catId)
        : [...prev.categories, catId];
      
      return {
        ...prev,
        categories: newCategories,
        // Ana kategoriyi otomatik belirle (ilk seçileni yap veya mevcutsa koru)
        category: newCategories.length > 0 ? newCategories[0] : ''
      };
    });
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([getProducts(), getCategories()]);
      const pData = prodRes.data?.data || prodRes.data || [];
      const cData = catRes.data?.data || catRes.data || [];
      setProducts(pData);
      setCategories(cData);
    } catch (err) {
      console.error('Veriler yüklenemedi:', err);
      showMsg('Veriler yüklenirken hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setFormData(prev => ({ ...prev, images: [...prev.images, ...files] }));
      
      const newPreviews = files.map(file => URL.createObjectURL(file));
      setImagePreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const removeNewImage = (index) => {
    setFormData(prev => {
      const updatedImages = [...prev.images];
      updatedImages.splice(index, 1);
      return { ...prev, images: updatedImages };
    });
    setImagePreviews(prev => {
      const updatedPreviews = [...prev];
      URL.revokeObjectURL(updatedPreviews[index]); // Free memory
      updatedPreviews.splice(index, 1);
      return updatedPreviews;
    });
  };

  const removeExistingImage = (index) => {
    setFormData(prev => {
      const updatedExisting = [...prev.existingImages];
      updatedExisting.splice(index, 1);
      return { ...prev, existingImages: updatedExisting };
    });
  };

  const handleSizeChange = (size, val) => {
    const num = parseInt(val) || 0;
    setFormData(prev => ({
      ...prev,
      sizeStocks: { ...prev.sizeStocks, [size]: num }
    }));
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Explicit Validation
    if (!formData.name) {
      showMsg('Lütfen ürün adını giriniz!', 'error');
      return;
    }
    if (formData.categories.length === 0) {
      showMsg('Lütfen en az bir kategori seçiniz!', 'error');
      return;
    }
    if (!formData.price) {
      showMsg('Lütfen fiyat giriniz (USD).', 'error');
      return;
    }
    if (!editId && formData.images.length === 0) {
      showMsg('Lütfen en az bir ürün görseli ekleyiniz!', 'error');
      return;
    }
    if (editId && formData.images.length === 0 && formData.existingImages.length === 0) {
      showMsg('Lütfen en az bir ürün görseli ekleyiniz!', 'error');
      return;
    }

    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description || '');
    data.append('price', formData.price);
    data.append('category', formData.category); // Legacy
    data.append('categories', JSON.stringify(formData.categories)); // Multi
    data.append('isActive', formData.isActive);
    data.append('sizeStocks', JSON.stringify(formData.sizeStocks));
    data.append('existingImages', JSON.stringify(formData.existingImages));
    
    formData.images.forEach(img => {
      data.append('images', img);
    });

    try {
      if (editId) {
        await updateProduct(editId, data);
        showMsg('Ürün başarıyla güncellendi');
      } else {
        await createProduct(data);
        showMsg('Ürün başarıyla eklendi');
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (err) {
      console.error('Submit error:', err);
      const errorMsg = err.response?.data?.message || 'İşlem başarısız, lütfen alanları kontrol edin.';
      showMsg(errorMsg, 'error');
    }
  };

  const handleEdit = (p) => {
    setEditId(p._id);
    const catId = p.category?._id || p.category;
    const catArray = (p.categories || []).map(c => c._id || c);
    
    setFormData({
      name: p.name || '',
      description: p.description || '',
      price: p.price || '',
      category: catId || '',
      categories: catArray.length > 0 ? catArray : (catId ? [catId] : []),
      images: [],
      existingImages: p.images?.length ? p.images : (p.image ? [p.image] : []),
      sizeStocks: p.sizeStocks || { S: 0, M: 0, L: 0, XL: 0 },
      isActive: p.isActive ?? true
    });
    
    // API_URL fallback
    setImagePreviews([]);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bu ürünü pasife almak istediğine emin misin?')) {
      try {
        await deleteProduct(id);
        showMsg('Ürün pasife alındı');
        fetchData();
      } catch (err) {
        showMsg('İşlem başarısız', 'error');
      }
    }
  };

  const resetForm = () => {
    setEditId(null);
    setFormData({
      name: '',
      description: '',
      price: '',
      category: '',
      categories: [],
      images: [],
      existingImages: [],
      sizeStocks: { S: 0, M: 0, L: 0, XL: 0 },
      isActive: true
    });
    setImagePreviews([]);
  };

  return (
    <div className="animate-fade-in" style={{ padding: '0 1rem 2rem' }}>
      {/* Toast Notification */}
      {message.text && (
        <div style={{
          position: 'fixed', top: '24px', right: '24px', padding: '1.25rem 2.5rem', borderRadius: '12px', zIndex: 110000,
          background: message.type === 'error' ? '#ef4444' : '#10b981', color: 'white',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', fontWeight: 700, fontSize: '0.95rem'
        }}>
          {message.text}
        </div>
      )}

      {/* Header Area */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', marginTop: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.025em' }}>Ürün Envanteri</h1>
          <p style={{ color: '#64748b', fontSize: '1rem' }}>Mağazanızdaki ürünleri buradan yönetin.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setIsModalOpen(true); }} style={{ height: '52px', padding: '0 2rem', borderRadius: '14px', fontSize: '1rem', fontWeight: 700 }}>
          <FiPlus size={20} /> Yeni Ürün Ekle
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '6rem' }}>
           <div style={{ width: '40px', height: '40px', border: '3px solid #f1f5f9', borderTopColor: '#0f172a', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
           <p style={{ marginTop: '1rem', color: '#64748b' }}>Ürünler yükleniyor...</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '16px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Ürün</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Kategori</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Fiyat (USD)</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Durum</th>
                  <th style={{ padding: '1.25rem 1.5rem', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', textAlign: 'right' }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.2s' }}>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <img 
                          src={p.image?.startsWith('http') ? p.image : `${API_URL}${p.image}`} 
                          alt="" 
                          style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover', background: '#f1f5f9' }}
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/44?text=?'; }}
                        />
                        <span style={{ fontWeight: 700, color: '#1e293b' }}>{p.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {(p.categories?.length > 0 ? p.categories : [p.category]).filter(Boolean).map((c, idx) => (
                          <span key={idx} style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 700 }}>
                            {c.name || (categories.find(cat => cat._id === (c._id || c))?.name) || 'Bilinmiyor'}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.5rem', fontWeight: 800 }}>{formatPriceUSD(p.price)}</td>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <span className={`badge ${p.isActive ? 'badge-success' : 'badge-danger'}`} style={{ fontWeight: 700 }}>
                        {p.isActive ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                      <button className="btn btn-outline" style={{ padding: '0.5rem', marginRight: '0.5rem' }} onClick={() => handleEdit(p)}><FiEdit2 size={16} /></button>
                      <button className="btn btn-outline" style={{ padding: '0.5rem', color: '#ef4444' }} onClick={() => handleDelete(p._id)}><FiTrash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* POPUP MODAL */}
      {isModalOpen && createPortal(
        <div 
          className="modal-overlay"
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
            justifyContent: 'flex-start', // Prevent top-clipping when modal is tall
            overflowY: 'auto', // Allow overlay to scroll if modal exceeds viewport
            backdropFilter: 'blur(8px)', 
            padding: '2rem 1rem'
          }}
          onClick={(e) => e.target.className === 'modal-overlay' && setIsModalOpen(false)}
        >
          <div 
            className="card animate-fade-in" 
            style={{ 
              width: '100%', 
              maxWidth: '650px', 
              maxHeight: 'none', // Removed fixed max-height here for better flex behavior
              background: 'white',
              display: 'flex', 
              flexDirection: 'column', 
              padding: 0, 
              borderRadius: '24px', 
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              margin: 'auto 0' // Vertically center within the scrollable overlay
            }}
          >
            {/* Inner container to hold fixed header/footer if needed, but the user wants inner scroll */}
            <div style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '24px' }}>
              {/* Modal Header - Sticky */}
              <div style={{ 
                padding: '1.75rem 2rem', 
                borderBottom: '1px solid #f1f5f9', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                background: 'white',
                position: 'sticky',
                top: 0,
                zIndex: 10
              }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>{editId ? 'Ürün Güncelle' : 'Yeni Ürün Oluştur'}</h2>
                  <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '4px 0 0' }}>Lütfen aşağıdaki bilgileri eksiksiz doldurun.</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)} 
                  type="button"
                  style={{ background: '#f8fafc', border: 'none', cursor: 'pointer', color: '#64748b', width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <FiX size={24} />
                </button>
              </div>

              {/* Modal Body - Scrollable */}
              <div style={{ padding: '2rem', overflowY: 'auto', flex: 1, background: '#fff' }}>
                <form id="prodFormSubmit" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
                  
                  {/* Name */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.9rem', color: '#334155' }}>Ürün Adı *</label>
                    <div style={{ position: 'relative' }}>
                      <FiInfo style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
                      <input 
                        name="name"
                        className="form-input" 
                        value={formData.name} 
                        onChange={handleInputChange}
                        required 
                        placeholder="Örn: Real Madrid 2024/25 Home Jersey"
                        style={{ paddingLeft: '44px', height: '48px', borderRadius: '12px', border: '2px solid #f1f5f9', fontSize: '1rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontWeight: 700, fontSize: '0.9rem', color: '#334155' }}>Kategoriler *</label>
                      <div style={{ 
                        display: 'flex', 
                        flexWrap: 'wrap', 
                        gap: '0.5rem', 
                        padding: '1rem', 
                        border: '2px solid #f1f5f9', 
                        borderRadius: '12px',
                        maxHeight: '150px',
                        overflowY: 'auto'
                      }}>
                        {categories.map(c => (
                          <label key={c._id} style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '0.5rem', 
                            fontSize: '0.85rem',
                            background: formData.categories.includes(c._id) ? '#e0f2fe' : '#f8fafc',
                            padding: '4px 10px',
                            borderRadius: '20px',
                            cursor: 'pointer',
                            border: `1px solid ${formData.categories.includes(c._id) ? '#0369a1' : '#e2e8f0'}`,
                            transition: 'all 0.2s'
                          }}>
                            <input 
                              type="checkbox" 
                              checked={formData.categories.includes(c._id)}
                              onChange={() => handleCategoryToggle(c._id)}
                              style={{ display: 'none' }}
                            />
                            {c.name}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontWeight: 700, fontSize: '0.9rem', color: '#334155' }}>Fiyat (USD) *</label>
                      <div style={{ position: 'relative' }}>
                        <FiDollarSign style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
                        <input 
                          name="price"
                          type="number"
                          className="form-input" 
                          value={formData.price} 
                          onChange={handleInputChange}
                          required 
                          placeholder="99.99"
                          min="0"
                          step="0.01"
                          style={{ paddingLeft: '44px', height: '48px', borderRadius: '12px', border: '2px solid #f1f5f9', fontSize: '1rem' }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.9rem', color: '#334155' }}>Açıklama *</label>
                    <textarea 
                      name="description"
                      className="form-input" 
                      rows="3" 
                      value={formData.description} 
                      onChange={handleInputChange}
                      placeholder="Ürün materyali, özellikleri vb..."
                      required
                      style={{ padding: '14px', borderRadius: '12px', border: '2px solid #f1f5f9', fontSize: '1rem', resize: 'none' }}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.9rem', color: '#334155' }}>Ürün Görseli {!editId && '*'}</label>
                    <div style={{ 
                      border: '2px dashed #e2e8f0', borderRadius: '16px', padding: '1.5rem', 
                      textAlign: 'center', background: '#f8fafc', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem'
                    }}>
                      
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
                        {/* Mevcut Görseller */}
                        {formData.existingImages.map((img, i) => (
                          <div key={`exist-${i}`} style={{ position: 'relative' }}>
                            <img src={img.startsWith('http') ? img : `${API_URL}${img}`} style={{ width: '100px', height: '100px', borderRadius: '12px', objectFit: 'cover', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} alt={`Mevcut ${i+1}`} />
                            <button type="button" onClick={() => removeExistingImage(i)} style={{ position: 'absolute', top: '-10px', right: '-10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
                              <FiX size={14} />
                            </button>
                          </div>
                        ))}
                        
                        {/* Yeni Yüklenen Görseller */}
                        {imagePreviews.map((img, i) => (
                          <div key={`new-${i}`} style={{ position: 'relative' }}>
                            <img src={img} style={{ width: '100px', height: '100px', borderRadius: '12px', objectFit: 'cover', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '2px solid #10b981' }} alt={`Yeni ${i+1}`} />
                            <button type="button" onClick={() => removeNewImage(i)} style={{ position: 'absolute', top: '-10px', right: '-10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
                              <FiX size={14} />
                            </button>
                          </div>
                        ))}
                      </div>

                      {formData.existingImages.length === 0 && imagePreviews.length === 0 && (
                        <FiImage size={48} color="#cbd5e1" />
                      )}

                      <input type="file" id="imgUpModal" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFileChange} />
                      <label htmlFor="imgUpModal" style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '0.75rem 1.5rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 700, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <FiUpload size={16} /> {formData.existingImages.length > 0 || imagePreviews.length > 0 ? 'Daha Fazla Görsel Ekle' : 'Görsel Seç'}
                      </label>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.9rem', color: '#334155' }}>Beden Stokları</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
                      {['S', 'M', 'L', 'XL'].map(size => (
                        <div key={size} style={{ background: '#f8fafc', padding: '1rem', borderRadius: '14px', border: '1px solid #f1f5f9', textAlign: 'center' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', display: 'block', marginBottom: '0.5rem' }}>{size}</span>
                          <input 
                            type="number"
                            value={formData.sizeStocks[size]}
                            onChange={(e) => handleSizeChange(size, e.target.value)}
                            min="0"
                            style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'center', fontSize: '1.25rem', fontWeight: 800, outline: 'none', color: '#0f172a' }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem', background: '#f8fafc', borderRadius: '16px', border: '1px solid #f1f5f9' }}>
                     <div style={{ position: 'relative', width: '44px', height: '24px' }}>
                       <input 
                         type="checkbox" 
                         name="isActive" 
                         checked={formData.isActive} 
                         onChange={handleInputChange} 
                         style={{ opacity: 0, width: '100%', height: '100%', cursor: 'pointer', position: 'absolute', zIndex: 2 }} 
                       />
                       <div style={{ width: '100%', height: '100%', background: formData.isActive ? '#10b981' : '#cbd5e1', borderRadius: '20px', transition: '0.3s' }} />
                       <div style={{ position: 'absolute', width: '18px', height: '18px', background: 'white', borderRadius: '50%', top: '3px', left: formData.isActive ? '23px' : '3px', transition: '0.3s' }} />
                     </div>
                     <div>
                       <span style={{ display: 'block', fontWeight: 700, color: '#1e293b', fontSize: '0.9rem' }}>Satışa Açık</span>
                       <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Ürün web sitesinde listelenir.</span>
                     </div>
                  </div>
                </form>
              </div>

              {/* Modal Footer - Sticky */}
              <div style={{ 
                padding: '1.5rem 2rem', 
                borderTop: '1px solid #f1f5f9', 
                display: 'flex', 
                gap: '1.25rem', 
                background: 'white',
                position: 'sticky',
                bottom: 0,
                zIndex: 10
              }}>
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  style={{ flex: 1, height: '54px', borderRadius: '14px', background: '#f1f5f9', border: 'none', color: '#475569', fontWeight: 700, cursor: 'pointer' }}
                >
                  Vazgeç
                </button>
                <button 
                  type="submit" 
                  form="prodFormSubmit" 
                  style={{ flex: 2, height: '54px', borderRadius: '14px', background: '#0f172a', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '1rem' }}
                >
                  {editId ? 'Güncellemeleri Kaydet' : 'Ürünü Kaydet'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .badge-success { background: #dcfce7; color: #166534; }
        .badge-danger { background: #fee2e2; color: #991b1b; }
      `}</style>
    </div>
  );
};

export default Products;
