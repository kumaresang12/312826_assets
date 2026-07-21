import { useState, useEffect } from 'react';
import {
  getDashboardSummary,
  getTicketsByStatus,
  getTicketsByPriority,
  getTopCategories,
  getEmployeeWorkload,
  getSLAHealth,
  getBreachedTickets,
} from '../api-client';
import type {
  DashboardSummary,
  StatusDistribution,
  PriorityDistribution,
  CategoryCount,
  EmployeeWorkload,
  SLAHealth,
  BreachedTicket,
} from '../types';

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [statusDist, setStatusDist] = useState<StatusDistribution[]>([]);
  const [priorityDist, setPriorityDist] = useState<PriorityDistribution[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [workload, setWorkload] = useState<EmployeeWorkload[]>([]);
  const [slaHealth, setSlaHealth] = useState<SLAHealth | null>(null);
  const [breached, setBreached] = useState<BreachedTicket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5 * 60 * 1000); // Refresh every 5 minutes
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [
        summaryData,
        statusData,
        priorityData,
        categoryData,
        workloadData,
        slaData,
        breachedData,
      ] = await Promise.all([
        getDashboardSummary(),
        getTicketsByStatus(),
        getTicketsByPriority(),
        getTopCategories(),
        getEmployeeWorkload(),
        getSLAHealth(),
        getBreachedTickets(),
      ]);
      setSummary(summaryData);
      setStatusDist(statusData);
      setPriorityDist(priorityData);
      setCategories(categoryData);
      setWorkload(workloadData);
      setSlaHealth(slaData);
      setBreached(breachedData);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }) + ' · ' + date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'open': return 'Open';
      case 'in_progress': return 'In Progress';
      case 'resolved': return 'Resolved';
      case 'closed': return 'Closed';
      default: return status;
    }
  };

  const getStatusBarClass = (status: string) => {
    switch (status) {
      case 'open': return 'open';
      case 'in_progress': return 'in-progress';
      case 'resolved': return 'resolved';
      default: return '';
    }
  };

  const getPriorityLabel = (priority: string) => {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  };

  const getAvailabilityLabel = (availability: string) => {
    switch (availability) {
      case 'available': return 'Active';
      case 'busy': return 'Busy';
      case 'on_leave': return 'On leave';
      default: return availability;
    }
  };

  const getAvatarClass = (name: string): string => {
    const colors = ['avatar-primary', 'avatar-success', 'avatar-pink'];
    const index = name.charCodeAt(0) % colors.length;
    return `avatar avatar-md ${colors[index]}`;
  };

  const totalStatusCount = statusDist
    .filter(s => s.status !== 'closed')
    .reduce((sum, s) => sum + s.count, 0);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <>
      <div className="dashboard-header">
        <h1 className="page-title">Job Dashboard</h1>
        {summary && (
          <span className="dashboard-timestamp">
            Last updated: {formatTime(summary.last_updated)}
          </span>
        )}
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total tickets</div>
          <div className="kpi-value">{summary?.total_tickets || 0}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Open</div>
          <div className="kpi-value" style={{ color: 'var(--color-primary)' }}>
            {summary?.open_tickets || 0}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">In Progress</div>
          <div className="kpi-value" style={{ color: 'var(--color-warning)' }}>
            {summary?.in_progress_tickets || 0}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Resolved today</div>
          <div className="kpi-value" style={{ color: 'var(--color-success)' }}>
            {summary?.resolved_today || 0}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">SLA breached</div>
          <div className="kpi-value" style={{ color: 'var(--color-error)' }}>
            {summary?.sla_breached || 0}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Avg resolve time</div>
          <div className="kpi-value">{summary?.avg_resolve_time || 0}h</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h3 className="dashboard-card-title">Tickets by status</h3>
          <div className="status-chart">
            {statusDist.filter(s => s.status !== 'closed').map(item => (
              <div key={item.status} className="status-bar">
                <span className="status-bar-label">{getStatusLabel(item.status)} · {item.count}</span>
                <div className="status-bar-track">
                  <div
                    className={`status-bar-fill ${getStatusBarClass(item.status)}`}
                    style={{ width: `${(item.count / totalStatusCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-card">
          <h3 className="dashboard-card-title">Tickets by priority</h3>
          <div className="priority-list">
            {priorityDist.map(item => (
              <div key={item.priority} className="priority-item">
                <span className="priority-label">{getPriorityLabel(item.priority)}</span>
                <span className="priority-count">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-card">
          <h3 className="dashboard-card-title">Top categories</h3>
          <div className="category-list">
            {categories.map(item => (
              <div key={item.category} className="category-item">
                <span className="category-icon">{item.icon}</span>
                <span>{item.category.split(' ')[0]} · {item.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-card" style={{ gridColumn: 'span 2' }}>
          <h3 className="dashboard-card-title">Employee workload</h3>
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
                <tr key={emp.id}>
                  <td>
                    <div className="workload-employee">
                      <span className={getAvatarClass(emp.name)}>{emp.initials}</span>
                      <span>{emp.name}</span>
                    </div>
                  </td>
                  <td>{emp.availability === 'on_leave' ? '—' : emp.open_tickets}</td>
                  <td>{emp.availability === 'on_leave' ? '—' : emp.in_progress_tickets}</td>
                  <td>{emp.availability === 'on_leave' ? '—' : emp.resolved_tickets}</td>
                  <td>
                    <span className={`availability-badge ${emp.availability}`}>
                      {getAvailabilityLabel(emp.availability)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="dashboard-card">
          <h3 className="dashboard-card-title">SLA health</h3>
          {slaHealth && (
            <>
              <div className="sla-health">
                <div className="sla-health-item">
                  <div className="sla-health-value" style={{ color: 'var(--color-success)' }}>
                    {slaHealth.within_sla_percent}%
                  </div>
                  <div className="sla-health-label">Within SLA</div>
                </div>
                <div className="sla-health-item">
                  <div className="sla-health-value" style={{ color: 'var(--color-warning)' }}>
                    {slaHealth.at_risk_percent}%
                  </div>
                  <div className="sla-health-label">At risk</div>
                </div>
                <div className="sla-health-item">
                  <div className="sla-health-value" style={{ color: 'var(--color-error)' }}>
                    {slaHealth.breached_percent}%
                  </div>
                  <div className="sla-health-label">Breached</div>
                </div>
              </div>

              {breached.length > 0 && (
                <>
                  <h4 style={{ fontSize: 12, color: 'var(--color-error)', marginBottom: 8 }}>
                    ⚠ Breached tickets
                  </h4>
                  <div className="breached-list">
                    {breached.map(ticket => (
                      <div key={ticket.id} className="breached-item">
                        {ticket.ticket_number} — {ticket.title.substring(0, 20)}...
                        · {ticket.assignee_name || 'Unassigned'}
                        · {ticket.overdue_hours}h overdue
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
