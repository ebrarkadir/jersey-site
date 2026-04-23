import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

const Register = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(name, email, password);
      toast.success(t('auth.registerBtn') + ' ✓');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || t('auth.registerError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ paddingTop: '2rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🏟️</div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.03em' }}>{t('auth.registerTitle')}</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{t('auth.registerDesc')}</p>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t('auth.nameLabel')}</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder={t('auth.namePlaceholder')} required />
          </div>
          <div className="form-group">
            <label>{t('auth.emailLabel')}</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} required />
          </div>
          <div className="form-group">
            <label>{t('auth.passwordLabel')}</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={t('auth.passwordPlaceholderRegister')} required />
          </div>
          <button type="submit" className="btn btn-accent btn-lg" style={{ width: '100%', marginTop: '0.75rem', borderRadius: 'var(--radius-lg)' }} disabled={loading}>
            {loading ? <Spinner /> : t('auth.registerBtn')}
          </button>
        </form>
      </div>

      <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
        {t('auth.hasAccount')} <Link to="/login" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>{t('auth.loginLink')}</Link>
      </p>
    </div>
  );
};

export default Register;
