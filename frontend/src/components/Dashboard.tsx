import { useState, useEffect, useCallback } from 'react';
import { getDashboardSummary, getSLAHealth, getBreachedTickets, getTickets, getEmployees } from '../api-client';
import type { DashboardSummary, SLAHealth, BreachedTicket, TicketWithDetails, EmployeeWithStats } from '../types';

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [slaHealth, setSlaHealth] = useState<SLAHealth | null>(null);
  const [breachedTickets, setBreachedTickets] = useState<BreachedTicket[]>([]);
  const [tickets, setTickets] = useState<TicketWithDetails[]>([]);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const loadData = useCallback(async () => {
    try {
      const [summaryData, slaData, breachedData, ticketsData, employeesData] = await Promise.all([
        getDashboardSummary(),
        getSLAHealth(),
        getBreachedTickets(),
        getTickets(),
        getEmployees(),
      ]);
      
      setSummary(summaryData);
      setSlaHealth(slaData);
      setBreachedTickets(breachedData);
      setTickets(ticketsData);
      setEmployees(employeesData);
      setLastUpdated(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
      setLoading(false);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    // Auto-refresh every 60 seconds
    const interval = setInterval(loadData, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  const formatDate = () => {
    const now = new Date();
    const month = now.toLocaleDateString('en-US', { month: 'short' });
    const day = now.getDate();
    const year = now.getFullYear();
    return `${month} ${day}, ${year}`;
  };

  // Group tickets by status
  const openTickets = tickets.filter(t => t.status === 'Open').slice(0, 3);
  const inProgressTickets = tickets.filter(t => t.status === 'In Progress').slice(0, 3);
  const resolvedTickets = tickets.filter(t => t.status === 'Resolved').slice(0, 2);

  // Priority distribution
  const priorityData = [
    { label: 'Critical', count: tickets.filter(t => t.priority === 'Critical').length, color: 'var(--color-critical)' },
    { label: 'High', count: tickets.filter(t => t.priority === 'High').length, color: 'var(--color-high)' },
    { label: 'Medium', count: tickets.filter(t => t.priority === 'Medium').length, color: 'var(--color-medium)' },
    { label: 'Low', count: tickets.filter(t => t.priority === 'Low').length, color: 'var(--color-low)' },
  ];
  const maxPriorityCount = Math.max(...priorityData.map(p => p.count), 1);

  // Category distribution
  const categoryData = [
    { icon: '🖥', name: 'Infra', count: tickets.filter(t => t.category_name === 'Infrastructure').length },
    { icon: '🌐', name: 'Network', count: tickets.filter(t => t.category_name === 'Network').length },
    { icon: '💻', name: 'Software', count: tickets.filter(t => t.category_name === 'Software').length },
    { icon: '🖨', name: 'Hardware', count: tickets.filter(t => t.category_name === 'Hardware').length },
  ].sort((a, b) => b.count - a.count);

  // Employee workload
  const employeeWorkload = employees.map(emp => {
    const empTickets = tickets.filter(t => t.assignee_id === emp.id);
    return {
      id: emp.id,
      name: emp.name,
      initials: emp.initials,
      avatar_color: emp.avatar_color,
      open: empTickets.filter(t => t.status === 'Open').length,
      inProgress: empTickets.filter(t => t.status === 'In Progress').length,
      resolved: empTickets.filter(t => t.status === 'Resolved').length,
      status: emp.availability,
    };
  });

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Job Dashboard</h1>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p>Loading dashboard...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">Job Dashboard</h1>
        <span className="dashboard-updated">
          Last updated: {lastUpdated} · {formatDate()}
        </span>
      </header>

      <div className="dashboard-page">
        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Total tickets</div>
            <div className="kpi-value">{summary?.total_tickets ?? 0}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Open</div>
            <div className="kpi-value kpi-value-primary">{summary?.open_count ?? 0}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">In Progress</div>
            <div className="kpi-value kpi-value-warning">{summary?.in_progress_count ?? 0}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Resolved today</div>
            <div className="kpi-value kpi-value-success">{summary?.resolved_today ?? 0}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">SLA breached</div>
            <div className="kpi-value kpi-value-danger">{summary?.sla_breached ?? 0}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Avg resolve time</div>
            <div className="kpi-value">{summary?.avg_resolve_time ?? 0}h</div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="dashboard-grid">
          {/* Kanban Section */}
          <div className="kanban-section">
            <h2 className="kanban-title">Tickets by status</h2>
            <div className="kanban-columns">
              <div className="kanban-column">
                <div className="kanban-column-header">Open · {tickets.filter(t => t.status === 'Open').length}</div>
                {openTickets.map(ticket => (
                  <div key={ticket.id} className="kanban-card">
                    <div className="kanban-card-id">
                      {ticket.id} <span className={`badge badge-${ticket.priority.toLowerCase()}`} style={{ marginLeft: '4px', fontSize: '9px', padding: '2px 6px' }}>{ticket.priority}</span>
                    </div>
                    <div className="kanban-card-title">{ticket.title.slice(0, 30)}{ticket.title.length > 30 ? '...' : ''}</div>
                  </div>
                ))}
              </div>
              <div className="kanban-column">
                <div className="kanban-column-header">In Progress · {tickets.filter(t => t.status === 'In Progress').length}</div>
                {inProgressTickets.map(ticket => (
                  <div key={ticket.id} className="kanban-card">
                    <div className="kanban-card-id">
                      {ticket.id} <span className={`badge badge-${ticket.priority.toLowerCase()}`} style={{ marginLeft: '4px', fontSize: '9px', padding: '2px 6px' }}>{ticket.priority}</span>
                    </div>
                    <div className="kanban-card-title">{ticket.title.slice(0, 30)}{ticket.title.length > 30 ? '...' : ''}</div>
                  </div>
                ))}
              </div>
              <div className="kanban-column">
                <div className="kanban-column-header">Resolved · {tickets.filter(t => t.status === 'Resolved').length}</div>
                {resolvedTickets.map(ticket => (
                  <div key={ticket.id} className="kanban-card">
                    <div className="kanban-card-id">
                      {ticket.id} <span className={`badge badge-${ticket.priority.toLowerCase()}`} style={{ marginLeft: '4px', fontSize: '9px', padding: '2px 6px' }}>{ticket.priority}</span>
                    </div>
                    <div className="kanban-card-title">{ticket.title.slice(0, 30)}{ticket.title.length > 30 ? '...' : ''}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side Panels */}
          <div className="side-panels">
            {/* Priority Distribution */}
            <div className="panel">
              <h3 className="panel-title">Tickets by priority</h3>
              {priorityData.map(p => (
                <div key={p.label} className="priority-bar">
                  <span className="priority-label">{p.label}</span>
                  <div className="priority-bar-fill">
                    <div 
                      className="priority-bar-fill-inner" 
                      style={{ 
                        width: `${(p.count / maxPriorityCount) * 100}%`,
                        backgroundColor: p.color 
                      }} 
                    />
                  </div>
                  <span className="priority-count">{p.count}</span>
                </div>
              ))}
            </div>

            {/* Top Categories */}
            <div className="panel">
              <h3 className="panel-title">Top categories</h3>
              {categoryData.map(cat => (
                <div key={cat.name} className="category-item">
                  <span className="category-icon">{cat.icon}</span>
                  <span>{cat.name} · {cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Employee Workload & SLA Health */}
        <div className="dashboard-grid">
          {/* Employee Workload */}
          <div className="panel">
            <h3 className="panel-title">Employee workload</h3>
            <table className="table workload-table">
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
                {employeeWorkload.map(emp => (
                  <tr key={emp.id}>
                    <td>
                      <div className="ticket-assignee">
                        <span className="avatar avatar-md" style={{ backgroundColor: emp.avatar_color }}>
                          {emp.initials}
                        </span>
                        <span>{emp.name}</span>
                      </div>
                    </td>
                    <td>{emp.status === 'On leave' ? '—' : emp.open}</td>
                    <td>{emp.status === 'On leave' ? '—' : emp.inProgress}</td>
                    <td>{emp.status === 'On leave' ? '—' : emp.resolved}</td>
                    <td>
                      <span className={emp.status === 'Available' ? 'text-success' : emp.status === 'Busy' ? 'text-warning' : 'text-muted'}>
                        {emp.status === 'Available' ? 'Active' : emp.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* SLA Health & Breached */}
          <div className="side-panels">
            <div className="panel">
              <h3 className="panel-title">SLA health</h3>
              <div className="sla-health-bars">
                <div className="sla-bar">
                  <span className="sla-bar-label">Within SLA</span>
                  <span className="sla-bar-value text-success">{slaHealth?.within_sla_percent ?? 0}%</span>
                </div>
                <div className="sla-bar">
                  <span className="sla-bar-label">At risk</span>
                  <span className="sla-bar-value text-warning">{slaHealth?.at_risk_percent ?? 0}%</span>
                </div>
                <div className="sla-bar">
                  <span className="sla-bar-label">Breached</span>
                  <span className="sla-bar-value text-danger">{slaHealth?.breached_percent ?? 0}%</span>
                </div>
              </div>
            </div>

            <div className="panel">
              <h3 className="panel-title" style={{ color: 'var(--color-critical)' }}>⚠ Breached tickets</h3>
              <div className="breached-list">
                {breachedTickets.length === 0 ? (
                  <p className="text-muted">No breached tickets</p>
                ) : (
                  breachedTickets.map(t => (
                    <div key={t.ticket_id} className="breached-item">
                      {t.ticket_id} — {t.title.slice(0, 20)}{t.title.length > 20 ? '...' : ''} · {t.assignee_name || 'Unassigned'} · {t.overdue_hours}h overdue
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
