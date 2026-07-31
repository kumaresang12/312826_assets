import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_transports, list_drivers } from '../api-client';
import type { DashboardStatsResponse, TransportResponse, DriverResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [transports, setTransports] = useState<TransportResponse[]>([]);
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, transportsData, driversData] = await Promise.all([
        get_dashboard_stats(),
        list_transports({ page_size: 5 }),
        list_drivers({ status: 'available', page_size: 5 })
      ]);
      setStats(statsData);
      setTransports(transportsData.items || []);
      setDrivers(driversData.items || []);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/transports?status=pending')}>
          <div className="stat-value">{stats?.pending_transports ?? 0}</div>
          <div className="stat-label">Pending Transports</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/transports?status=assigned')}>
          <div className="stat-value">{stats?.assigned_transports ?? 0}</div>
          <div className="stat-label">Assigned</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/transports?status=in_progress')}>
          <div className="stat-value">{stats?.in_progress_transports ?? 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.completed_today ?? 0}</div>
          <div className="stat-label">Completed Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/drivers?status=available')}>
          <div className="stat-value">{stats?.available_drivers ?? 0}</div>
          <div className="stat-label">Available Drivers</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.busy_drivers ?? 0}</div>
          <div className="stat-label">Busy Drivers</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.offline_drivers ?? 0}</div>
          <div className="stat-label">Offline Drivers</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/transports?priority=urgent&status=pending')}>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats?.urgent_pending ?? 0}</div>
          <div className="stat-label">Urgent Pending</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Recent Transports</h3>
          {transports.length === 0 ? (
            <div className="empty-state">No transports</div>
          ) : (
            <div>
              {transports.map(t => (
                <div
                  key={t.id}
                  onClick={() => navigate(`/transports/${t.id}`)}
                  style={{ padding: '0.75rem', borderBottom: '1px solid var(--color-border)', cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{t.transport_number}</strong>
                    <span className={`pill pill-${t.status}`}>{t.status}</span>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{t.customer_name}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Available Drivers</h3>
          {drivers.length === 0 ? (
            <div className="empty-state">No available drivers</div>
          ) : (
            <div>
              {drivers.map(d => (
                <div
                  key={d.id}
                  onClick={() => navigate(`/drivers/${d.id}`)}
                  style={{ padding: '0.75rem', borderBottom: '1px solid var(--color-border)', cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{d.first_name} {d.last_name}</strong>
                    <span className={`pill pill-${d.status}`}>{d.status}</span>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{d.vehicle_type} - {d.vehicle_plate}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}