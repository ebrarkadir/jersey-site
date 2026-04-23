import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../api/categories';
import { FiPlus, FiEdit2, FiTrash2, FiX, FiCheck } from 'react-icons/fi';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', isActive: true });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await getCategories();
      setCategories(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Kategoriler yüklenemedi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('description', formData.description || '');
      data.append('isActive', formData.isActive);
      if (imageFile) {
        data.append('image', imageFile);
      }

      if (editId) {
        await updateCategory(editId, data);
      } else {
        await createCategory(data);
      }
      setIsModalOpen(false);
      setEditId(null);
      setFormData({ name: '', description: '', isActive: true });
      setImageFile(null);
      setImagePreview(null);
      fetchCategories();
    } catch (err) {
      alert('İşlem başarısız');
    }
  };

  const handleEdit = (cat) => {
    setEditId(cat._id);
    setFormData({ name: cat.name, description: cat.description || '', isActive: cat.isActive ?? true });
    setImageFile(null);
    setImagePreview(cat.image ? (cat.image.startsWith('http') ? cat.image : `http://localhost:5000${cat.image}`) : null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditId(null);
    setFormData({ name: '', description: '', isActive: true });
    setImageFile(null);
    setImagePreview(null);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bu kategoriyi silmek veya pasife almak istediğine emin misin?')) {
      try {
        await deleteCategory(id);
        fetchCategories();
      } catch (err) {
        alert('Silme işlemi başarısız');
      }
    }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>Kategoriler</h1>
          <p style={{ color: 'var(--text-muted)' }}>Ürün kategorilerini yönetin ve düzenleyin</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditId(null); setFormData({ name: '', description: '', isActive: true }); setImageFile(null); setImagePreview(null); setIsModalOpen(true); }}>
          <FiPlus /> Yeni Ekle
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>Yükleniyor...</div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'var(--background)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Görsel</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Kategori Adı</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Açıklama</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Durum</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    {cat.image ? (
                      <img 
                        src={cat.image.startsWith('http') ? cat.image : `http://localhost:5000${cat.image}`} 
                        alt={cat.name} 
                        style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'cover' }} 
                        onError={(e) => { e.target.src = 'https://via.placeholder.com/40?text=?'; }}
                      />
                    ) : (
                      <div style={{ width: '40px', height: '40px', borderRadius: '4px', background: 'var(--background)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '1.2rem' }}>⚽</div>
                    )}
                  </td>
                  <td style={{ padding: '1rem 1.5rem', fontWeight: 500 }}>{cat.name}</td>
                  <td style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cat.description || '-'}
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <span className={`badge ${cat.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {cat.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button className="btn btn-outline" style={{ padding: '0.5rem' }} onClick={() => handleEdit(cat)}>
                        <FiEdit2 size={16} />
                      </button>
                      <button className="btn btn-outline" style={{ padding: '0.5rem', color: 'var(--danger)' }} onClick={() => handleDelete(cat._id)}>
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Kategori bulunamadı.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', 
          zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)'
        }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', margin: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{editId ? 'Kategoriyi Düzenle' : 'Yeni Kategori Ekle'}</h2>
              <button onClick={closeModal} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <FiX size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Kategori Görseli</label>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  {imagePreview && (
                    <img src={imagePreview} style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border)' }} alt="Preview" />
                  )}
                  <input type="file" accept="image/*" onChange={handleFileChange} className="form-input" style={{ padding: '0.5rem' }} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Kategori Adı</label>
                <input 
                  className="form-input" 
                  value={formData.name} 
                  onChange={e => setFormData({ ...formData, name: e.target.value })} 
                  required 
                  placeholder="Kategori adını girin (Örn: Ev Sahibi Forması)"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Açıklama</label>
                <textarea 
                  className="form-input" 
                  rows="3" 
                  value={formData.description} 
                  onChange={e => setFormData({ ...formData, description: e.target.value })} 
                  placeholder="Kategori hakkında kısa bilgi..."
                />
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>Aktif mi?</label>
                <input 
                  type="checkbox" 
                  checked={formData.isActive} 
                  onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                  style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--primary)' }}
                />
              </div>
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={closeModal}>İptal</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>{editId ? 'Güncelle' : 'Kaydet'}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Categories;
