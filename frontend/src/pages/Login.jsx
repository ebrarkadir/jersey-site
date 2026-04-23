import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

const Login = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success(t('auth.loginBtn') + ' ✓');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || t('auth.loginError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ paddingTop: '2rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>👋</div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.03em' }}>{t('auth.loginTitle')}</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{t('auth.loginDesc')}</p>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t('auth.emailLabel')}</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} required />
          </div>
          <div className="form-group">
            <label>{t('auth.passwordLabel')}</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={t('auth.passwordPlaceholderLogin')} required />
          </div>
          <button type="submit" className="btn btn-accent btn-lg" style={{ width: '100%', marginTop: '0.75rem', borderRadius: 'var(--radius-lg)' }} disabled={loading}>
            {loading ? <Spinner /> : t('auth.loginBtn')}
          </button>
        </form>
      </div>

      <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
        {t('auth.noAccount')} <Link to="/register" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>{t('auth.registerLink')}</Link>
      </p>
    </div>
  );
};

export default Login;
