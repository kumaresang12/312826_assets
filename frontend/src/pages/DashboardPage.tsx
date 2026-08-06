import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_sla_status } from '../api-client';
import type { DashboardStatsResponse, SlaStatusResponse, Period } from '../types';
import { PERIOD_OPTIONS } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [slaStatus, setSlaStatus] = useState<SlaStatusResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('today');
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [statsData, slaData] = await Promise.all([
        get_dashboard_stats({ period }),
        get_sla_status()
      ]);
      setStats(statsData);
      setSlaStatus(slaData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [period]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRefresh = async () => {
    setToast('Refreshing dashboard...');
    await loadData();
    setToast('Dashboard refreshed');
  };

  const handleSlaClick = (ticketId: string) => {
    navigate(`/tickets/${ticketId}`);
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!stats) return <div className="error">No data available</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Support ticket metrics and SLA monitoring</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Period</label>
          <select 
            className="select"
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            {PERIOD_OPTIONS.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={handleRefresh}>
          🔄 Refresh Dashboard
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_tickets}</div>
          <div className="stat-label">Total Tickets</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.new_tickets}</div>
          <div className="stat-label">New Tickets</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.in_progress_tickets}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.overdue_tickets}</div>
          <div className="stat-label">Overdue Tickets</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avg_response_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Response Time</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.sla_compliance_rate.toFixed(1)}%</div>
          <div className="stat-label">SLA Compliance</div>
        </div>
      </div>

      {stats.tickets_by_priority && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Tickets by Priority</h2>
          </div>
          <div className="card-content">
            <div className="stats-grid">
              {Object.entries(stats.tickets_by_priority).map(([priority, count]) => (
                <div key={priority} className="stat-card">
                  <div className="stat-value">{count}</div>
                  <div className="stat-label">{priority} Priority</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {slaStatus.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">SLA Breach Alerts</h2>
          </div>
          <div className="card-content">
            {slaStatus.map((sla) => {
              const riskLevel = sla.time_remaining_minutes < 60 ? 'high' : 'medium';
              return (
                <div
                  key={sla.ticket_id}
                  className={`sla-alert sla-alert-${riskLevel}`}
                  onClick={() => handleSlaClick(sla.ticket_id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>#{sla.ticket_number}</strong>
                      {sla.customer_name && <span> - {sla.customer_name}</span>}
                      <div>
                        <span className={`badge badge-priority-${sla.priority.toLowerCase()}`}>
                          {sla.priority}
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div>{sla.time_remaining_minutes}m remaining</div>
                      {sla.is_breach_risk && <div style={{ color: 'red', fontSize: '0.875rem' }}>⚠️ Breach Risk</div>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
    </div>
  );
}