import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_incidents } from '../api-client';
import type { DashboardStats, IncidentResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentIncidents, setRecentIncidents] = useState<IncidentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, incidentsData] = await Promise.all([
          get_dashboard_stats(),
          list_incidents({ page_size: 5, order: 'desc' }),
        ]);
        setStats(statsData);
        setRecentIncidents(incidentsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const severityClass = (s: string) => {
    if (s === 'critical') return 'pill-red';
    if (s === 'major') return 'pill-orange';
    return 'pill-yellow';
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-hover">
          <div className="stat-value">{stats.overall_progress}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
        <div className="stat-card success no-hover">
          <div className="stat-value">{stats.modules_completed}</div>
          <div className="stat-label">Modules Completed</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-value">{stats.modules_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-value">{stats.open_incidents}</div>
          <div className="stat-label">Open Incidents</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/incidents?severity=critical&status=open')}>
          <div className="stat-value">{stats.critical_incidents}</div>
          <div className="stat-label">Critical Incidents</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-value">{stats.modules_blocked}</div>
          <div className="stat-label">Blocked Modules</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-hover">
          <div className="stat-value">{stats.total_modules}</div>
          <div className="stat-label">Total Modules</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-value">{stats.avg_fcp_ms ?? '—'}</div>
          <div className="stat-label">Avg FCP (ms)</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-value">{stats.avg_tti_ms ?? '—'}</div>
          <div className="stat-label">Avg TTI (ms)</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-value">{stats.current_sprint ?? '—'}</div>
          <div className="stat-label">Current Sprint</div>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Recent Incidents</h3>
        {recentIncidents.length === 0 ? (
          <div className="empty-state">No recent incidents</div>
        ) : (
          <div className="recent-list">
            {recentIncidents.map((inc) => (
              <div key={inc.id} className="recent-item" onClick={() => navigate('/incidents')}>
                <div>
                  <div className="recent-item-title">{inc.title}</div>
                  <div className="recent-item-meta">{inc.module_name} · {formatDate(inc.created_at)}</div>
                </div>
                <span className={`pill ${severityClass(inc.severity)}`}>{inc.severity}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}