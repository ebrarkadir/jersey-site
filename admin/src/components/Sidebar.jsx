import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  FiMessageSquare, 
  FiBell, 
  FiGrid, 
  FiPackage, 
  FiShoppingCart, 
  FiStar, 
  FiLogOut, 
  FiActivity,
  FiHome,
  FiImage
} from 'react-icons/fi';

const Sidebar = () => {
  const menuItems = [
    { name: 'Dashboard', icon: <FiHome />, path: '/dashboard' },
    { name: 'Hero Slider', icon: <FiImage />, path: '/sliders' },
    { name: 'Categories', icon: <FiGrid />, path: '/categories' },
    { name: 'Products', icon: <FiPackage />, path: '/products' },
    { name: 'Orders', icon: <FiShoppingCart />, path: '/orders' },
    { name: 'Messages', icon: <FiMessageSquare />, path: '/' },
    { name: 'Notifications', icon: <FiBell />, path: '/notifications' },
    { name: 'Reviews', icon: <FiStar />, path: '/reviews' },
    { name: 'Audit Logs', icon: <FiActivity />, path: '/audit-logs' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    window.location.reload();
  };

  return (
    <aside style={{
      width: 'var(--sidebar-width)',
      height: '100vh',
      background: 'var(--primary)',
      color: 'white',
      padding: '2rem 1rem',
      display: 'flex',
      flexDirection: 'column',
      position: 'sticky',
      top: 0
    }}>
      <div style={{
        marginBottom: '2rem',
        padding: '0 1rem',
        fontSize: '1.25rem',
        fontWeight: 'bold',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem'
      }}>
        <div style={{
          width: '32px',
          height: '32px',
          background: 'white',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'black'
        }}>G</div>
        Jersey Store
      </div>

      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              padding: '0.875rem 1rem',
              borderRadius: '8px',
              transition: 'all 0.2s',
              background: isActive ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
              color: isActive ? 'white' : 'rgba(255, 255, 255, 0.6)'
            })}
          >
            {item.icon}
            <span style={{ fontSize: '0.9375rem', fontWeight: 500 }}>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <button
        onClick={handleLogout}
        className="btn"
        style={{
          marginTop: 'auto',
          background: 'rgba(239, 68, 68, 0.1)',
          color: '#ef4444',
          justifyContent: 'flex-start',
          padding: '0.875rem 1rem',
          border: 'none',
          width: '100%'
        }}
      >
        <FiLogOut />
        <span>Girişi Kapat</span>
      </button>
    </aside>
  );
};

export default Sidebar;
