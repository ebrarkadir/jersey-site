import { Outlet, Link } from 'react-router-dom';

const PublicLayout = () => {
  return (
    <div>
      <nav className="navbar">
        <div className="container">
          <Link to="/" className="navbar-brand">Jersey Store</Link>
          <div className="navbar-nav">
            <Link to="/products">Ürünler</Link>
            <Link to="/login">Giriş Yap</Link>
            <Link to="/register">Kayıt Ol</Link>
          </div>
        </div>
      </nav>
      <main className="page-content container">
        <Outlet />
      </main>
    </div>
  );
};

export default PublicLayout;
