import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, RequestResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatTrend = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
  };
  if (loading) {
    return (
      <div>
        <div className="kpi-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="kpi-card">
              <div className="skeleton" style={{ height: 16, width: '60%', marginBottom: 8 }}></div>
              <div className="skeleton" style={{ height: 32, width: '40%' }}></div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="skeleton" style={{ height: 200 }}></div>
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div></div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/requests/new')}>+ New Request</button>
          <button className="btn btn-secondary" onClick={() => navigate('/requests')}>View Reports</button>
        </div>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Requests</div>
          <div className="kpi-value">{stats.total_requests}</div>
          <div className={`kpi-trend ${stats.total_trend >= 0 ? 'positive' : 'negative'}`}>
            {formatTrend(stats.total_trend)} from last period
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Open Requests</div>
          <div className="kpi-value">{stats.open_requests}</div>
          <div className={`kpi-trend ${stats.open_trend <= 0 ? 'positive' : 'negative'}`}>
            {formatTrend(stats.open_trend)} from last period
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Resolved Requests</div>
          <div className="kpi-value">{stats.resolved_requests}</div>
          <div className={`kpi-trend ${stats.resolved_trend >= 0 ? 'positive' : 'negative'}`}>
            {formatTrend(stats.resolved_trend)} from last period
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Avg Resolution Time</div>
          <div className="kpi-value">{stats.avg_resolution_hours.toFixed(1)}h</div>
          <div className={`kpi-trend ${stats.avg_resolution_trend <= 0 ? 'positive' : 'negative'}`}>
            {formatTrend(stats.avg_resolution_trend)} from last period
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Status Distribution</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {stats.status_distribution.map(item => (
              <div key={item.status} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className={`pill pill-${item.status}`} style={{ minWidth: 90, textAlign: 'center' }}>
                  {item.status.replace('_', ' ')}
                </span>
                <div style={{ flex: 1, height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${stats.total_requests > 0 ? (item.count / stats.total_requests) * 100 : 0}%`,
                      background: 'var(--primary)',
                      borderRadius: 4
                    }}
                  ></div>
                </div>
                <span style={{ fontWeight: 600, minWidth: 30 }}>{item.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Weekly Trends</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>Week</span>
              <span>Created / Resolved</span>
            </div>
            {stats.weekly_trends.map(week => (
              <div key={week.week} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '0.875rem' }}>{week.week}</span>
                <span style={{ fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--info)' }}>{week.created}</span>
                  {' / '}
                  <span style={{ color: 'var(--success)' }}>{week.resolved}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Requests</h3>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_requests.map((req: RequestResponse) => (
                <tr key={req.id} onClick={() => navigate(`/requests/${req.id}`)} style={{ cursor: 'pointer' }}>
                  <td style={{ fontWeight: 500, color: 'var(--primary)' }}>{req.ticket_id}</td>
                  <td>{req.title}</td>
                  <td><span className={`pill pill-${req.status}`}>{req.status.replace('_', ' ')}</span></td>
                  <td><span className={`pill pill-${req.priority}`}>{req.priority}</span></td>
                  <td>{new Date(req.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}