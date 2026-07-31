import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import {
  getDashboardSummary,
  getTicketsByStatus,
  getSlaHealth,
  getEmployeeWorkload,
  getBreachedTickets,
  getTicketsByPriority,
  getTopCategories,
} from '../api-client';
import type {
  DashboardMetrics,
  TicketsByStatus,
  SlaHealth,
  EmployeeWorkload,
  BreachedTicket,
  PriorityCount,
  CategoryCount,
} from '../types';

function getAvatarColor(name: string): string {
  const colors = ['avatar-indigo', 'avatar-green', 'avatar-pink', 'avatar-orange', 'avatar-blue'];
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
}

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return parts[0][0] + parts[1][0];
  }
  return name.substring(0, 2).toUpperCase();
}

const CATEGORY_ICONS: Record<string, string> = {
  Infrastructure: '🖥',
  Network: '🌐',
  Software: '💻',
  Hardware: '🖨',
  'Email / Comms': '📧',
  Onboarding: '👤',
  Facilities: '🏢',
};

export default function JobDashboard() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [ticketsByStatus, setTicketsByStatus] = useState<TicketsByStatus[]>([]);
  const [slaHealth, setSlaHealth] = useState<SlaHealth | null>(null);
  const [workload, setWorkload] = useState<EmployeeWorkload[]>([]);
  const [breached, setBreached] = useState<BreachedTicket[]>([]);
  const [priorities, setPriorities] = useState<PriorityCount[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [met, tbs, sla, wl, br, pri, cat] = await Promise.all([
          getDashboardSummary(),
          getTicketsByStatus(),
          getSlaHealth(),
          getEmployeeWorkload(),
          getBreachedTickets(),
          getTicketsByPriority(),
          getTopCategories(),
        ]);
        setMetrics(met);
        setTicketsByStatus(tbs);
        setSlaHealth(sla);
        setWorkload(wl);
        setBreached(br);
        setPriorities(pri);
        setCategories(cat);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  const maxPriorityCount = Math.max(...priorities.map(p => p.count), 1);

  return (
    <div className="main-content">
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-header-title">Job Dashboard</h1>
          {metrics && (
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-gray-400)', marginTop: '4px' }}>
              Last updated: {new Date(metrics.last_updated).toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: true 
              })} · {new Date(metrics.last_updated).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          )}
        </div>
      </header>

      {/* Metrics Grid */}
      {metrics && (
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-card-label">Total tickets</div>
            <div className="metric-card-value">{metrics.total_tickets}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Open</div>
            <div className="metric-card-value primary">{metrics.open_tickets}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">In Progress</div>
            <div className="metric-card-value warning">{metrics.in_progress_tickets}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Resolved today</div>
            <div className="metric-card-value success">{metrics.resolved_today}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">SLA breached</div>
            <div className="metric-card-value error">{metrics.sla_breached}</div>
          </div>
          <div className="metric-card">
            <div className="metric-card-label">Avg resolve time</div>
            <div className="metric-card-value">{metrics.avg_resolve_time_hours}h</div>
          </div>
        </div>
      )}

      {/* Dashboard Grid */}
      <div className="dashboard-grid">
        {/* Tickets by Status */}
        <div className="dashboard-section">
          <h3 className="dashboard-section-title">Tickets by status</h3>
          <div className="status-columns">
            {ticketsByStatus.map((status) => (
              <div key={status.status} className="status-column">
                <div className="status-column-header">
                  {status.status} · <span>{status.count}</span>
                </div>
                {status.tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="ticket-card"
                    onClick={() => navigate(`/requests/${ticket.id}/assign`)}
                  >
                    <div className="ticket-card-id">
                      {ticket.id}
                      <span className={`badge badge-${ticket.priority}`} style={{ marginLeft: 'auto', fontSize: '10px' }}>
                        {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                      </span>
                    </div>
                    <div className="ticket-card-title">{ticket.title}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {/* Tickets by Priority */}
          <div className="dashboard-section">
            <h3 className="dashboard-section-title">Tickets by priority</h3>
            <div className="priority-bars">
              {priorities.map((p) => (
                <div key={p.priority} className="priority-bar">
                  <span className="priority-bar-label">{p.priority}</span>
                  <div className="priority-bar-track">
                    <div
                      className={`priority-bar-fill ${p.priority.toLowerCase()}`}
                      style={{ width: `${(p.count / maxPriorityCount) * 100}%` }}
                    />
                  </div>
                  <span className="priority-bar-count">{p.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Categories */}
          <div className="dashboard-section">
            <h3 className="dashboard-section-title">Top categories</h3>
            <div className="category-list">
              {categories.map((cat) => (
                <div key={cat.category} className="category-item">
                  <span className="icon">{CATEGORY_ICONS[cat.category] || '📋'}</span>
                  <span>{cat.category}</span>
                  <span className="count">· {cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="dashboard-grid" style={{ marginTop: 'var(--space-4)' }}>
        {/* Employee Workload */}
        <div className="dashboard-section">
          <h3 className="dashboard-section-title">Employee workload</h3>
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
              {workload.map((emp) => (
                <tr key={emp.employee_id}>
                  <td>
                    <div className="employee-cell">
                      <div className={`avatar ${getAvatarColor(emp.employee_name)}`}>
                        {getInitials(emp.employee_name)}
                      </div>
                      <span>{emp.employee_name}</span>
                    </div>
                  </td>
                  <td>{emp.status === 'On leave' ? '—' : emp.open_count}</td>
                  <td>{emp.status === 'On leave' ? '—' : emp.in_progress_count}</td>
                  <td>{emp.status === 'On leave' ? '—' : emp.resolved_count}</td>
                  <td>
                    <span className={`availability-badge ${emp.status.toLowerCase().replace(' ', '-')}`}>
                      {emp.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SLA Health & Breached */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {/* SLA Health */}
          {slaHealth && (
            <div className="dashboard-section">
              <h3 className="dashboard-section-title">SLA health</h3>
              <div className="sla-health-bars">
                <div className="sla-health-row">
                  <span className="sla-health-label">Within SLA</span>
                  <div className="sla-health-bar">
                    <div
                      className="sla-health-fill success"
                      style={{ width: `${slaHealth.within_sla_percent}%` }}
                    />
                  </div>
                  <span className="sla-health-value">{slaHealth.within_sla_percent}%</span>
                </div>
                <div className="sla-health-row">
                  <span className="sla-health-label">At risk</span>
                  <div className="sla-health-bar">
                    <div
                      className="sla-health-fill warning"
                      style={{ width: `${slaHealth.at_risk_percent}%` }}
                    />
                  </div>
                  <span className="sla-health-value">{slaHealth.at_risk_percent}%</span>
                </div>
                <div className="sla-health-row">
                  <span className="sla-health-label">Breached</span>
                  <div className="sla-health-bar">
                    <div
                      className="sla-health-fill error"
                      style={{ width: `${slaHealth.breached_percent}%` }}
                    />
                  </div>
                  <span className="sla-health-value">{slaHealth.breached_percent}%</span>
                </div>
              </div>
            </div>
          )}

          {/* Breached Tickets */}
          {breached.length > 0 && (
            <div className="breached-section">
              <div className="breached-section-title">
                <AlertTriangle size={16} /> Breached tickets
              </div>
              {breached.map((ticket) => (
                <div
                  key={ticket.ticket_id}
                  className="breached-ticket"
                  onClick={() => navigate(`/requests/${ticket.ticket_id}/assign`)}
                  style={{ cursor: 'pointer' }}
                >
                  {ticket.ticket_id} — {ticket.title} · {ticket.assignee_name} · {ticket.overdue_hours}h overdue
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
