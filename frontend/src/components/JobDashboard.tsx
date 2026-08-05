import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  TicketIcon, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp,
  RefreshCw,
  Server,
  Wifi,
  Mail,
  Monitor,
  Shield,
  Code
} from 'lucide-react';
import type { 
  DashboardMetrics, 
  TicketsByStatus, 
  TicketsByPriority,
  TopCategory,
  EmployeeWorkload,
  SLAHealth,
  BreachedTicket,
  Ticket
} from '../types';
import { 
  getDashboardMetrics,
  getTicketsByStatus,
  getTicketsByPriority,
  getTopCategories,
  getEmployeeWorkload,
  getSLAHealth,
  getBreachedTickets
} from '../api-client';

function getCategoryIcon(icon: string): React.ReactNode {
  const iconMap: Record<string, React.ReactNode> = {
    'server': <Server size={16} />,
    'wifi': <Wifi size={16} />,
    'mail': <Mail size={16} />,
    'monitor': <Monitor size={16} />,
    'shield': <Shield size={16} />,
    'code': <Code size={16} />,
    'key': <Shield size={16} />,
  };
  return iconMap[icon] || <TicketIcon size={16} />;
}

function getStatusClass(status: string): string {
  switch (status) {
    case 'Open': return 'status-open';
    case 'In Progress': return 'status-in-progress';
    case 'Resolved': return 'status-resolved';
    case 'Closed': return 'status-closed';
    default: return '';
  }
}

function getAvailabilityClass(status: string): string {
  switch (status) {
    case 'Available': return 'availability-available';
    case 'Busy': return 'availability-busy';
    case 'On Leave': return 'availability-on-leave';
    case 'Unavailable': return 'availability-unavailable';
    default: return '';
  }
}

