import { useState, useEffect } from 'react';
import { 
  getDashboardSummary, getTicketsByStatus, getTicketsByPriority, 
  getEmployeeWorkload, getSLAHealth, getBreachedTickets, getCategoryStats 
} from '../api-client';
import type { 
  DashboardSummary, Ticket, TicketsByPriority, 
  EmployeeWorkload, SLAHealth, BreachedTicket, CategoryCount 
} from '../types';

function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [ticketsByStatus, setTicketsByStatus] = useState<{ open: Ticket[]; in_progress: Ticket[]; resolved: Ticket[] } | null>(null);
  const [ticketsByPriority, setTicketsByPriority] = useState<TicketsByPriority | null>(null);
  const [workload, setWorkload] = useState<EmployeeWorkload[]>([]);
  const [slaHealth, setSlaHealth] = useState<SLAHealth | null>(null);
  const [breachedTickets, setBreachedTickets] = useState<BreachedTicket[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [summaryData, statusData, priorityData, workloadData, slaData, breachedData, categoryData] = await Promise.all([
        getDashboardSummary(),
        getTicketsByStatus(),
        getTicketsByPriority(),
        getEmployeeWorkload(),
        getSLAHealth(),
        getBreachedTickets(),
        getCategoryStats()
      ]);
      setSummary(summaryData);
      setTicketsByStatus(statusData);
      setTicketsByPriority(priorityData);
      setWorkload(workloadData);
      setSlaHealth(slaData);
      setBreachedTickets(breachedData);
      setCategories(categoryData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) +
           ' · ' + date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getAvatarColor = (_name: string, index: number) => {
    const colors = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5'];
    return colors[index % colors.length];
  };

  const getPriorityBadgeClass = (priority: string) => {
    const classes: Record<string, string> = {
      'Critical': 'badge-critical',
      'High': 'badge-high',
      'Medium': 'badge-medium',
      'Low': 'badge-low',
    };
    return classes[priority] || 'badge-low';
  };

  if (loading) {
    return (
      <div className="page-content">
        <div className="text-center text-muted" style={{ padding: '40px' }}>Loading...</div>
      </div>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Job Dashboard</h1>
        </div>
        <div className="page-header-right">
          <span className="text-light" style={{ fontSize: 'var(--font-size-base)' }}>
            Last updated: {summary ? formatTime(summary.last_updated) : '—'}
          </span>
        </div>
      </header>

      <div className="page-content">
        {/* KPI Cards */}
        <div className="flex gap-4 mb-4" style={{ flexWrap: 'wrap' }}>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Total tickets</div>
            <div className="kpi-value">{summary?.total_tickets || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Open</div>
            <div className="kpi-value primary">{summary?.open_tickets || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">In Progress</div>
            <div className="kpi-value warning">{summary?.in_progress_tickets || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Resolved today</div>
            <div className="kpi-value success">{summary?.resolved_today || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">SLA breached</div>
            <div className="kpi-value danger">{summary?.sla_breached || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Avg resolve time</div>
            <div className="kpi-value">{summary?.avg_resolve_time || 0}h</div>
          </div>
        </div>

        <div className="flex gap-4" style={{ alignItems: 'flex-start' }}>
          {/* Left Column */}
          <div className="card" style={{ flex: '1 1 620px' }}>
            <div className="card-header">
              <h3 className="card-title">Tickets by status</h3>
            </div>
            <div className="card-body">
              {/* Status Tabs */}
              <div className="status-board">
                {/* Open */}
                <div className="status-column">
                  <div className="status-column-header open">
                    Open · {ticketsByStatus?.open.length || 0}
                  </div>
                  {ticketsByStatus?.open.slice(0, 3).map(ticket => (
                    <div key={ticket.id} className="status-card">
                      <div className="status-card-id">{ticket.ticket_number}</div>
                      <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`} style={{ marginBottom: 'var(--spacing-1)' }}>
                        {ticket.priority}
                      </span>
                      <div className="status-card-title">{ticket.title.substring(0, 30)}...</div>
                    </div>
                  ))}
                </div>

                {/* In Progress */}
                <div className="status-column">
                  <div className="status-column-header in-progress">
                    In Progress · {ticketsByStatus?.in_progress.length || 0}
                  </div>
                  {ticketsByStatus?.in_progress.slice(0, 3).map(ticket => (
                    <div key={ticket.id} className={`status-card ${ticket.priority === 'Critical' ? 'breached' : ''}`}>
                      <div className="status-card-id">{ticket.ticket_number}</div>
                      <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`} style={{ marginBottom: 'var(--spacing-1)' }}>
                        {ticket.priority}
                      </span>
                      <div className="status-card-title">{ticket.title.substring(0, 30)}...</div>
                    </div>
                  ))}
                </div>

                {/* Resolved */}
                <div className="status-column">
                  <div className="status-column-header resolved">
                    Resolved · {ticketsByStatus?.resolved.length || 0}
                  </div>
                  {ticketsByStatus?.resolved.slice(0, 2).map(ticket => (
                    <div key={ticket.id} className="status-card done">
                      <div className="status-card-id" style={{ color: 'var(--color-text-muted)' }}>{ticket.ticket_number}</div>
                      <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`} style={{ marginBottom: 'var(--spacing-1)' }}>
                        {ticket.priority}
                      </span>
                      <div className="status-card-title">{ticket.title.substring(0, 30)}...</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Priority Chart */}
              <div style={{ marginTop: 'var(--spacing-6)' }}>
                <h4 style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-3)' }}>
                  Tickets by priority
                </h4>
                <div className="flex flex-col gap-2">
                  {[
                    { label: 'Critical', value: ticketsByPriority?.critical || 0, color: 'danger', max: 20 },
                    { label: 'High', value: ticketsByPriority?.high || 0, color: 'high', max: 20 },
                    { label: 'Medium', value: ticketsByPriority?.medium || 0, color: 'warning', max: 20 },
                    { label: 'Low', value: ticketsByPriority?.low || 0, color: 'low', max: 20 },
                  ].map(item => (
                    <div key={item.label} className="flex items-center gap-3">
                      <span style={{ width: '50px', fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)' }}>
                        {item.label}
                      </span>
                      <div className="progress-bar" style={{ flex: 1, maxWidth: '400px' }}>
                        <div 
                          className={`progress-bar-fill ${item.color === 'high' ? 'high' : item.color === 'low' ? 'low' : item.color}`} 
                          style={{ width: `${(item.value / item.max) * 100}%` }}
                        />
                      </div>
                      <span style={{ 
                        fontSize: 'var(--font-size-md)', 
                        color: item.color === 'danger' ? 'var(--color-sla-breached)' : 
                               item.color === 'high' ? '#F97316' :
                               item.color === 'warning' ? 'var(--color-sla-risk)' : 'var(--color-text-muted)'
                      }}>
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Categories */}
              <div style={{ marginTop: 'var(--spacing-6)' }}>
                <h4 style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-3)' }}>
                  Top categories
                </h4>
                <div className="flex gap-2">
                  {categories.slice(0, 4).map((cat, index) => {
                    const bgColors = ['var(--color-primary-bg)', '#FEF9C3', '#F0FDF4', '#FFF7ED'];
                    const textColors = ['var(--color-primary-dark)', 'var(--color-sla-risk-text)', 'var(--color-sla-ok-text)', '#92400E'];
                    return (
                      <div 
                        key={cat.category}
                        style={{ 
                          background: bgColors[index % 4], 
                          padding: 'var(--spacing-2) var(--spacing-3)',
                          borderRadius: 'var(--radius-md)',
                          textAlign: 'center',
                          flex: 1
                        }}
                      >
                        <div style={{ fontSize: '18px' }}>{cat.icon}</div>
                        <div style={{ fontSize: 'var(--font-size-md)', color: textColors[index % 4] }}>
                          {cat.category.substring(0, 8)} · {cat.count}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-4" style={{ flex: '1 1 560px' }}>
            {/* Employee Workload */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Employee workload</h3>
              </div>
              <div className="table-container">
                <table className="table">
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
                    {workload.map((emp, index) => (
                      <tr key={emp.employee_id} style={{ background: emp.status === 'On leave' ? 'var(--color-bg)' : undefined }}>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className={`avatar avatar-md ${getAvatarColor(emp.employee_name, index)}`}>
                              {emp.initials}
                            </div>
                            <span style={{ color: emp.status === 'On leave' ? 'var(--color-text-light)' : undefined }}>
                              {emp.employee_name}
                            </span>
                          </div>
                        </td>
                        <td style={{ color: emp.status === 'On leave' ? '#D1D5DB' : 'var(--color-text-secondary)' }}>
                          {emp.status === 'On leave' ? '—' : emp.open_tickets}
                        </td>
                        <td style={{ color: emp.status === 'On leave' ? '#D1D5DB' : 'var(--color-text-secondary)' }}>
                          {emp.status === 'On leave' ? '—' : emp.in_progress_tickets}
                        </td>
                        <td style={{ color: emp.status === 'On leave' ? '#D1D5DB' : 'var(--color-sla-ok)' }}>
                          {emp.status === 'On leave' ? '—' : emp.resolved_tickets}
                        </td>
                        <td>
                          <span className={`badge badge-${emp.status === 'On leave' ? 'on-leave' : emp.status === 'Busy' ? 'busy' : 'available'}`}>
                            {emp.status === 'On leave' ? 'On leave' : emp.status === 'Available' ? 'Active' : emp.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SLA Health */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">SLA health</h3>
              </div>
              <div className="card-body">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span style={{ width: '80px', fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)' }}>
                      Within SLA
                    </span>
                    <div className="progress-bar" style={{ flex: 1 }}>
                      <div className="progress-bar-fill success" style={{ width: `${slaHealth?.within_sla_percent || 0}%` }} />
                    </div>
                    <span style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-sla-ok-text)', width: '40px' }}>
                      {slaHealth?.within_sla_percent || 0}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span style={{ width: '80px', fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)' }}>
                      At risk
                    </span>
                    <div className="progress-bar" style={{ flex: 1 }}>
                      <div className="progress-bar-fill warning" style={{ width: `${slaHealth?.at_risk_percent || 0}%` }} />
                    </div>
                    <span style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-sla-risk-text)', width: '40px' }}>
                      {slaHealth?.at_risk_percent || 0}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span style={{ width: '80px', fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)' }}>
                      Breached
                    </span>
                    <div className="progress-bar" style={{ flex: 1 }}>
                      <div className="progress-bar-fill danger" style={{ width: `${slaHealth?.breached_percent || 0}%` }} />
                    </div>
                    <span style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-sla-breached-text)', width: '40px' }}>
                      {slaHealth?.breached_percent || 0}%
                    </span>
                  </div>
                </div>

                {/* Breached Tickets List */}
                {breachedTickets.length > 0 && (
                  <div className="alert alert-danger" style={{ marginTop: 'var(--spacing-4)' }}>
                    <div style={{ fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--spacing-2)', fontSize: 'var(--font-size-md)' }}>
                      ⚠ Breached tickets
                    </div>
                    {breachedTickets.map(ticket => (
                      <div key={ticket.id} style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-1)' }}>
                        {ticket.ticket_number} — {ticket.title} · {ticket.assignee_name} · {ticket.overdue_duration}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
