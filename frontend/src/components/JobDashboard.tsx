import { useState, useEffect } from 'react';
import { 
  getDashboardSummary,
  getTicketsByStatus,
  getTicketsByPriority,
  getTicketsByCategory,
  getEmployeeWorkload,
  getSLAHealth,
  getBreachedTickets,
  getTickets
} from '../api-client';
import type { 
  DashboardSummary,
  TicketsByStatus,
  TicketsByPriority,
  CategoryTicketCount,
  EmployeeWorkload,
  SLAHealth,
  BreachedTicket,
  TicketWithDetails
} from '../types';

function JobDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [ticketsByStatus, setTicketsByStatus] = useState<TicketsByStatus | null>(null);
  const [ticketsByPriority, setTicketsByPriority] = useState<TicketsByPriority | null>(null);
  const [ticketsByCategory, setTicketsByCategory] = useState<CategoryTicketCount[]>([]);
  const [workload, setWorkload] = useState<EmployeeWorkload[]>([]);
  const [slaHealth, setSLAHealth] = useState<SLAHealth | null>(null);
  const [breachedTickets, setBreachedTickets] = useState<BreachedTicket[]>([]);
  const [tickets, setTickets] = useState<TicketWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDashboardSummary(),
      getTicketsByStatus(),
      getTicketsByPriority(),
      getTicketsByCategory(),
      getEmployeeWorkload(),
      getSLAHealth(),
      getBreachedTickets(),
      getTickets()
    ]).then(([
      summaryData,
      statusData,
      priorityData,
      categoryData,
      workloadData,
      healthData,
      breachedData,
      ticketsData
    ]) => {
      setSummary(summaryData);
      setTicketsByStatus(statusData);
      setTicketsByPriority(priorityData);
      setTicketsByCategory(categoryData);
      setWorkload(workloadData);
      setSLAHealth(healthData);
      setBreachedTickets(breachedData);
      setTickets(ticketsData);
      setLoading(false);
    }).catch(console.error);
  }, []);

  const formatLastUpdated = (dateStr: string) => {
    const date = new Date(dateStr);
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    const month = date.toLocaleString('en-US', { month: 'short' });
    const day = date.getDate();
    const year = date.getFullYear();
    return `${hour12}:${minutes} ${ampm} · ${month} ${day}, ${year}`;
  };

  const getAvatarClass = (code: string) => {
    const codeMap: Record<string, string> = {
      'JD': 'jd',
      'KP': 'kp',
      'SP': 'sp',
      'RT': 'rt',
      'AN': 'an'
    };
    return codeMap[code] || 'jd';
  };

  const getStatusClass = (status: string) => {
    const statusMap: Record<string, string> = {
      'Available': 'available',
      'Busy': 'busy',
      'On Leave': 'on-leave',
      'Active': 'available'
    };
    return statusMap[status] || 'available';
  };

  if (loading || !summary || !ticketsByStatus || !ticketsByPriority || !slaHealth) {
    return <div className="p-4">Loading...</div>;
  }

  const maxPriority = Math.max(
    ticketsByPriority.critical,
    ticketsByPriority.high,
    ticketsByPriority.medium,
    ticketsByPriority.low
  );

  // Get tickets by status for kanban view
  const openTickets = tickets.filter(t => t.status === 'Open').slice(0, 3);
  const inProgressTickets = tickets.filter(t => t.status === 'In Progress').slice(0, 3);
  const resolvedTickets = tickets.filter(t => t.status === 'Resolved').slice(0, 3);

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Job Dashboard</h1>
        <span style={{ fontSize: '12px', color: 'var(--color-gray-400)' }}>
          Last updated: {formatLastUpdated(summary.last_updated)}
        </span>
      </header>

      <div className="dashboard-grid">
        {/* Metric cards */}
        <div className="metric-card">
          <span className="metric-label">Total tickets</span>
          <span className="metric-value">{summary.total_tickets}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Open</span>
          <span className="metric-value" style={{ color: 'var(--color-primary)' }}>{summary.open_tickets}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">In Progress</span>
          <span className="metric-value" style={{ color: 'var(--color-warning)' }}>{summary.in_progress_tickets}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Resolved today</span>
          <span className="metric-value" style={{ color: 'var(--color-success)' }}>{summary.resolved_today}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">SLA breached</span>
          <span className="metric-value" style={{ color: 'var(--color-error)' }}>{summary.sla_breached}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Avg resolve time</span>
          <span className="metric-value">{summary.avg_resolve_time_hours}h</span>
        </div>

        {/* Tickets by status (Kanban) */}
        <div className="dashboard-section" style={{ gridColumn: 'span 4' }}>
          <h3 className="dashboard-section-title">Tickets by status</h3>
          <div className="kanban-columns">
            <div className="kanban-column">
              <div className="kanban-header">Open · {ticketsByStatus.open}</div>
              {openTickets.map(ticket => (
                <div key={ticket.id} className="kanban-card">
                  <span className="kanban-card-id">{ticket.ticket_number}</span>
                  <span className={`badge badge-${ticket.priority.toLowerCase()}`} style={{ marginLeft: '8px', fontSize: '10px' }}>
                    {ticket.priority}
                  </span>
                  <div className="kanban-card-title">{ticket.title.length > 30 ? ticket.title.slice(0, 30) + '...' : ticket.title}</div>
                </div>
              ))}
            </div>
            <div className="kanban-column">
              <div className="kanban-header">In Progress · {ticketsByStatus.in_progress}</div>
              {inProgressTickets.map(ticket => (
                <div key={ticket.id} className="kanban-card">
                  <span className="kanban-card-id">{ticket.ticket_number}</span>
                  <span className={`badge badge-${ticket.priority.toLowerCase()}`} style={{ marginLeft: '8px', fontSize: '10px' }}>
                    {ticket.priority}
                  </span>
                  <div className="kanban-card-title">{ticket.title.length > 30 ? ticket.title.slice(0, 30) + '...' : ticket.title}</div>
                </div>
              ))}
            </div>
            <div className="kanban-column">
              <div className="kanban-header">Resolved · {ticketsByStatus.resolved}</div>
              {resolvedTickets.map(ticket => (
                <div key={ticket.id} className="kanban-card">
                  <span className="kanban-card-id">{ticket.ticket_number}</span>
                  <span className={`badge badge-${ticket.priority.toLowerCase()}`} style={{ marginLeft: '8px', fontSize: '10px' }}>
                    {ticket.priority}
                  </span>
                  <div className="kanban-card-title">{ticket.title.length > 30 ? ticket.title.slice(0, 30) + '...' : ticket.title}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tickets by priority */}
        <div className="dashboard-section" style={{ gridColumn: 'span 2' }}>
          <h3 className="dashboard-section-title">Tickets by priority</h3>
          <div className="priority-chart">
            <div className="priority-row">
              <span className="priority-label">Critical</span>
              <div className="priority-bar-chart">
                <div 
                  className="priority-bar-fill critical" 
                  style={{ width: `${(ticketsByPriority.critical / maxPriority) * 100}%` }}
                />
              </div>
              <span className="priority-count">{ticketsByPriority.critical}</span>
            </div>
            <div className="priority-row">
              <span className="priority-label">High</span>
              <div className="priority-bar-chart">
                <div 
                  className="priority-bar-fill high" 
                  style={{ width: `${(ticketsByPriority.high / maxPriority) * 100}%` }}
                />
              </div>
              <span className="priority-count">{ticketsByPriority.high}</span>
            </div>
            <div className="priority-row">
              <span className="priority-label">Medium</span>
              <div className="priority-bar-chart">
                <div 
                  className="priority-bar-fill medium" 
                  style={{ width: `${(ticketsByPriority.medium / maxPriority) * 100}%` }}
                />
              </div>
              <span className="priority-count">{ticketsByPriority.medium}</span>
            </div>
            <div className="priority-row">
              <span className="priority-label">Low</span>
              <div className="priority-bar-chart">
                <div 
                  className="priority-bar-fill low" 
                  style={{ width: `${(ticketsByPriority.low / maxPriority) * 100}%` }}
                />
              </div>
              <span className="priority-count">{ticketsByPriority.low}</span>
            </div>
          </div>

          <h3 className="dashboard-section-title" style={{ marginTop: 'var(--space-4)' }}>Top categories</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {ticketsByCategory.map(cat => (
              <div key={cat.category_id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span>{cat.icon}</span>
                <span style={{ fontSize: '12px', color: 'var(--color-gray-700)' }}>{cat.category_name} · {cat.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Employee workload */}
        <div className="dashboard-section" style={{ gridColumn: 'span 3' }}>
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
              {workload.map(emp => (
                <tr key={emp.employee_id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <div className={`assignee-avatar ${getAvatarClass(emp.employee_code)}`}>
                        {emp.employee_code}
                      </div>
                      <span>{emp.employee_name}</span>
                    </div>
                  </td>
                  <td>{emp.status === 'On Leave' ? '—' : emp.open_count}</td>
                  <td>{emp.status === 'On Leave' ? '—' : emp.in_progress_count}</td>
                  <td>{emp.status === 'On Leave' ? '—' : emp.resolved_count}</td>
                  <td>
                    <span className={`availability-badge ${getStatusClass(emp.status === 'Available' ? 'Active' : emp.status)}`}>
                      {emp.status === 'Available' ? 'Active' : emp.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SLA Health */}
        <div className="dashboard-section" style={{ gridColumn: 'span 3' }}>
          <h3 className="dashboard-section-title">SLA health</h3>
          <div className="sla-health-chart">
            <div 
              className="sla-donut" 
              style={{
                background: `conic-gradient(
                  var(--color-success) 0% ${slaHealth.within_sla_percent}%,
                  var(--color-warning) ${slaHealth.within_sla_percent}% ${slaHealth.within_sla_percent + slaHealth.at_risk_percent}%,
                  var(--color-error) ${slaHealth.within_sla_percent + slaHealth.at_risk_percent}% 100%
                )`
              }}
            />
            <div className="sla-legend">
              <div className="sla-legend-item">
                <span className="sla-dot within" />
                <span>Within SLA</span>
                <span style={{ marginLeft: 'auto', fontWeight: 500 }}>{slaHealth.within_sla_percent}%</span>
              </div>
              <div className="sla-legend-item">
                <span className="sla-dot at-risk" />
                <span>At risk</span>
                <span style={{ marginLeft: 'auto', fontWeight: 500 }}>{slaHealth.at_risk_percent}%</span>
              </div>
              <div className="sla-legend-item">
                <span className="sla-dot breached" />
                <span>Breached</span>
                <span style={{ marginLeft: 'auto', fontWeight: 500 }}>{slaHealth.breached_percent}%</span>
              </div>
            </div>
          </div>

          <h3 className="dashboard-section-title" style={{ marginTop: 'var(--space-4)' }}>⚠ Breached tickets</h3>
          <div className="breached-list">
            {breachedTickets.length === 0 ? (
              <div style={{ color: 'var(--color-gray-400)', fontSize: '12px' }}>No breached tickets</div>
            ) : (
              breachedTickets.map(ticket => (
                <div key={ticket.ticket_id} className="breached-item">
                  {ticket.ticket_number} — {ticket.title.slice(0, 20)}... · {ticket.assignee_name || 'Unassigned'} · {ticket.overdue_hours}h overdue
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default JobDashboard;
