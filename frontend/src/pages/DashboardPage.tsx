import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, DashboardStatsParams, RouteInstance } from '../types';

const statusColors: Record<string, string> = {
  draft: 'pill-gray', assigned: 'pill-blue', dispatched: 'pill-purple',
  in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red'
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardStatsParams>({});

  const loadStats = async (params: DashboardStatsParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats(params);
      setStats(data);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadStats(filters); }, [filters]);

  useEffect(() => {
    const interval = setInterval(() => { loadStats(filters); }, 30000);
    return () => clearInterval(interval);
  }, [filters]);

  const handleRefresh = () => { loadStats(filters); };

  if (loading && !stats) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          Refresh
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined }))} />
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/routes')}>
          <div className="stat-value">{stats.total_routes}</div>
          <div className="stat-label">Total Routes</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes')}>
          <div className="stat-value">{stats.todays_routes}</div>
          <div className="stat-label">Today's Routes</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=draft')}>
          <div className="stat-value">{stats.routes_by_status.draft}</div>
          <div className="stat-label">Draft</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=assigned')}>
          <div className="stat-value">{stats.routes_by_status.assigned}</div>
          <div className="stat-label">Assigned</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=dispatched')}>
          <div className="stat-value">{stats.routes_by_status.dispatched}</div>
          <div className="stat-label">Dispatched</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=in_progress')}>
          <div className="stat-value">{stats.routes_by_status.in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=completed')}>
          <div className="stat-value">{stats.routes_by_status.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=cancelled')}>
          <div className="stat-value">{stats.routes_by_status.cancelled}</div>
          <div className="stat-label">Cancelled</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/vehicles?status=available')}>
          <div className="stat-value">{stats.vehicles_available}</div>
          <div className="stat-label">Vehicles Available</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/vehicles?status=assigned')}>
          <div className="stat-value">{stats.vehicles_assigned}</div>
          <div className="stat-label">Vehicles Assigned</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/vehicles?status=maintenance')}>
          <div className="stat-value">{stats.vehicles_in_maintenance}</div>
          <div className="stat-label">In Maintenance</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/drivers?status=available')}>
          <div className="stat-value">{stats.drivers_available}</div>
          <div className="stat-label">Drivers Available</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/drivers?status=assigned')}>
          <div className="stat-value">{stats.drivers_assigned}</div>
          <div className="stat-label">Drivers Assigned</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/drivers?status=on_leave')}>
          <div className="stat-value">{stats.drivers_on_leave}</div>
          <div className="stat-label">Drivers On Leave</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--color-border)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Upcoming Routes</h3>
        </div>
        {stats.upcoming_routes.length === 0 ? (
          <div className="empty-state"><p>No upcoming routes.</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Route #</th>
                  <th>Template</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.upcoming_routes.map((r: RouteInstance) => (
                  <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/routes`)}>
                    <td>{r.route_number}</td>
                    <td>{r.template_name}</td>
                    <td>{r.execution_date}</td>
                    <td>{r.start_time}</td>
                    <td><span className={`pill ${statusColors[r.status]}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}