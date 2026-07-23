import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  CheckCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  Plus,
  List,
  AlertCircle,
} from 'lucide-react';
import { getRequests, getReports } from '../api-client';
import type { User, ServiceRequest, ReportData, RequestStatus } from '../types';

interface DashboardProps {
  user: User;
}

export default function Dashboard({ user }: DashboardProps) {
  const navigate = useNavigate();
  const [recentRequests, setRecentRequests] = useState<ServiceRequest[]>([]);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user.id, user.role]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);

      // Load recent requests
      const filters = user.role === 'Employee' 
        ? { requester_id: user.id, page_size: 10 }
        : { page_size: 10 };
      
      const requestsResponse = await getRequests(filters);
      setRecentRequests(requestsResponse.items);

      // Load report data for KPIs
      const reports = await getReports();
      setReportData(reports);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getStatusBadgeClass = (status: RequestStatus) => {
    const statusMap: Record<RequestStatus, string> = {
      'Open': 'badge-status-open',
      'In Progress': 'badge-status-in-progress',
      'Pending': 'badge-status-pending',
      'Resolved': 'badge-status-resolved',
      'Closed': 'badge-status-closed',
      'Cancelled': 'badge-status-cancelled',
    };
    return statusMap[status] || 'badge-status-open';
  };

  const getPriorityBadgeClass = (priority: string) => {
    const priorityMap: Record<string, string> = {
      'Low': 'badge-priority-low',
      'Medium': 'badge-priority-medium',
      'High': 'badge-priority-high',
      'Critical': 'badge-priority-critical',
    };
    return priorityMap[priority] || 'badge-priority-medium';
  };

  const renderChangeIndicator = (change: number, inverse = false) => {
    const isPositive = inverse ? change < 0 : change > 0;
    const isNegative = inverse ? change > 0 : change < 0;
    
    if (change === 0) {
      return (
        <span className="kpi-card-change neutral">
          <Minus size={14} />
          No change
        </span>
      );
    }

    return (
      <span className={`kpi-card-change ${isPositive ? 'positive' : isNegative ? 'negative' : 'neutral'}`}>
        {change > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {Math.abs(change).toFixed(1)}% vs prev period
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }

  const kpi = reportData?.kpi_summary;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, {user.name}. Here's what's happening with your service requests.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">Total Requests</span>
            <div className="kpi-card-icon primary">
              <FileText size={20} />
            </div>
          </div>
          <div className="kpi-card-value">{kpi?.total_requests || 0}</div>
          {kpi && renderChangeIndicator(kpi.total_requests_change)}
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">Open Requests</span>
            <div className="kpi-card-icon warning">
              <AlertCircle size={20} />
            </div>
          </div>
          <div className="kpi-card-value">{kpi?.open_requests || 0}</div>
          {kpi && renderChangeIndicator(kpi.open_requests_change, true)}
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">Resolved</span>
            <div className="kpi-card-icon success">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="kpi-card-value">{kpi?.resolved_requests || 0}</div>
          {kpi && renderChangeIndicator(kpi.resolved_requests_change)}
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">Avg. Resolution Time</span>
            <div className="kpi-card-icon info">
              <Clock size={20} />
            </div>
          </div>
          <div className="kpi-card-value">
            {kpi ? `${kpi.avg_resolution_time_hours.toFixed(1)}h` : '0h'}
          </div>
          {kpi && renderChangeIndicator(kpi.avg_resolution_time_change, true)}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
        <div className="card-header">
          <h2 className="card-title">Quick Actions</h2>
        </div>
        <div className="card-body">
          <div className="quick-actions">
            <Link to="/requests/new" className="btn btn-primary">
              <Plus size={18} />
              New Request
            </Link>
            <Link to="/my-requests" className="btn btn-secondary">
              <FileText size={18} />
              My Requests
            </Link>
            {(user.role === 'Agent' || user.role === 'Admin') && (
              <Link to="/requests" className="btn btn-secondary">
                <List size={18} />
                View All Requests
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Status Distribution and Recent Requests */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 'var(--spacing-6)' }}>
        {/* Status Distribution */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Status Distribution</h2>
          </div>
          <div className="card-body">
            {reportData?.status_distribution && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                {reportData.status_distribution
                  .filter((s) => s.count > 0)
                  .map((stat) => (
                    <div key={stat.status} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                      <div style={{ 
                        width: '12px', 
                        height: '12px', 
                        borderRadius: 'var(--radius-sm)',
                        background: stat.status === 'Open' ? 'var(--color-primary-500)' :
                          stat.status === 'In Progress' ? 'var(--color-warning-500)' :
                          stat.status === 'Pending' ? 'var(--color-slate-400)' :
                          stat.status === 'Resolved' ? 'var(--color-success-500)' :
                          stat.status === 'Closed' ? 'var(--color-slate-500)' :
                          'var(--color-danger-500)',
                      }} />
                      <span style={{ flex: 1, fontSize: 'var(--font-size-sm)' }}>{stat.status}</span>
                      <span style={{ 
                        fontSize: 'var(--font-size-sm)', 
                        fontWeight: 'var(--font-weight-semibold)',
                        color: 'var(--color-slate-700)',
                      }}>
                        {stat.count}
                      </span>
                      <span style={{ 
                        fontSize: 'var(--font-size-xs)', 
                        color: 'var(--color-slate-400)',
                        width: '40px',
                        textAlign: 'right',
                      }}>
                        {stat.percentage.toFixed(0)}%
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Requests */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Requests</h2>
            <Link to={user.role === 'Employee' ? '/my-requests' : '/requests'} className="btn btn-ghost btn-sm">
              View All
            </Link>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Created</th>
                  {user.role !== 'Employee' && <th>Requester</th>}
                </tr>
              </thead>
              <tbody>
                {recentRequests.length === 0 ? (
                  <tr>
                    <td colSpan={user.role === 'Employee' ? 5 : 6}>
                      <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
                        <div className="empty-state-icon">
                          <FileText size={24} />
                        </div>
                        <p className="empty-state-title">No requests yet</p>
                        <p className="empty-state-text">
                          {user.role === 'Employee' 
                            ? "You haven't submitted any requests yet."
                            : "No requests have been submitted yet."}
                        </p>
                        <Link to="/requests/new" className="btn btn-primary">
                          <Plus size={18} />
                          Create Request
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  recentRequests.map((request) => (
                    <tr
                      key={request.id}
                      className="clickable"
                      onClick={() => navigate(`/requests/${request.id}`)}
                    >
                      <td>
                        <span style={{ 
                          fontFamily: 'monospace', 
                          fontSize: 'var(--font-size-xs)',
                          color: 'var(--color-slate-500)',
                        }}>
                          {request.ticket_id}
                        </span>
                      </td>
                      <td>
                        <span style={{ 
                          display: 'block',
                          maxWidth: '300px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
                          {request.title}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                          {request.status}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${getPriorityBadgeClass(request.priority)}`}>
                          {request.priority}
                        </span>
                      </td>
                      <td style={{ color: 'var(--color-slate-500)', fontSize: 'var(--font-size-sm)' }}>
                        {formatTimeAgo(request.created_at)}
                      </td>
                      {user.role !== 'Employee' && (
                        <td>{request.requester_name}</td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
