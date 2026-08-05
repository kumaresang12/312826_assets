import { useState, useEffect, useCallback } from 'react';
import { 
  Ticket, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  Server, 
  Wifi, 
  Monitor, 
  Code,
  RefreshCw
} from 'lucide-react';
import {
  getDashboardMetrics,
  getTicketsByStatus,
  getTicketsByPriority,
  getTopCategories,
  getEmployeeWorkload,
  getSLAHealth,
  getBreachedTickets,
} from '../api-client';
import type {
  DashboardMetrics,
  TicketsByStatus,
  TicketsByPriority,
  TopCategory,
  EmployeeWorkload,
  SLAHealth,
  BreachedTicket,
} from '../types';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Infrastructure: <Server size={16} />,
  Network: <Wifi size={16} />,
  Hardware: <Monitor size={16} />,
  Software: <Code size={16} />,
};

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function JobDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [ticketsByStatus, setTicketsByStatus] = useState<TicketsByStatus | null>(null);
  const [ticketsByPriority, setTicketsByPriority] = useState<TicketsByPriority | null>(null);
  const [topCategories, setTopCategories] = useState<TopCategory[]>([]);
  const [employeeWorkload, setEmployeeWorkload] = useState<EmployeeWorkload[]>([]);
  const [slaHealth, setSlaHealth] = useState<SLAHealth | null>(null);
  const [breachedTickets, setBreachedTickets] = useState<BreachedTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [
        metricsData,
        statusData,
        priorityData,
        categoriesData,
        workloadData,
        healthData,
        breachedData,
      ] = await Promise.all([
        getDashboardMetrics(),
        getTicketsByStatus(),
        getTicketsByPriority(),
        getTopCategories(),
        getEmployeeWorkload(),
        getSLAHealth(),
        getBreachedTickets(),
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
  }, []);

  useEffect(() => {
    loadData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => loadData(true), 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <span className="loading-spinner"></span>
      </div>
    );
  }

  const maxStatusCount = Math.max(
    ticketsByStatus?.open || 0,
    ticketsByStatus?.in_progress || 0,
    ticketsByStatus?.resolved || 0
  );

  const maxPriorityCount = Math.max(
    ticketsByPriority?.critical || 0,
    ticketsByPriority?.high || 0,
    ticketsByPriority?.medium || 0,
    ticketsByPriority?.low || 0
  );

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Service Desk Dashboard</h1>
            <p className="page-subtitle">
              {metrics && (
                <>Last updated: {formatTime(metrics.last_updated)} · {formatDate(metrics.last_updated)}</>
              )}
            </p>
          </div>
          <button 
            className="btn btn-secondary" 
            onClick={() => loadData(true)}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'loading-spinner' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Tickets</span>
            <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-info-light)', color: 'var(--color-info)' }}>
              <Ticket />
            </div>
          </div>
          <div className="stat-card-value">{metrics?.total_tickets || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Open</span>
            <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-warning-light)', color: 'var(--color-warning)' }}>
              <Clock />
            </div>
          </div>
          <div className="stat-card-value">{metrics?.open_tickets || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">In Progress</span>
            <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-primary-50)', color: 'var(--color-primary)' }}>
              <RefreshCw />
            </div>
          </div>
          <div className="stat-card-value">{metrics?.in_progress_tickets || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Resolved Today</span>
            <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)' }}>
              <CheckCircle />
            </div>
          </div>
          <div className="stat-card-value">{metrics?.resolved_today || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">SLA Breached</span>
            <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)' }}>
              <AlertTriangle />
            </div>
          </div>
          <div className="stat-card-value" style={{ color: 'var(--color-danger)' }}>{metrics?.sla_breached || 0}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Avg. Resolve Time</span>
            <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-gray-100)', color: 'var(--color-gray-600)' }}>
              <Clock />
            </div>
          </div>
          <div className="stat-card-value">{metrics?.avg_resolve_time || 0}h</div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Tickets by Status */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tickets by Status</h3>
          </div>
          <div className="card-body">
            <div className="chart-placeholder" style={{ height: '180px' }}>
              {ticketsByStatus && (
                <>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div 
                      className="chart-bar" 
                      style={{ 
                        height: `${(ticketsByStatus.open / maxStatusCount) * 100}%`,
                        backgroundColor: 'var(--color-warning-light)',
                        margin: '0 auto',
                        maxWidth: '40px'
                      }} 
                    />
                    <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>
                      {ticketsByStatus.open}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>Open</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div 
                      className="chart-bar" 
                      style={{ 
                        height: `${(ticketsByStatus.in_progress / maxStatusCount) * 100}%`,
                        backgroundColor: 'var(--color-info-light)',
                        margin: '0 auto',
                        maxWidth: '40px'
                      }} 
                    />
                    <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>
                      {ticketsByStatus.in_progress}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>In Progress</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div 
                      className="chart-bar" 
                      style={{ 
                        height: `${(ticketsByStatus.resolved / maxStatusCount) * 100}%`,
                        backgroundColor: 'var(--color-success-light)',
                        margin: '0 auto',
                        maxWidth: '40px'
                      }} 
                    />
                    <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>
                      {ticketsByStatus.resolved}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>Resolved</div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tickets by Priority */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tickets by Priority</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {ticketsByPriority && (
                <>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>Critical</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{ticketsByPriority.critical}</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className="progress-bar-fill danger" 
                        style={{ width: `${(ticketsByPriority.critical / maxPriorityCount) * 100}%` }} 
                      />
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>High</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{ticketsByPriority.high}</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className="progress-bar-fill warning" 
                        style={{ width: `${(ticketsByPriority.high / maxPriorityCount) * 100}%` }} 
                      />
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>Medium</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{ticketsByPriority.medium}</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className="progress-bar-fill" 
                        style={{ width: `${(ticketsByPriority.medium / maxPriorityCount) * 100}%` }} 
                      />
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>Low</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{ticketsByPriority.low}</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className="progress-bar-fill success" 
                        style={{ width: `${(ticketsByPriority.low / maxPriorityCount) * 100}%` }} 
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Top Categories */}
        <div className="card third-width">
          <div className="card-header">
            <h3 className="card-title">Top Categories</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {topCategories.map((cat) => (
                <div 
                  key={cat.name} 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 'var(--space-3)',
                    padding: 'var(--space-2)',
                    backgroundColor: 'var(--color-gray-50)',
                    borderRadius: 'var(--radius-md)'
                  }}
                >
                  <div style={{ 
                    width: '32px', 
                    height: '32px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    backgroundColor: 'var(--color-white)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-gray-600)'
                  }}>
                    {CATEGORY_ICONS[cat.name] || <Server size={16} />}
                  </div>
                  <span style={{ flex: 1, fontSize: 'var(--font-size-sm)' }}>{cat.name}</span>
                  <span style={{ fontWeight: 600 }}>{cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SLA Health */}
        <div className="card third-width">
          <div className="card-header">
            <h3 className="card-title">SLA Health</h3>
          </div>
          <div className="card-body">
            {slaHealth && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <div className="status-dot status-dot-success"></div>
                  <span style={{ flex: 1, fontSize: 'var(--font-size-sm)' }}>Within SLA</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>{slaHealth.within_sla_percent}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <div className="status-dot status-dot-warning"></div>
                  <span style={{ flex: 1, fontSize: 'var(--font-size-sm)' }}>At Risk</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-warning)' }}>{slaHealth.at_risk_percent}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <div className="status-dot status-dot-danger"></div>
                  <span style={{ flex: 1, fontSize: 'var(--font-size-sm)' }}>Breached</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-danger)' }}>{slaHealth.breached_percent}%</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Breached Tickets */}
        <div className="card third-width">
          <div className="card-header">
            <h3 className="card-title">Breached Tickets</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {breachedTickets.length === 0 ? (
              <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                No breached tickets
              </div>
            ) : (
              <div style={{ maxHeight: '200px', overflow: 'auto' }}>
                {breachedTickets.map((ticket) => (
                  <div 
                    key={ticket.id} 
                    style={{ 
                      padding: 'var(--space-3) var(--space-4)',
                      borderBottom: '1px solid var(--color-gray-100)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-danger)', fontWeight: 500 }}>
                        {ticket.ticket_number}
                      </div>
                      <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-800)' }}>
                        {ticket.title.length > 30 ? ticket.title.slice(0, 30) + '...' : ticket.title}
                      </div>
                    </div>
                    <span className="badge badge-danger">{ticket.overdue_duration}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Employee Workload */}
        <div className="card full-width">
          <div className="card-header">
            <h3 className="card-title">Employee Workload</h3>
          </div>
          <div className="table-wrapper">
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
                {employeeWorkload.map((emp) => (
                  <tr key={emp.id}>
                    <td style={{ fontWeight: 500 }}>{emp.name}</td>
                    <td>{emp.open}</td>
                    <td>{emp.in_progress}</td>
                    <td>{emp.resolved}</td>
                    <td>
                      <span className={`badge ${
                        emp.status === 'Available' ? 'badge-success' :
                        emp.status === 'Busy' ? 'badge-warning' :
                        emp.status === 'On leave' ? 'badge-gray' : 'badge-danger'
                      }`}>
                        {emp.status}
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
  );
}
