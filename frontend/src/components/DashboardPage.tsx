import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Users,
  AlertTriangle,
  CircleDot,
} from 'lucide-react';
import {
  getAdminDashboard,
  getAgentDashboard,
  getEmployeeDashboard,
} from '../api-client';
import type {
  User,
  DashboardMetrics,
  AgentDashboardMetrics,
  EmployeeDashboardMetrics,
  Request,
} from '../types';

interface DashboardPageProps {
  user: User;
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getStatusBadgeClass(status: string): string {
  return `badge badge-${status.replace('_', '-')}`;
}

function getPriorityBadgeClass(priority: string): string {
  return `badge badge-${priority}`;
}

function getSLABadgeClass(slaStatus: string): string {
  return `badge badge-${slaStatus.replace('_', '-')}`;
}

function RequestList({ requests, title }: { requests: Request[]; title: string }) {
  if (requests.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{title}</h3>
        </div>
        <div className="card-body">
          <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
            <div className="empty-state-icon">
              <FileText size={24} />
            </div>
            <p className="empty-state-description">No requests to display</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">{title}</h3>
      </div>
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>Subject</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="clickable">
                <td className="primary">
                  <Link to={`/requests/${request.id}`}>{request.ticket_id}</Link>
                </td>
                <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {request.subject}
                </td>
                <td>
                  <span className={getStatusBadgeClass(request.status)}>
                    {request.status.replace('_', ' ')}
                  </span>
                </td>
                <td>
                  <span className={getPriorityBadgeClass(request.priority)}>
                    {request.priority}
                  </span>
                </td>
                <td>{formatDate(request.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminDashboard({ metrics }: { metrics: DashboardMetrics }) {
  return (
    <>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <FileText size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Open Requests</div>
            <div className="stat-value">{metrics.total_open}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon info">
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{metrics.total_in_progress}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">
            <AlertCircle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Pending</div>
            <div className="stat-value">{metrics.total_pending}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">
            <CheckCircle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Resolved</div>
            <div className="stat-value">{metrics.total_resolved}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-6)', marginTop: 'var(--spacing-6)' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">SLA Compliance</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>Today</span>
                <span style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', color: metrics.sla_compliance_today >= 90 ? 'var(--color-success-600)' : 'var(--color-warning-600)' }}>
                  {metrics.sla_compliance_today.toFixed(1)}%
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>This Week</span>
                <span style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', color: metrics.sla_compliance_week >= 90 ? 'var(--color-success-600)' : 'var(--color-warning-600)' }}>
                  {metrics.sla_compliance_week.toFixed(1)}%
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>This Month</span>
                <span style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', color: metrics.sla_compliance_month >= 90 ? 'var(--color-success-600)' : 'var(--color-warning-600)' }}>
                  {metrics.sla_compliance_month.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Requests by Category</h3>
          </div>
          <div className="card-body">
            <div className="bar-chart">
              {Object.entries(metrics.requests_by_category).map(([category, count]) => {
                const max = Math.max(...Object.values(metrics.requests_by_category));
                const percentage = max > 0 ? (count / max) * 100 : 0;
                return (
                  <div key={category} className="bar-item">
                    <div className="bar-label" style={{ width: '150px' }}>{category}</div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${percentage}%` }} />
                    </div>
                    <div className="bar-value">{count}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 'var(--spacing-6)' }}>
        <RequestList requests={metrics.recent_requests} title="Recent Requests" />
      </div>
    </>
  );
}

function AgentDashboard({ metrics }: { metrics: AgentDashboardMetrics }) {
  return (
    <>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <FileText size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Unassigned</div>
            <div className="stat-value">{metrics.unassigned_count}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon info">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Assigned to Me</div>
            <div className="stat-value">{metrics.assigned_to_me}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Approaching SLA</div>
            <div className="stat-value">{metrics.approaching_sla}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon danger">
            <AlertCircle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">SLA Breached</div>
            <div className="stat-value">{metrics.breached_sla}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-6)', marginTop: 'var(--spacing-6)' }}>
        <div className="stat-card">
          <div className="stat-icon success">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Resolved Today</div>
            <div className="stat-value">{metrics.resolved_today}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">
            <CheckCircle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Resolved This Week</div>
            <div className="stat-value">{metrics.resolved_week}</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 'var(--spacing-6)' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Urgent Requests (Sorted by SLA)</h3>
          </div>
          {metrics.urgent_requests.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>SLA Status</th>
                    <th>Resolution Due</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.urgent_requests.map((request) => (
                    <tr key={request.id} className="clickable">
                      <td className="primary">
                        <Link to={`/requests/${request.id}`}>{request.ticket_id}</Link>
                      </td>
                      <td style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {request.subject}
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(request.status)}>
                          {request.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={getPriorityBadgeClass(request.priority)}>
                          {request.priority}
                        </span>
                      </td>
                      <td>
                        <span className={getSLABadgeClass(request.sla_status)}>
                          {request.sla_status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        {request.sla_resolution_due
                          ? formatDate(request.sla_resolution_due)
                          : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card-body">
              <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                <div className="empty-state-icon">
                  <CheckCircle size={24} />
                </div>
                <p className="empty-state-description">No urgent requests!</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function EmployeeDashboard({ metrics }: { metrics: EmployeeDashboardMetrics }) {
  return (
    <>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <CircleDot size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Open Requests</div>
            <div className="stat-value">{metrics.open_count}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon info">
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{metrics.in_progress_count}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">
            <CheckCircle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Resolved (30 days)</div>
            <div className="stat-value">{metrics.resolved_count}</div>
          </div>
        </div>
      </div>

      {metrics.requests_needing_action.length > 0 && (
        <div style={{ marginTop: 'var(--spacing-6)' }}>
          <div className="card" style={{ borderColor: 'var(--color-warning-200)', backgroundColor: 'var(--color-warning-50)' }}>
            <div className="card-header" style={{ borderColor: 'var(--color-warning-200)' }}>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <AlertTriangle size={18} style={{ color: 'var(--color-warning-600)' }} />
                Action Required
              </h3>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.requests_needing_action.map((request) => (
                    <tr key={request.id} className="clickable">
                      <td className="primary">
                        <Link to={`/requests/${request.id}`}>{request.ticket_id}</Link>
                      </td>
                      <td>{request.subject}</td>
                      <td>
                        <span className={getStatusBadgeClass(request.status)}>
                          {request.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>{formatDate(request.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div style={{ marginTop: 'var(--spacing-6)' }}>
        <RequestList requests={metrics.recent_requests} title="My Recent Requests" />
      </div>
    </>
  );
}

export default function DashboardPage({ user }: DashboardPageProps) {
  const [adminMetrics, setAdminMetrics] = useState<DashboardMetrics | null>(null);
  const [agentMetrics, setAgentMetrics] = useState<AgentDashboardMetrics | null>(null);
  const [employeeMetrics, setEmployeeMetrics] = useState<EmployeeDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setIsLoading(true);
        if (user.role === 'admin') {
          const data = await getAdminDashboard();
          setAdminMetrics(data);
        } else if (user.role === 'agent') {
          const data = await getAgentDashboard(user.id);
          setAgentMetrics(data);
        } else {
          const data = await getEmployeeDashboard(user.id);
          setEmployeeMetrics(data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboard();
  }, [user.id, user.role]);

  if (isLoading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertCircle size={24} />
            </div>
            <h3 className="empty-state-title">Error Loading Dashboard</h3>
            <p className="empty-state-description">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {user.role === 'admin' && adminMetrics && (
        <AdminDashboard metrics={adminMetrics} />
      )}
      {user.role === 'agent' && agentMetrics && (
        <AgentDashboard metrics={agentMetrics} />
      )}
      {user.role === 'employee' && employeeMetrics && (
        <EmployeeDashboard metrics={employeeMetrics} />
      )}
    </>
  );
}
