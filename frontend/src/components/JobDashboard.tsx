import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  Users,
  RefreshCw,
} from 'lucide-react';
import {
  getDashboardSummary,
  getSlaHealth,
  getTicketsByStatus,
  getPriorityDistribution,
  getCategoryCounts,
  getEmployeeWorkloads,
  getBreachedTickets,
  getTickets,
} from '../api-client';
import type {
  DashboardSummary,
  SlaHealth,
  TicketsByStatus,
  PriorityDistribution,
  CategoryCount,
  EmployeeWorkload,
  TicketWithDetails,
} from '../types';

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function JobDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [slaHealth, setSlaHealth] = useState<SlaHealth | null>(null);
  const [ticketsByStatus, setTicketsByStatus] = useState<TicketsByStatus | null>(null);
  const [priorityDist, setPriorityDist] = useState<PriorityDistribution | null>(null);
  const [categoryCounts, setCategoryCounts] = useState<CategoryCount[]>([]);
  const [workloads, setWorkloads] = useState<EmployeeWorkload[]>([]);
  const [breachedTickets, setBreachedTickets] = useState<TicketWithDetails[]>([]);
  const [statusTickets, setStatusTickets] = useState<{
    open: TicketWithDetails[];
    in_progress: TicketWithDetails[];
    resolved: TicketWithDetails[];
  }>({ open: [], in_progress: [], resolved: [] });

  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 60000); // Auto-refresh every minute
    return () => clearInterval(interval);
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const [
        summaryData,
        slaData,
        statusData,
        priorityData,
        categoryData,
        workloadData,
        breachedData,
        openTickets,
        inProgressTickets,
        resolvedTickets,
      ] = await Promise.all([
        getDashboardSummary(),
        getSlaHealth(),
        getTicketsByStatus(),
        getPriorityDistribution(),
        getCategoryCounts(),
        getEmployeeWorkloads(),
        getBreachedTickets(),
        getTickets({ status: 'open', limit: 10 }),
        getTickets({ status: 'in_progress', limit: 10 }),
        getTickets({ status: 'resolved', limit: 10 }),
      ]);

      setSummary(summaryData);
      setSlaHealth(slaData);
      setTicketsByStatus(statusData);
      setPriorityDist(priorityData);
      setCategoryCounts(categoryData);
      setWorkloads(workloadData);
      setBreachedTickets(breachedData);
      setStatusTickets({
        open: openTickets.items,
        in_progress: inProgressTickets.items,
        resolved: resolvedTickets.items,
      });
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading && !summary) {
    return (
      <div className="page-container">
        <div className="loading-container" style={{ height: '60vh' }}>
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">
              Real-time overview of service desk operations
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
            <button className="btn btn-secondary" onClick={loadDashboardData} disabled={loading}>
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid mb-6">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Tickets</span>
            <div
              className="stat-card-icon"
              style={{ backgroundColor: 'var(--color-primary-100)' }}
            >
              <Ticket size={20} color="var(--color-primary-600)" />
            </div>
          </div>
          <div className="stat-card-value">{summary?.total_tickets || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Open</span>
            <div
              className="stat-card-icon"
              style={{ backgroundColor: 'var(--color-info-100)' }}
            >
              <Clock size={20} color="var(--color-info-600)" />
            </div>
          </div>
          <div className="stat-card-value">{summary?.open_tickets || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">In Progress</span>
            <div
              className="stat-card-icon"
              style={{ backgroundColor: 'var(--color-warning-100)' }}
            >
              <TrendingUp size={20} color="var(--color-warning-600)" />
            </div>
          </div>
          <div className="stat-card-value">{summary?.in_progress_tickets || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Resolved Today</span>
            <div
              className="stat-card-icon"
              style={{ backgroundColor: 'var(--color-success-100)' }}
            >
              <CheckCircle size={20} color="var(--color-success-600)" />
            </div>
          </div>
          <div className="stat-card-value">{summary?.resolved_today || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">SLA Breached</span>
            <div
              className="stat-card-icon"
              style={{ backgroundColor: 'var(--color-error-100)' }}
            >
              <XCircle size={20} color="var(--color-error-600)" />
            </div>
          </div>
          <div className="stat-card-value" style={{ color: summary?.sla_breached ? 'var(--color-error-600)' : undefined }}>
            {summary?.sla_breached || 0}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Avg Resolve Time</span>
            <div
              className="stat-card-icon"
              style={{ backgroundColor: 'var(--color-gray-100)' }}
            >
              <Clock size={20} color="var(--color-gray-600)" />
            </div>
          </div>
          <div className="stat-card-value">{summary?.avg_resolve_time_hours || 0}h</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-column">
          {/* SLA Health */}
          {slaHealth && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">SLA Health</h3>
              </div>
              <div className="card-body">
                <div className="flex gap-4">
                  <div
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: 'var(--spacing-4)',
                      backgroundColor: 'var(--color-success-50)',
                      borderRadius: 'var(--radius-lg)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 'var(--font-size-2xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-success-600)',
                      }}
                    >
                      {slaHealth.within_sla_percent}%
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-success-700)' }}>
                      Within SLA ({slaHealth.within_sla_count})
                    </div>
                  </div>
                  <div
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: 'var(--spacing-4)',
                      backgroundColor: 'var(--color-warning-50)',
                      borderRadius: 'var(--radius-lg)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 'var(--font-size-2xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-warning-600)',
                      }}
                    >
                      {slaHealth.at_risk_percent}%
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-warning-700)' }}>
                      At Risk ({slaHealth.at_risk_count})
                    </div>
                  </div>
                  <div
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: 'var(--spacing-4)',
                      backgroundColor: 'var(--color-error-50)',
                      borderRadius: 'var(--radius-lg)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 'var(--font-size-2xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-error-600)',
                      }}
                    >
                      {slaHealth.breached_percent}%
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-error-700)' }}>
                      Breached ({slaHealth.breached_count})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Kanban Board */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Tickets by Status</h3>
            </div>
            <div className="card-body" style={{ padding: 'var(--spacing-4)' }}>
              <div className="kanban-board">
                <div className="kanban-column">
                  <div className="kanban-column-header">
                    <span className="kanban-column-title">Open</span>
                    <span className="kanban-column-count">{ticketsByStatus?.open || 0}</span>
                  </div>
                  {statusTickets.open.slice(0, 5).map((ticket) => (
                    <Link key={ticket.id} to={`/assign/${ticket.id}`} className="kanban-card">
                      <div className="kanban-card-title">{ticket.title}</div>
                      <div className="kanban-card-meta">
                        <span className={`priority-badge priority-${ticket.priority}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                          {ticket.priority}
                        </span>
                        <span>{ticket.id}</span>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="kanban-column">
                  <div className="kanban-column-header">
                    <span className="kanban-column-title">In Progress</span>
                    <span className="kanban-column-count">{ticketsByStatus?.in_progress || 0}</span>
                  </div>
                  {statusTickets.in_progress.slice(0, 5).map((ticket) => (
                    <Link key={ticket.id} to={`/assign/${ticket.id}`} className="kanban-card">
                      <div className="kanban-card-title">{ticket.title}</div>
                      <div className="kanban-card-meta">
                        <span className={`priority-badge priority-${ticket.priority}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                          {ticket.priority}
                        </span>
                        <span>{ticket.id}</span>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="kanban-column">
                  <div className="kanban-column-header">
                    <span className="kanban-column-title">Resolved</span>
                    <span className="kanban-column-count">{ticketsByStatus?.resolved || 0}</span>
                  </div>
                  {statusTickets.resolved.slice(0, 5).map((ticket) => (
                    <Link key={ticket.id} to={`/assign/${ticket.id}`} className="kanban-card">
                      <div className="kanban-card-title">{ticket.title}</div>
                      <div className="kanban-card-meta">
                        <span className={`priority-badge priority-${ticket.priority}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                          {ticket.priority}
                        </span>
                        <span>{ticket.id}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Breached Tickets */}
          {breachedTickets.length > 0 && (
            <div className="card">
              <div className="card-header" style={{ backgroundColor: 'var(--color-error-50)' }}>
                <div className="flex items-center gap-2">
                  <AlertTriangle size={18} color="var(--color-error-600)" />
                  <h3 className="card-title" style={{ color: 'var(--color-error-700)' }}>
                    SLA Breached Tickets
                  </h3>
                </div>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Ticket</th>
                      <th>Assignee</th>
                      <th>Overdue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breachedTickets.slice(0, 5).map((ticket) => (
                      <tr key={ticket.id} className="ticket-row" onClick={() => window.location.href = `/assign/${ticket.id}`}>
                        <td>
                          <div className="ticket-id">{ticket.id}</div>
                          <div className="ticket-title">{ticket.title}</div>
                        </td>
                        <td>
                          {ticket.assignee_name || <span className="unassigned">Unassigned</span>}
                        </td>
                        <td>
                          <span className="sla-badge sla-breached">
                            <XCircle size={14} />
                            {ticket.overdue_duration}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="dashboard-column">
          {/* Priority Distribution */}
          {priorityDist && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Tickets by Priority</h3>
              </div>
              <div className="card-body">
                <div className="bar-chart">
                  <div className="bar-chart-row">
                    <span className="bar-chart-label">Critical</span>
                    <div className="bar-chart-track">
                      <div
                        className="bar-chart-fill"
                        style={{
                          width: `${Math.max((priorityDist.critical / (priorityDist.critical + priorityDist.high + priorityDist.medium + priorityDist.low)) * 100, 10)}%`,
                          backgroundColor: 'var(--color-error-500)',
                        }}
                      >
                        <span className="bar-chart-value">{priorityDist.critical}</span>
                      </div>
                    </div>
                  </div>
                  <div className="bar-chart-row">
                    <span className="bar-chart-label">High</span>
                    <div className="bar-chart-track">
                      <div
                        className="bar-chart-fill"
                        style={{
                          width: `${Math.max((priorityDist.high / (priorityDist.critical + priorityDist.high + priorityDist.medium + priorityDist.low)) * 100, 10)}%`,
                          backgroundColor: 'var(--color-warning-500)',
                        }}
                      >
                        <span className="bar-chart-value">{priorityDist.high}</span>
                      </div>
                    </div>
                  </div>
                  <div className="bar-chart-row">
                    <span className="bar-chart-label">Medium</span>
                    <div className="bar-chart-track">
                      <div
                        className="bar-chart-fill"
                        style={{
                          width: `${Math.max((priorityDist.medium / (priorityDist.critical + priorityDist.high + priorityDist.medium + priorityDist.low)) * 100, 10)}%`,
                          backgroundColor: 'var(--color-primary-500)',
                        }}
                      >
                        <span className="bar-chart-value">{priorityDist.medium}</span>
                      </div>
                    </div>
                  </div>
                  <div className="bar-chart-row">
                    <span className="bar-chart-label">Low</span>
                    <div className="bar-chart-track">
                      <div
                        className="bar-chart-fill"
                        style={{
                          width: `${Math.max((priorityDist.low / (priorityDist.critical + priorityDist.high + priorityDist.medium + priorityDist.low)) * 100, 10)}%`,
                          backgroundColor: 'var(--color-gray-400)',
                        }}
                      >
                        <span className="bar-chart-value">{priorityDist.low}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Top Categories */}
          {categoryCounts.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Top Categories</h3>
              </div>
              <div className="card-body">
                <div className="bar-chart">
                  {categoryCounts.slice(0, 5).map((cat) => (
                    <div key={cat.category_id} className="bar-chart-row">
                      <span className="bar-chart-label">{cat.category_name}</span>
                      <div className="bar-chart-track">
                        <div
                          className="bar-chart-fill"
                          style={{
                            width: `${Math.max((cat.count / categoryCounts[0].count) * 100, 15)}%`,
                          }}
                        >
                          <span className="bar-chart-value">{cat.count}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Employee Workload */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <Users size={18} />
                <h3 className="card-title">Employee Workload</h3>
              </div>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Open</th>
                    <th>In Prog</th>
                    <th>Resolved</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {workloads.slice(0, 6).map((emp) => (
                    <tr key={emp.employee_id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar avatar-sm">
                            {getInitials(emp.employee_name)}
                          </div>
                          <span>{emp.employee_name}</span>
                        </div>
                      </td>
                      <td>{emp.open_count}</td>
                      <td>{emp.in_progress_count}</td>
                      <td>{emp.resolved_count}</td>
                      <td>
                        <span className={`availability-badge availability-${emp.availability}`}>
                          {emp.availability.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
