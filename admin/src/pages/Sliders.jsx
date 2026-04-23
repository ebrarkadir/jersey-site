import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getSliders, createSlider, updateSlider, deleteSlider } from '../api/sliders';
import { FiPlus, FiEdit2, FiTrash2, FiX } from 'react-icons/fi';

const API_ORIGIN = 'http://localhost:5000';

const resolveImg = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
};

const sectionStyle = {
  marginBottom: '1.25rem',
  paddingBottom: '1.25rem',
  borderBottom: '1px solid var(--border)',
};

const sectionTitleStyle = {
  fontSize: '0.7rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--text-muted)',
  marginBottom: '0.75rem',
};

const emptyForm = {
  titleTr: '',
  titleEn: '',
  subtitleTr: '',
  subtitleEn: '',
  buttonTextTr: '',
  buttonTextEn: '',
  buttonLink: '',
  order: 0,
  isActive: true,
};

const Sliders = () => {
  const [sliders, setSliders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const fetchSliders = async () => {
    try {
      setLoading(true);
      const res = await getSliders();
      setSliders(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Sliderlar yüklenemedi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSliders();
  }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ ...emptyForm, order: sliders.length });
    setImageFile(null);
    setImagePreview(null);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditId(s._id);
    setForm({
      titleTr: s.titleTr || '',
      titleEn: s.titleEn || '',
      subtitleTr: s.subtitleTr || '',
      subtitleEn: s.subtitleEn || '',
      buttonTextTr: s.buttonTextTr || '',
      buttonTextEn: s.buttonTextEn || '',
      buttonLink: s.buttonLink || '',
      order: s.order ?? 0,
      isActive: s.isActive !== false,
    });
    setImageFile(null);
    setImagePreview(s.image ? resolveImg(s.image) : null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditId(null);
    setImageFile(null);
    setImagePreview(null);
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('titleTr', form.titleTr);
      fd.append('titleEn', form.titleEn);
      fd.append('subtitleTr', form.subtitleTr || '');
      fd.append('subtitleEn', form.subtitleEn || '');
      fd.append('buttonTextTr', form.buttonTextTr || '');
      fd.append('buttonTextEn', form.buttonTextEn || '');
      fd.append('buttonLink', form.buttonLink || '');
      fd.append('order', String(Number(form.order) || 0));
      fd.append('isActive', form.isActive ? 'true' : 'false');
      if (imageFile) fd.append('image', imageFile);

      if (editId) {
        await updateSlider(editId, fd);
      } else {
        if (!imageFile) {
          alert('Yeni slide için görsel yükleyin');
          return;
        }
        await createSlider(fd);
      }
      closeModal();
      fetchSliders();
    } catch (err) {
      const msg = err.response?.data?.errors?.join?.(', ') || err.response?.data?.message || 'İşlem başarısız';
      alert(msg);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Bu slide silinsin mi? Görsel dosyası da kaldırılır.')) return;
    try {
      await deleteSlider(id);
      fetchSliders();
    } catch (err) {
      alert('Silme başarısız');
    }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>Hero Slider</h1>
          <p style={{ color: 'var(--text-muted)' }}>Ana sayfa hero alanı — Türkçe ve İngilizce içerik</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <FiPlus /> Yeni slide
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          Yükleniyor...
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'var(--background)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Görsel</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>İçerik</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Sıra</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Durum</th>
                <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {sliders.map((s) => (
                <tr key={s._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    {s.image ? (
                      <img
                        src={resolveImg(s.image)}
                        alt=""
                        style={{ width: '72px', height: '44px', borderRadius: '6px', objectFit: 'cover' }}
                        onError={(e) => {
                          e.target.style.opacity = 0.3;
                        }}
                      />
                    ) : (
                      <div style={{ width: '72px', height: '44px', borderRadius: '6px', background: 'var(--background)' }} />
                    )}
                  </td>
                  <td style={{ padding: '1rem 1.5rem', fontWeight: 500, maxWidth: '320px' }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <span style={{ color: 'var(--text-primary)' }}>TR:</span> {s.titleTr || '—'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <span style={{ fontWeight: 600 }}>EN:</span> {s.titleEn || '—'}
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>{s.order}</td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <span className={`badge ${s.isActive ? 'badge-success' : 'badge-danger'}`}>{s.isActive ? 'Aktif' : 'Pasif'}</span>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-outline" style={{ padding: '0.5rem' }} onClick={() => openEdit(s)}>
                        <FiEdit2 size={16} />
                      </button>
                      <button type="button" className="btn btn-outline" style={{ padding: '0.5rem', color: 'var(--danger)' }} onClick={() => onDelete(s._id)}>
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {sliders.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    Henüz slide yok. “Yeni slide” ile ekleyin.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.5)',
              zIndex: 100000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(4px)',
            }}
          >
            <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '580px', margin: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{editId ? 'Slide düzenle' : 'Yeni slide'}</h2>
                <button type="button" onClick={closeModal} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <FiX size={24} />
                </button>
              </div>
              <form onSubmit={submit}>
                <div className="form-group">
                  <label className="form-label">Hero görseli {!editId && '*'}</label>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {imagePreview && (
                      <img src={imagePreview} alt="" style={{ width: '120px', height: '72px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border)' }} />
                    )}
                    <input type="file" accept="image/jpeg,image/jpg,image/png" onChange={onFile} className="form-input" style={{ padding: '0.5rem' }} />
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>JPG, JPEG veya PNG. Düzenlerken boş bırakırsanız mevcut görsel kalır.</p>
                </div>

                <div style={sectionStyle}>
                  <div style={sectionTitleStyle}>Türkçe içerik</div>
                  <div className="form-group">
                    <label className="form-label">Türkçe başlık *</label>
                    <input
                      className="form-input"
                      value={form.titleTr}
                      onChange={(e) => setForm({ ...form, titleTr: e.target.value })}
                      required
                      placeholder="Satır kırımı için &lt;br/&gt; kullanabilirsiniz"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Türkçe açıklama</label>
                    <textarea className="form-input" rows={3} value={form.subtitleTr} onChange={(e) => setForm({ ...form, subtitleTr: e.target.value })} placeholder="Alt metin" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Türkçe buton metni (opsiyonel)</label>
                    <input
                      className="form-input"
                      value={form.buttonTextTr}
                      onChange={(e) => setForm({ ...form, buttonTextTr: e.target.value })}
                      placeholder="CTA göstermek için hem metin hem ortak link gerekir"
                    />
                  </div>
                </div>

                <div style={sectionStyle}>
                  <div style={sectionTitleStyle}>English content</div>
                  <div className="form-group">
                    <label className="form-label">English title *</label>
                    <input className="form-input" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} required placeholder="Use &lt;br/&gt; for line breaks" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">English description</label>
                    <textarea className="form-input" rows={3} value={form.subtitleEn} onChange={(e) => setForm({ ...form, subtitleEn: e.target.value })} placeholder="Subtitle" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">English button text (optional)</label>
                    <input
                      className="form-input"
                      value={form.buttonTextEn}
                      onChange={(e) => setForm({ ...form, buttonTextEn: e.target.value })}
                      placeholder="Needs shared button link below to show on site"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Buton linki (ortak, opsiyonel)</label>
                  <input
                    className="form-input"
                    value={form.buttonLink}
                    onChange={(e) => setForm({ ...form, buttonLink: e.target.value })}
                    placeholder="/products veya https://... — dil bazlı buton metni doluysa kullanılır"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sıra</label>
                  <input className="form-input" type="number" min={0} value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Durum</label>
                  <select className="form-input" value={form.isActive ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })}>
                    <option value="true">Aktif</option>
                    <option value="false">Pasif</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-outline" onClick={closeModal}>
                    İptal
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Kaydet
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default Sliders;
