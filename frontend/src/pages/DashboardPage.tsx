import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_dashboard_alerts } from '../api-client';
import type { DashboardStats, Alert, AlertListResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, alertsData] = await Promise.all([
        get_dashboard_stats(),
        get_dashboard_alerts({ page_size: 10 })
      ]);
      setStats(statsData);
      setAlerts(alertsData.items);
    } catch (e) {
      setError((e as Error).message);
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
  const handleRefresh = () => {
    loadData();
    setToast('Dashboard refreshed');
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/workers')}>
          <div className="stat-label">Total Workers</div>
          <div className="stat-value">{stats.total_workers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workers?status=In Progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.workers_in_progress}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/workers?status=At Risk')}>
          <div className="stat-label">At Risk</div>
          <div className="stat-value">{stats.workers_at_risk}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/workers?status=Blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value">{stats.workers_blocked}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workers?status=Complete')}>
          <div className="stat-label">Complete</div>
          <div className="stat-value">{stats.workers_complete}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/documents')}>
          <div className="stat-label">Documents Pending</div>
          <div className="stat-value">{stats.documents_pending}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/documents?overdue=true')}>
          <div className="stat-label">Documents Overdue</div>
          <div className="stat-value">{stats.documents_overdue}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/documents?expiring_within_days=30')}>
          <div className="stat-label">Expiring Soon</div>
          <div className="stat-value">{stats.documents_expiring_soon}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/equipment')}>
          <div className="stat-label">Equipment Pending</div>
          <div className="stat-value">{stats.equipment_pending}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orientation')}>
          <div className="stat-label">Tasks Scheduled</div>
          <div className="stat-value">{stats.orientation_scheduled}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Recent Alerts</h2>
        {alerts.length === 0 ? (
          <div className="empty-state">No active alerts</div>
        ) : (
          alerts.map(alert => (
            <div key={alert.id} className="alert-item">
              <div className={`alert-severity ${alert.severity}`} />
              <div className="alert-content">
                <div className="alert-message">{alert.message}</div>
                <div className="alert-meta">
                  <span className="alert-link" onClick={() => navigate(`/workers/${alert.worker_id}`)}>
                    {alert.worker_name}
                  </span>
                  {' • '}
                  {new Date(alert.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}