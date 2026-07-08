import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_restaurants, get_orders, get_delivery_partners, get_hubs } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalRestaurants: 0,
    totalOrders: 0,
    activePartners: 0,
    totalHubs: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const [restaurants, orders, partners, hubs] = await Promise.all([
        get_restaurants({ page_size: 1 }),
        get_orders({ page_size: 1 }),
        get_delivery_partners({ status: 'active' }),
        get_hubs({ page_size: 1 }),
      ]);

      setStats({
        totalRestaurants: restaurants.total,
        totalOrders: orders.total,
        activePartners: partners.total,
        totalHubs: hubs.total,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your food delivery platform</p>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card">
              <div className="loading-spinner"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <p className="page-subtitle">Overview of your food delivery platform</p>
            <button className="btn-icon" onClick={loadStats} title="Refresh">
              ↻
            </button>
          </div>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center', padding: '2rem' }}>
              {error}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <p className="page-subtitle">Overview of your food delivery platform</p>
          <button className="btn-icon" onClick={loadStats} title="Refresh">
            ↻
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/restaurants')}>
          <div className="stat-label">Total Restaurants</div>
          <div className="stat-value">{stats.totalRestaurants}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/orders')}>
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{stats.totalOrders}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/delivery-partners?status=active')}>
          <div className="stat-label">Active Partners</div>
          <div className="stat-value">{stats.activePartners}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/hubs')}>
          <div className="stat-label">Total Hubs</div>
          <div className="stat-value">{stats.totalHubs}</div>
        </div>
      </div>
    </div>
  );
}