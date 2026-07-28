import { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { getDashboard } from '../api-client';
import type { DashboardData } from '../types';

function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const dashboardData = await getDashboard();
      setData(dashboardData);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAvatarColor = (name: string): string => {
    const colors = ['avatar-purple', 'avatar-green', 'avatar-pink', 'avatar-blue'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const formatLastUpdated = (dateStr: string): string => {
    const date = new Date(dateStr);
    return `Last updated: ${date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })} · ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Job Dashboard</h1>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Loading...
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Job Dashboard</h1>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Failed to load dashboard data
        </div>
      </>
    );
  }

  const maxPriority = Math.max(
    data.tickets_by_priority.critical,
    data.tickets_by_priority.high,
    data.tickets_by_priority.medium,
    data.tickets_by_priority.low
  ) || 1;

  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">Job Dashboard</h1>
        <span className="dashboard-timestamp">{formatLastUpdated(data.summary.last_updated)}</span>
      </header>

      <div className="dashboard-grid">
        {/* KPI Cards */}
        <div className="kpi-cards">
          <div className="kpi-card">
            <div className="kpi-card-label">Total tickets</div>
            <div className="kpi-card-value">{data.summary.total_tickets}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Open</div>
            <div className="kpi-card-value primary">{data.summary.open_tickets}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">In Progress</div>
            <div className="kpi-card-value warning">{data.summary.in_progress_tickets}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Resolved today</div>
            <div className="kpi-card-value success">{data.summary.resolved_today}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">SLA breached</div>
            <div className="kpi-card-value danger">{data.summary.sla_breached}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Avg resolve time</div>
            <div className="kpi-card-value">{data.summary.avg_resolve_time_hours}h</div>
          </div>
        </div>

        <div className="dashboard-row">
          {/* Tickets by status */}
          <div className="dashboard-card">
            <div className="dashboard-card-title">Tickets by status</div>

            {/* Status tabs */}
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-lg)' }}>
              <div
                style={{
                  background: 'var(--color-primary-bg)',
                  padding: 'var(--spacing-sm) var(--spacing-lg)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--font-size-md)',
                  color: 'var(--color-primary)',
                }}
              >
                Open · {data.tickets_by_status.open}
              </div>
              <div
                style={{
                  background: 'var(--color-medium-bg)',
                  padding: 'var(--spacing-sm) var(--spacing-lg)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--font-size-md)',
                  color: 'var(--color-medium-text)',
                }}
              >
                In Progress · {data.tickets_by_status.in_progress}
              </div>
              <div
                style={{
                  background: 'var(--color-open-bg)',
                  padding: 'var(--spacing-sm) var(--spacing-lg)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--font-size-md)',
                  color: 'var(--color-open-text)',
                }}
              >
                Resolved · {data.tickets_by_status.resolved}
              </div>
            </div>

            {/* Priority bars */}
            <div style={{ marginTop: 'var(--spacing-xl)' }}>
              <div className="ticket-section-title">Tickets by priority</div>
              <div className="priority-bars">
                <div className="priority-bar-row">
                  <span className="priority-bar-label">Critical</span>
                  <div className="priority-bar">
                    <div
                      className="priority-bar-fill critical"
                      style={{ width: `${(data.tickets_by_priority.critical / maxPriority) * 100}%` }}
                    />
                  </div>
                  <span className="priority-bar-count" style={{ color: 'var(--color-critical)' }}>
                    {data.tickets_by_priority.critical}
                  </span>
                </div>
                <div className="priority-bar-row">
                  <span className="priority-bar-label">High</span>
                  <div className="priority-bar">
                    <div
                      className="priority-bar-fill high"
                      style={{ width: `${(data.tickets_by_priority.high / maxPriority) * 100}%` }}
                    />
                  </div>
                  <span className="priority-bar-count" style={{ color: 'var(--color-high)' }}>
                    {data.tickets_by_priority.high}
                  </span>
                </div>
                <div className="priority-bar-row">
                  <span className="priority-bar-label">Medium</span>
                  <div className="priority-bar">
                    <div
                      className="priority-bar-fill medium"
                      style={{ width: `${(data.tickets_by_priority.medium / maxPriority) * 100}%` }}
                    />
                  </div>
                  <span className="priority-bar-count" style={{ color: 'var(--color-medium)' }}>
                    {data.tickets_by_priority.medium}
                  </span>
                </div>
                <div className="priority-bar-row">
                  <span className="priority-bar-label">Low</span>
                  <div className="priority-bar">
                    <div
                      className="priority-bar-fill low"
                      style={{ width: `${(data.tickets_by_priority.low / maxPriority) * 100}%` }}
                    />
                  </div>
                  <span className="priority-bar-count" style={{ color: 'var(--color-text-muted)' }}>
                    {data.tickets_by_priority.low}
                  </span>
                </div>
              </div>
            </div>

            {/* Top categories */}
            <div style={{ marginTop: 'var(--spacing-xl)' }}>
              <div className="ticket-section-title">Top categories</div>
              <div className="category-list">
                {data.top_categories.map((cat, idx) => (
                  <div
                    key={cat.category}
                    className="category-item"
                    style={{
                      background: idx === 0 ? 'var(--color-primary-bg)' :
                        idx === 1 ? 'var(--color-medium-bg)' :
                          idx === 2 ? 'var(--color-open-bg)' : '#FFF7ED',
                    }}
                  >
                    <span className="category-icon">
                      {idx === 0 ? '🖥' : idx === 1 ? '🌐' : idx === 2 ? '💻' : '🖨'}
                    </span>
                    <span className="category-text">{cat.label} · {cat.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Employee workload */}
          <div className="dashboard-card">
            <div className="dashboard-card-title">Employee workload</div>
            <table className="workload-table">
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>OPEN</th>
                  <th>IN PROG</th>
                  <th>RESOLVED</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {data.employee_workload.map((emp) => (
                  <tr
                    key={emp.id}
                    style={{
                      background: emp.status === 'on_leave' ? 'var(--color-bg)' : 'transparent',
                    }}
                  >
                    <td>
                      <div className="employee-cell">
                        <div className={`avatar ${getAvatarColor(emp.name)}`}>
                          {emp.initials}
                        </div>
                        <span style={{ color: emp.status === 'on_leave' ? 'var(--color-text-light)' : 'var(--color-text)' }}>
                          {emp.name}
                        </span>
                      </div>
                    </td>
                    <td style={{ color: emp.status === 'on_leave' ? 'var(--color-border)' : 'inherit' }}>
                      {emp.status === 'on_leave' ? '—' : emp.open_tickets}
                    </td>
                    <td style={{ color: emp.status === 'on_leave' ? 'var(--color-border)' : 'inherit' }}>
                      {emp.status === 'on_leave' ? '—' : emp.in_progress_tickets}
                    </td>
                    <td style={{ color: emp.status === 'on_leave' ? 'var(--color-border)' : 'var(--color-open)' }}>
                      {emp.status === 'on_leave' ? '—' : emp.resolved_tickets}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${emp.status === 'available' ? 'available' :
                            emp.status === 'busy' ? 'busy' : 'on-leave'
                          }`}
                      >
                        {emp.status === 'available' ? 'Active' :
                          emp.status === 'busy' ? 'Busy' : 'On leave'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SLA Health */}
        <div className="dashboard-card" style={{ maxWidth: '600px' }}>
          <div className="dashboard-card-title">SLA health</div>

          <div className="sla-health-bars">
            <div className="sla-health-row">
              <span className="sla-health-label">Within SLA</span>
              <div className="priority-bar" style={{ flex: 1 }}>
                <div
                  className="priority-bar-fill"
                  style={{
                    width: `${data.sla_health.within_sla_percent}%`,
                    background: 'var(--color-open)',
                  }}
                />
              </div>
              <span className="sla-health-value success">{data.sla_health.within_sla_percent}%</span>
            </div>
            <div className="sla-health-row">
              <span className="sla-health-label">At risk</span>
              <div className="priority-bar" style={{ flex: 1 }}>
                <div
                  className="priority-bar-fill"
                  style={{
                    width: `${data.sla_health.at_risk_percent}%`,
                    background: 'var(--color-medium)',
                  }}
                />
              </div>
              <span className="sla-health-value warning">{data.sla_health.at_risk_percent}%</span>
            </div>
            <div className="sla-health-row">
              <span className="sla-health-label">Breached</span>
              <div className="priority-bar" style={{ flex: 1 }}>
                <div
                  className="priority-bar-fill"
                  style={{
                    width: `${data.sla_health.breached_percent}%`,
                    background: 'var(--color-critical)',
                  }}
                />
              </div>
              <span className="sla-health-value danger">{data.sla_health.breached_percent}%</span>
            </div>
          </div>

          {/* Breached tickets */}
          {data.breached_tickets.length > 0 && (
            <div
              style={{
                marginTop: 'var(--spacing-lg)',
                background: '#FFF1F2',
                border: '1px solid #FCA5A5',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--spacing-md)',
              }}
            >
              <div className="breached-title">
                <AlertTriangle className="icon-sm" /> Breached tickets
              </div>
              {data.breached_tickets.map((ticket) => (
                <div key={ticket.id} className="breached-item">
                  {ticket.ticket_id} — {ticket.title} · {ticket.assignee_name || 'Unassigned'} · {ticket.overdue_hours}h overdue
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Dashboard;
