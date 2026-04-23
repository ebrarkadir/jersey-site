import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import api from '../api';
import { formatPriceUSD } from '../utils/formatPrice';

const STATUS_COLORS = {
  pending: '#f59e0b',
  processing: '#3b82f6',
  ordered: '#8b5cf6',
  shipped: '#10b981',
  delivered: '#059669',
  cancelled: '#ef4444',
};

const getLocalDateString = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeOrders: 0,
    todayOrders: 0,
    totalProducts: 0,
    unreadNotifications: 0,
    totalRevenue: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [recentMessages, setRecentMessages] = useState([]);
  const [orderStatusData, setOrderStatusData] = useState({});
  const [revenueTrend, setRevenueTrend] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        const [ordersRes, productsRes, notificationsRes, messagesRes] = await Promise.all([
          api.get('/admin/orders').catch(() => ({ data: { data: [] } })),
          api.get('/admin/products').catch(() => ({ data: { data: [] } })),
          api.get('/notifications').catch(() => ({ data: { data: [] } })),
          api.get('/admin/messages').catch(() => ({ data: { data: [] } }))
        ]);

        const orders = ordersRes.data?.data || ordersRes.data || [];
        const products = productsRes.data?.data || productsRes.data || [];
        const notifications = notificationsRes.data?.data || notificationsRes.data || [];
        const conversations = messagesRes.data?.data || messagesRes.data || [];

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        let activeOrders = 0;
        let todayOrders = 0;
        let totalRev = 0;
        const statusMap = { pending: 0, processing: 0, ordered: 0, shipped: 0, delivered: 0, cancelled: 0 };
        
        // Setup last 7 days map (local time)
        const last7DaysStrings = Array.from({ length: 7 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - i);
          return getLocalDateString(d);
        }).reverse();
        
        const trendMap = {};
        last7DaysStrings.forEach(d => trendMap[d] = 0);

        orders.forEach(o => {
          const createdAt = new Date(o.createdAt);
          if (isNaN(createdAt)) return; // skip garbage dates

          const isCancelled = o.status === 'cancelled';
          const isFailed = o.status === 'failed';
          
          if (o.status === 'pending' || o.status === 'processing') activeOrders++;
          if (createdAt >= startOfToday) todayOrders++;
          
          // Count only valid revenue (shipped, delivered, ordered, processing)
          if (!isCancelled && !isFailed && o.status !== 'pending') {
            totalRev += (o.totalAmount || 0);
          }

          if (statusMap[o.status] !== undefined) {
             statusMap[o.status]++;
          } else {
             statusMap[o.status] = 1;
          }

          const localDateStr = getLocalDateString(createdAt);
          if (trendMap[localDateStr] !== undefined && !isCancelled && !isFailed && o.status !== 'pending') {
            trendMap[localDateStr] += (o.totalAmount || 0);
          }
        });

        const unreadNotifs = notifications.filter(n => !n.isRead).length;
        const activeMessages = conversations.slice(0, 5);

        setStats({
          totalOrders: orders.length,
          activeOrders,
          todayOrders,
          totalProducts: products.length,
          unreadNotifications: unreadNotifs,
          totalRevenue: totalRev
        });

        setOrderStatusData(statusMap);
        setRecentOrders(orders.slice(0, 5));
        setRecentMessages(activeMessages);
        
        setRevenueTrend(last7DaysStrings.map(dateStr => {
          const dateObj = new Date(dateStr);
          return {
            date: dateObj.toLocaleDateString('tr-TR', { weekday: 'short' }),
            amount: trendMap[dateStr]
          };
        }));

      } catch (error) {
        console.error("Dashboard fetch error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  const maxTrend = Math.max(...revenueTrend.map(t => t.amount), 1);

  // Helper CSS logic for clickable cards
  const clickableCardStyle = {
    padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem',
    cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
  };
  const tableRowHoverStyle = { cursor: 'pointer', transition: 'background-color 0.2s' };

  return (
    <div className="dashboard-page" style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: '0.5rem' }}>Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Mağazanızın güncel özet durumu.</p>
        </div>
        <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          Onaylı Toplam Ciro: <span style={{ color: 'var(--success-color)' }}>{formatPriceUSD(stats.totalRevenue)}</span>
        </div>
      </div>

      <style>{`
        .hover-card:hover { transform: translateY(-3px); box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important; }
        .hover-row:hover { background-color: #f8fafc; }
        .hover-msg:hover { background-color: #f8fafc; border-left: 3px solid var(--primary); padding-left: calc(1.5rem - 3px) !important; }
      `}</style>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card hover-card" style={{ ...clickableCardStyle, borderTop: '4px solid #3b82f6' }} onClick={() => navigate('/orders')}>
          <div style={{ fontSize: '2rem', padding: '1rem', background: '#eff6ff', color: '#3b82f6', borderRadius: 'var(--radius-md)' }}>📦</div>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Toplam Sipariş</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.totalOrders}</div>
          </div>
        </div>

        <div className="card hover-card" style={{ ...clickableCardStyle, borderTop: '4px solid #f59e0b' }} onClick={() => navigate('/orders')}>
          <div style={{ fontSize: '2rem', padding: '1rem', background: '#fef3c7', color: '#f59e0b', borderRadius: 'var(--radius-md)' }}>⏳</div>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Bekleyen İşlem</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.activeOrders}</div>
          </div>
        </div>

        <div className="card hover-card" style={{ ...clickableCardStyle, borderTop: '4px solid #10b981' }} onClick={() => navigate('/orders')}>
          <div style={{ fontSize: '2rem', padding: '1rem', background: '#d1fae5', color: '#10b981', borderRadius: 'var(--radius-md)' }}>✨</div>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Bugünkü Sipariş</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.todayOrders}</div>
          </div>
        </div>

        <div className="card hover-card" style={{ ...clickableCardStyle, borderTop: '4px solid #6366f1' }} onClick={() => navigate('/products')}>
          <div style={{ fontSize: '2rem', padding: '1rem', background: '#e0e7ff', color: '#6366f1', borderRadius: 'var(--radius-md)' }}>👕</div>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Aktif Ürünler</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.totalProducts}</div>
          </div>
        </div>

        <div className="card hover-card" style={{ ...clickableCardStyle, borderTop: '4px solid #ef4444' }} onClick={() => navigate('/notifications')}>
          <div style={{ fontSize: '2rem', padding: '1rem', background: '#fee2e2', color: '#ef4444', borderRadius: 'var(--radius-md)' }}>🔔</div>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Yeni Bildirim</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.unreadNotifications}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Trend & Status Distribution row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {/* 7 Days Trend (Simple CSS Bars) */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', margin: '0 0 1.25rem 0', color: 'var(--text-secondary)' }}>Son 7 Günlük Onaylı Ciro</h3>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '150px', gap: '0.5rem', paddingTop: '1rem' }}>
                {revenueTrend.map((t, idx) => (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, gap: '0.5rem' }}>
                    <div title={formatPriceUSD(t.amount)} style={{ width: '100%', maxWidth: '30px', height: `${(t.amount / maxTrend) * 100}%`, background: 'var(--primary)', borderRadius: '4px 4px 0 0', minHeight: '5px', opacity: t.amount > 0 ? 0.9 : 0.2 }} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.date}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Status Distribution */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', margin: '0 0 1.25rem 0', color: 'var(--text-secondary)' }}>Sipariş Durumları</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {Object.entries(orderStatusData).map(([status, count]) => {
                  const perc = stats.totalOrders > 0 ? (count / stats.totalOrders) * 100 : 0;
                  return (
                    <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '80px', fontSize: '0.85rem', textTransform: 'capitalize' }}>{status}</div>
                      <div style={{ flex: 1, height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ width: `${perc}%`, height: '100%', background: STATUS_COLORS[status] || 'var(--text-muted)', borderRadius: '4px' }} />
                      </div>
                      <div style={{ width: '30px', textAlign: 'right', fontWeight: 600, fontSize: '0.9rem' }}>{count}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--text-primary)' }}>Son Siparişler</h3>
              <NavLink to="/orders" style={{ fontSize: '0.85rem', color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>Tümünü Gör →</NavLink>
            </div>
            {recentOrders.length === 0 ? (
               <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Henüz sipariş yok</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-secondary)' }}>
                    <th style={{ padding: '0.8rem 1.5rem', color: 'var(--text-muted)', fontWeight: 500 }}>Sipariş No</th>
                    <th style={{ padding: '0.8rem 1.5rem', color: 'var(--text-muted)', fontWeight: 500 }}>Müşteri</th>
                    <th style={{ padding: '0.8rem 1.5rem', color: 'var(--text-muted)', fontWeight: 500 }}>Tutar</th>
                    <th style={{ padding: '0.8rem 1.5rem', color: 'var(--text-muted)', fontWeight: 500 }}>Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o, i) => (
                    <tr onClick={() => navigate('/orders')} key={i} className="hover-row" style={{ ...tableRowHoverStyle, borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.8rem 1.5rem', fontFamily: 'monospace', fontWeight: 600 }}>{o.orderNumber}</td>
                      <td style={{ padding: '0.8rem 1.5rem' }}>{o.user?.name || o.user?.email || 'Misafir'}</td>
                      <td style={{ padding: '0.8rem 1.5rem', fontWeight: 600 }}>{formatPriceUSD(o.totalAmount)}</td>
                      <td style={{ padding: '0.8rem 1.5rem' }}>
                        <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '4px', background: STATUS_COLORS[o.status] || '#ccc', color: '#fff', fontWeight: 500 }}>{o.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--text-primary)' }}>Son Mesajlar</h3>
              <NavLink to="/" style={{ fontSize: '0.85rem', color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>Tümü</NavLink>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {recentMessages.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Mesaj yok</div>
              ) : (
                recentMessages.map((m, i) => {
                  const dateObj = new Date(m.createdAt || m.updatedAt || new Date());
                  const dateStr = !isNaN(dateObj) ? dateObj.toLocaleDateString('tr-TR') : '-';
                  
                  return (
                    <div 
                      key={i} 
                      onClick={() => navigate(`/messages/${m._id}`)} 
                      className="hover-msg"
                      style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-color)', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.25rem', transition: 'all 0.2s', borderLeft: '3px solid transparent' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{m.customer?.name || m.user?.name || 'Müşteri'}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{dateStr}</span>
                      </div>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                         {m.subject || 'Destek Talebi'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