export default function JobDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [ticketsByStatus, setTicketsByStatus] = useState<TicketsByStatus[]>([]);
  const [ticketsByPriority, setTicketsByPriority] = useState<TicketsByPriority[]>([]);
  const [topCategories, setTopCategories] = useState<TopCategory[]>([]);
  const [employeeWorkload, setEmployeeWorkload] = useState<EmployeeWorkload[]>([]);
  const [slaHealth, setSlaHealth] = useState<SLAHealth | null>(null);
  const [breachedTickets, setBreachedTickets] = useState<BreachedTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadData() {
    try {
      const [
        metricsData,
        statusData,
        priorityData,
        categoriesData,
        workloadData,
        healthData,
        breachedData
      ] = await Promise.all([
        getDashboardMetrics(),
        getTicketsByStatus(),
        getTicketsByPriority(),
        getTopCategories(5),
        getEmployeeWorkload(),
        getSLAHealth(),
        getBreachedTickets()
      ]);

      setMetrics(metricsData);
      setTicketsByStatus(statusData);
      setTicketsByPriority(priorityData);
      setTopCategories(categoriesData);
      setEmployeeWorkload(workloadData);
      setSlaHealth(healthData);
      setBreachedTickets(breachedData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleRefresh() {
    setRefreshing(true);
    loadData();
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const maxPriorityCount = Math.max(...ticketsByPriority.map(p => p.count), 1);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span className="breadcrumb-separator">/</span>
            <span>Dashboard</span>
          </div>
          <h1 className="page-title">Operations Dashboard</h1>
        </div>
        <div className="page-header-right">
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>
            Last updated: {metrics ? new Date(metrics.last_updated).toLocaleTimeString() : '--'}
          </span>
          <button 
            className="btn btn-secondary"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'spinning' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* KPI Cards */}
        <div className="metrics-grid" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-label">Total Tickets</span>
              <TicketIcon className="metric-icon" />
            </div>
            <div className="metric-value">{metrics?.total_tickets || 0}</div>
          </div>
          
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-label">Open</span>
              <TicketIcon className="metric-icon" style={{ color: 'var(--color-primary-500)' }} />
            </div>
            <div className="metric-value">{metrics?.open_tickets || 0}</div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-label">In Progress</span>
              <Clock className="metric-icon" style={{ color: 'var(--color-warning-500)' }} />
            </div>
            <div className="metric-value">{metrics?.in_progress_tickets || 0}</div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-label">Resolved Today</span>
              <CheckCircle className="metric-icon" style={{ color: 'var(--color-success-500)' }} />
            </div>
            <div className="metric-value">{metrics?.resolved_today || 0}</div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-label">SLA Breached</span>
              <AlertTriangle className="metric-icon" style={{ color: 'var(--color-error-500)' }} />
            </div>
            <div className="metric-value" style={{ color: metrics?.sla_breached ? 'var(--color-error-600)' : undefined }}>
              {metrics?.sla_breached || 0}
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-label">Avg Resolve Time</span>
              <TrendingUp className="metric-icon" />
            </div>
            <div className="metric-value">{metrics?.avg_resolve_time_hours || 0}h</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)' }}>
          {/* Left Column */}
          <div>
            {/* Tickets by Status */}
            <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="card-header">
                <h2 className="card-title">Tickets by Status</h2>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)' }}>
                  {ticketsByStatus.filter(s => s.status !== 'Closed').map(status => (
                    <div key={status.status} style={{ 
                      padding: 'var(--space-4)',
                      backgroundColor: 'var(--color-gray-50)',
                      borderRadius: 'var(--radius-lg)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                        <span className={`status-badge ${getStatusClass(status.status)}`}>
                          {status.status}
                        </span>
                        <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>{status.count}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxHeight: '200px', overflowY: 'auto' }}>
                        {status.tickets.slice(0, 5).map((ticket: Ticket) => (
                          <Link 
                            key={ticket.id}
                            to={`/requests/${ticket.id}`}
                            style={{
                              display: 'block',
                              padding: 'var(--space-2)',
                              backgroundColor: 'white',
                              borderRadius: 'var(--radius-md)',
                              fontSize: 'var(--font-size-xs)',
                              color: 'var(--color-text-primary)',
                              textDecoration: 'none',
                            }}
                          >
                            <div style={{ fontWeight: 'var(--font-weight-medium)', marginBottom: 'var(--space-1)' }}>
                              {ticket.ticket_id}
                            </div>
                            <div style={{ 
                              color: 'var(--color-text-secondary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {ticket.title}
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Employee Workload */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Employee Workload</h2>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Open</th>
                      <th>In Progress</th>
                      <th>Resolved</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeeWorkload.map(emp => (
                      <tr key={emp.employee_id}>
                        <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{emp.employee_name}</td>
                        <td>{emp.status === 'On Leave' ? '—' : emp.open_count}</td>
                        <td>{emp.status === 'On Leave' ? '—' : emp.in_progress_count}</td>
                        <td>{emp.status === 'On Leave' ? '—' : emp.resolved_count}</td>
                        <td>
                          <span className={`badge ${getAvailabilityClass(emp.status)}`}>
                            {emp.status === 'Available' ? 'Active' : emp.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div>
            {/* Tickets by Priority */}
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-header">
                <h2 className="card-title">Tickets by Priority</h2>
              </div>
              <div className="card-body">
                <div className="horizontal-bar-chart">
                  {ticketsByPriority.map(prio => (
                    <div key={prio.priority} className="horizontal-bar-item">
                      <div className="horizontal-bar-label">{prio.priority}</div>
                      <div className="horizontal-bar-container">
                        <div 
                          className="horizontal-bar"
                          style={{ 
                            width: `${Math.max((prio.count / maxPriorityCount) * 100, 10)}%`,
                            backgroundColor: prio.color
                          }}
                        >
                          {prio.count}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Categories */}
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-header">
                <h2 className="card-title">Top Categories</h2>
              </div>
              <div className="card-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  {topCategories.map(cat => (
                    <div key={cat.category_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-text-secondary)' }}>
                        {getCategoryIcon(cat.icon)}
                        <span>{cat.category_name}</span>
                      </div>
                      <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>{cat.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SLA Health */}
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-header">
                <h2 className="card-title">SLA Health</h2>
              </div>
              <div className="card-body">
                {slaHealth && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--color-success-500)' }} />
                        <span style={{ color: 'var(--color-text-secondary)' }}>Within SLA</span>
                      </div>
                      <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>{slaHealth.within_sla_percent}%</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--color-warning-500)' }} />
                        <span style={{ color: 'var(--color-text-secondary)' }}>At Risk</span>
                      </div>
                      <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>{slaHealth.at_risk_percent}%</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--color-error-500)' }} />
                        <span style={{ color: 'var(--color-text-secondary)' }}>Breached</span>
                      </div>
                      <span style={{ fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-error-600)' }}>{slaHealth.breached_percent}%</span>
                    </div>

                    {/* SLA Progress Bar */}
                    <div style={{ height: '8px', borderRadius: 'var(--radius-full)', overflow: 'hidden', display: 'flex', marginTop: 'var(--space-2)' }}>
                      <div style={{ width: `${slaHealth.within_sla_percent}%`, backgroundColor: 'var(--color-success-500)' }} />
                      <div style={{ width: `${slaHealth.at_risk_percent}%`, backgroundColor: 'var(--color-warning-500)' }} />
                      <div style={{ width: `${slaHealth.breached_percent}%`, backgroundColor: 'var(--color-error-500)' }} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Breached Tickets */}
            {breachedTickets.length > 0 && (
              <div className="card">
                <div className="card-header" style={{ backgroundColor: 'var(--color-error-50)' }}>
                  <h2 className="card-title" style={{ color: 'var(--color-error-700)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <AlertTriangle size={18} />
                    Breached Tickets
                  </h2>
                </div>
                <div className="card-body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {breachedTickets.map(ticket => (
                      <Link 
                        key={ticket.ticket_id}
                        to={`/requests/${ticket.ticket_id}`}
                        style={{
                          display: 'block',
                          padding: 'var(--space-3)',
                          backgroundColor: 'var(--color-error-50)',
                          borderRadius: 'var(--radius-md)',
                          textDecoration: 'none',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <div style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-primary)', marginBottom: 'var(--space-1)' }}>
                              {ticket.ticket_display_id}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                              {ticket.title}
                            </div>
                            {ticket.assignee_name && (
                              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: 'var(--space-1)' }}>
                                Assigned to {ticket.assignee_name}
                              </div>
                            )}
                          </div>
                          <span style={{ 
                            fontSize: 'var(--font-size-xs)',
                            fontWeight: 'var(--font-weight-medium)',
                            color: 'var(--color-error-600)',
                            whiteSpace: 'nowrap'
                          }}>
                            {ticket.overdue_hours}h overdue
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spinning {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
