import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowRight,
  ClipboardList,
  BarChart,
} from 'lucide-react';
import { getKPIMetrics, getStatusDistribution, getRequests } from '../api-client';
import type { KPIMetrics, StatusDistribution, RequestListItem, User, RequestStatus } from '../types';

interface DashboardProps {
  user: User;
}

const statusColors: Record<RequestStatus, string> = {
  open: '#0ea5e9',
  in_progress: '#f59e0b',
  pending: '#f97316',
  resolved: '#22c55e',
  closed: '#64748b',
};

const statusLabels: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function Dashboard({ user }: DashboardProps) {
  const navigate = useNavigate();
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);
  const [statusDist, setStatusDist] = useState<StatusDistribution[]>([]);
  const [recentRequests, setRecentRequests] = useState<RequestListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [kpiData, statusData, requestsData] = await Promise.all([
          getKPIMetrics(),
          getStatusDistribution(),
          getRequests(),
        ]);
        setKpis(kpiData);
        setStatusDist(statusData);
        setRecentRequests(requestsData.slice(0, 10));
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const renderDonutChart = () => {
    const total = statusDist.reduce((sum, item) => sum + item.count, 0);
    if (total === 0) return null;

    let currentAngle = 0;
    const segments = statusDist.map((item) => {
      const angle = (item.count / total) * 360;
      const segment = {
        ...item,
        startAngle: currentAngle,
        endAngle: currentAngle + angle,
      };
      currentAngle += angle;
      return segment;
    });

    const createArc = (start: number, end: number, radius: number) => {
      const startRad = (start * Math.PI) / 180;
      const endRad = (end * Math.PI) / 180;
      const x1 = 100 + radius * Math.cos(startRad);
      const y1 = 100 + radius * Math.sin(startRad);
      const x2 = 100 + radius * Math.cos(endRad);
      const y2 = 100 + radius * Math.sin(endRad);
      const largeArc = end - start > 180 ? 1 : 0;
      return `M 100 100 L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    };

    return (
      <div className="donut-chart">
        <svg viewBox="0 0 200 200">
          {segments.map((segment, index) => (
            <path
              key={index}
              d={createArc(segment.startAngle, segment.endAngle, 80)}
              fill={statusColors[segment.status]}
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/all-requests?status=${segment.status}`)}
            />
          ))}
          <circle cx="100" cy="100" r="50" fill="white" />
        </svg>
        <div className="donut-chart-center">
          <div className="donut-chart-value">{total}</div>
          <div className="donut-chart-label">Total</div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <span className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <div>
      {/* Quick Actions */}
      <div className="quick-actions">
        <Link to="/new-request" className="quick-action-btn">
          <Plus size={18} />
          New Request
        </Link>
        {(user.role === 'agent' || user.role === 'admin') && (
          <Link to="/all-requests?assignee_id=me" className="quick-action-btn">
            <ClipboardList size={18} />
            My Assignments
          </Link>
        )}
        {user.role === 'admin' && (
          <>
            <Link to="/all-requests?status=pending" className="quick-action-btn">
              <AlertCircle size={18} />
              Pending Review
            </Link>
            <Link to="/reports" className="quick-action-btn">
              <BarChart size={18} />
              Generate Report
            </Link>
          </>
        )}
      </div>

      {/* KPI Cards */}
      {kpis && (
        <div className="kpi-grid">
          <div className="kpi-card" onClick={() => navigate('/all-requests')}>
            <div className="kpi-icon blue">
              <FileText size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Total Requests</div>
              <div className="kpi-value">{kpis.total_requests.toLocaleString()}</div>
              <div className={`kpi-trend ${kpis.total_trend >= 0 ? 'up' : 'down'}`}>
                {kpis.total_trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {Math.abs(kpis.total_trend)}% from last week
              </div>
            </div>
          </div>

          <div className="kpi-card" onClick={() => navigate('/all-requests?status=open')}>
            <div className="kpi-icon yellow">
              <Clock size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Open Requests</div>
              <div className="kpi-value">{kpis.open_requests}</div>
              <div className={`kpi-trend ${kpis.open_trend <= 0 ? 'up' : 'down'}`}>
                {kpis.open_trend <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                {Math.abs(kpis.open_trend)}% from last week
              </div>
            </div>
          </div>

          <div className="kpi-card" onClick={() => navigate('/all-requests?status=resolved')}>
            <div className="kpi-icon green">
              <CheckCircle size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Resolved Today</div>
              <div className="kpi-value">{kpis.resolved_today}</div>
              <div className={`kpi-trend ${kpis.resolved_trend >= 0 ? 'up' : 'down'}`}>
                {kpis.resolved_trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {Math.abs(kpis.resolved_trend)}% from last week
              </div>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon purple">
              <AlertCircle size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Avg Resolution</div>
              <div className="kpi-value">{kpis.avg_resolution_hours.toFixed(1)} hrs</div>
              <div className={`kpi-trend ${kpis.resolution_trend <= 0 ? 'up' : 'down'}`}>
                {kpis.resolution_trend <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                {Math.abs(kpis.resolution_trend)}% from last week
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="dashboard-main">
          {/* Recent Requests Table */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Requests</h3>
              <Link to="/all-requests" className="btn btn-ghost btn-sm">
                View All <ArrowRight size={16} />
              </Link>
            </div>
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Created</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.map((request) => (
                    <tr
                      key={request.id}
                      onClick={() => navigate(`/requests/${request.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                          {request.ticket_id}
                        </span>
                      </td>
                      <td className="truncate" style={{ maxWidth: 200 }}>
                        {request.title}
                      </td>
                      <td>
                        <span className={`status-badge ${request.status}`}>
                          {statusLabels[request.status]}
                        </span>
                      </td>
                      <td>
                        <span className={`priority-badge ${request.priority}`}>
                          {request.priority}
                        </span>
                      </td>
                      <td>{formatTime(request.created_at)}</td>
                      <td>{request.assignee_name || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="dashboard-sidebar">
          {/* Status Distribution */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Status Distribution</h3>
            </div>
            <div className="card-body">
              <div className="chart-container" style={{ height: 250 }}>
                {renderDonutChart()}
              </div>
              <div className="chart-legend">
                {statusDist.map((item) => (
                  <div key={item.status} className="legend-item">
                    <div
                      className="legend-color"
                      style={{ backgroundColor: statusColors[item.status] }}
                    />
                    <span>
                      {statusLabels[item.status]} ({item.count})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
