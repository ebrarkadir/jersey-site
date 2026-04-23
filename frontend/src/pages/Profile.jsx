import { useState, useEffect, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getProfile, updateProfile, changePassword } from '../api/user';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';

const Profile = () => {
  const { user, setUser } = useContext(AuthContext);
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [profileData, setProfileData] = useState({ name: '', email: '' });
  const [profileLoading, setProfileLoading] = useState(false);

  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('/login'); return; }
    const fetchProfile = async () => {
      try {
        const res = await getProfile();
        const userData = res.data || res;
        setProfileData({ name: userData.name || '', email: userData.email || '' });
        setUser(userData);
      } catch (error) {
        console.error('Profil bilgileri çekilemedi', error);
      }
    };
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (!profileData.name || !profileData.email) {
      toast.error(t('profile.fillFields'));
      return;
    }
    try {
      setProfileLoading(true);
      const res = await updateProfile({ name: profileData.name, email: profileData.email });
      const updatedUser = res.data || res;
      setUser(updatedUser);
      toast.success(t('profile.updateSuccess'));
    } catch (error) {
      toast.error(error.response?.data?.message || t('profile.updateError'));
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = passwordData;
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error(t('profile.fillFields')); return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t('profile.matchError')); return;
    }
    if (newPassword.length < 6) {
      toast.error(t('profile.lengthError')); return;
    }
    try {
      setPasswordLoading(true);
      await changePassword({ currentPassword, newPassword });
      toast.success(t('profile.pwdSuccess'));
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || t('profile.pwdError'));
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!user) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="loading-spinner" />
    </div>
  );

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="section-title">{t('profile.title')}</h1>
        <p className="section-subtitle" style={{ marginBottom: 0 }}>{t('profile.subtitle')}</p>
      </div>

      {/* Desktop Grid Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          
          {/* Left Column: Summary */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* User Card */}
            <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '80px', background: 'linear-gradient(135deg, var(--accent-light), var(--accent-subtle))', zIndex: 0 }}></div>
              <div style={{
                width: '80px', height: '80px', borderRadius: '50%',
                background: 'white', border: '4px solid white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--accent-color)', fontWeight: 800, fontSize: '2rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', zIndex: 1, marginBottom: '1rem', marginTop: '1rem'
              }}>
                {(user.name || 'U').charAt(0).toUpperCase()}
              </div>
              <div style={{ zIndex: 1 }}>
                <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>{user.name}</h3>
                <p style={{ margin: '0.25rem 0 1rem 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{user.email}</p>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                  <span style={{ display: 'inline-block', background: 'var(--accent-subtle)', color: 'var(--accent-color)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 600 }}>
                    {user.role === 'admin' ? t('profile.admin') : t('profile.customer')}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', background: '#dcfce7', color: '#166534', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 600 }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }}></span>
                    {t('profile.active')}
                  </span>
                </div>
              </div>
            </div>

            {/* Account Summary Stats */}
            <div className="card" style={{ padding: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>{t('profile.summaryTitle')}</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{t('profile.memberSince')}</span>
                  <span style={{ fontWeight: 600 }}>{new Date(user.createdAt || Date.now()).toLocaleDateString(t('profile.active') === 'Aktif' ? 'tr-TR' : 'en-US', { year: 'numeric', month: 'short' })}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{t('profile.accountStatus')}</span>
                  <span style={{ fontWeight: 600, color: 'var(--success-color)' }}>✓ {t('profile.active')}</span>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
              {[
                { to: '/orders', icon: '📦', label: t('profile.links.orders') },
                { to: '/messages', icon: '💬', label: t('profile.links.messages') },
                { to: '/notifications', icon: '🔔', label: t('profile.links.notifications') },
              ].map((link, i) => (
                <Link key={i} to={link.to} className="card" style={{
                  padding: '1.25rem 0.5rem', textAlign: 'center', textDecoration: 'none',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0,0,0,0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  <span style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'var(--bg-color)', borderRadius: '50%' }}>{link.icon}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-primary)' }}>{link.label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Right Column: Settings */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Profile Form */}
            <div className="card" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-md)', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem' }}>✏️</div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{t('profile.profileTitle')}</h3>
              </div>

              <form onSubmit={handleProfileUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>{t('profile.nameLabel')}</label>
                  <input type="text" value={profileData.name} onChange={(e) => setProfileData({...profileData, name: e.target.value})} style={{ padding: '0.75rem', fontSize: '1rem' }} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>{t('profile.emailLabel')}</label>
                  <input type="email" value={profileData.email} onChange={(e) => setProfileData({...profileData, email: e.target.value})} style={{ padding: '0.75rem', fontSize: '1rem' }} />
                </div>
                <button type="submit" className="btn btn-accent" style={{ marginTop: '0.5rem', padding: '0.75rem', fontSize: '0.95rem' }} disabled={profileLoading}>
                  {profileLoading ? <Spinner size="1rem" /> : t('profile.updateBtn')}
                </button>
              </form>
            </div>

            {/* Password Form */}
            <div className="card" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-md)', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem' }}>🔒</div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{t('profile.passwordTitle')}</h3>
              </div>

              <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>{t('profile.currentPwdLabel')}</label>
                  <input type="password" value={passwordData.currentPassword} onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})} placeholder="••••••••" style={{ padding: '0.75rem' }} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>{t('profile.newPwdLabel')}</label>
                  <input type="password" value={passwordData.newPassword} onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})} placeholder="••••••••" style={{ padding: '0.75rem' }} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>{t('profile.confirmPwdLabel')}</label>
                  <input type="password" value={passwordData.confirmPassword} onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})} placeholder="••••••••" style={{ padding: '0.75rem' }} />
                </div>
                <button type="submit" className="btn btn-outline" style={{ marginTop: '0.5rem', padding: '0.75rem', fontSize: '0.95rem' }} disabled={passwordLoading}>
                  {passwordLoading ? <Spinner size="1rem" /> : t('profile.pwdBtn')}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
