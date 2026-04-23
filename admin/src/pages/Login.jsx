import React, { useState } from 'react';
import api from '../api';
import { FiMail, FiLock, FiLogIn } from 'react-icons/fi';

const Login = ({ setAuth }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      const token = res.data.token || res.data.data?.token;
      const user = res.data.data || res.data.user;
      
      if (user.role !== 'admin') {
        setError('Bu panel sadece admin kullanıcılar içindir.');
        setLoading(false);
        return;
      }
      
      localStorage.setItem('adminToken', token);
      setAuth(true);
    } catch (err) {
      setError('E-posta veya şifre hatalı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--background)',
      padding: '1rem'
    }}>
      <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '400px', padding: '2.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'var(--primary)',
            borderRadius: '16px',
            margin: '0 auto 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '1.5rem',
            fontWeight: 'bold'
          }}>JS</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Hoş Geldiniz</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Lütfen admin bilgilerinizle giriş yapın</p>
        </div>

        {error && (
          <div style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '0.75rem',
            borderRadius: '8px',
            fontSize: '0.875rem',
            marginBottom: '1.5rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label">E-posta</label>
            <div style={{ position: 'relative' }}>
              <FiMail style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                className="form-input" 
                style={{ paddingLeft: '2.75rem' }}
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                placeholder="admin@example.com" 
                required 
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Şifre</label>
            <div style={{ position: 'relative' }}>
              <FiLock style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                className="form-input" 
                style={{ paddingLeft: '2.75rem' }}
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                placeholder="••••••••" 
                required 
              />
            </div>
          </div>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '1rem' }} 
            type="submit"
            disabled={loading}
          >
            {loading ? 'Giriş yapılıyor...' : <><FiLogIn /> Giriş Yap</>}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
