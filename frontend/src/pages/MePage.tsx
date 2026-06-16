import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_current_user, list_users, list_roles, list_audit_logs } from '../api-client';
import type { UserDetailResponse, AuditLogResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDetailResponse | null>(null);
  const [stats, setStats] = useState({ users: 0, roles: 0, sessions: 0 });
  const [recentLogs, setRecentLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [userData, usersData, rolesData, logsData] = await Promise.all([
          get_current_user(),
          list_users({ page_size: 1 }),
          list_roles({ page_size: 1 }),
          list_audit_logs({ page_size: 5 })
        ]);
        setUser(userData);
        localStorage.setItem('user_name', `${userData.first_name} ${userData.last_name}`);
        setStats({ users: usersData.total, roles: rolesData.total, sessions: 0 });
        setRecentLogs(logsData.items);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  const getActionPill = (action: string) => {
    return <span className="pill pill-info">{action}</span>;
  };
  const getStatusPill = (status: string) => {
    return <span className={`pill ${status === 'success' ? 'pill-success' : 'pill-error'}`}>{status}</span>;
  };
  if (loading) {
    return (
      <div>
        <div className="stat-cards">
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: '140px' }} />)}
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.first_name}!</h1>
          <p className="page-subtitle">Here's what's happening in your system</p>
        </div>
      </div>
      <div className="stat-cards">
        <div className="stat-card" onClick={() => navigate('/users')}>
          <div className="stat-icon users">👥</div>
          <div className="stat-value">{stats.users}</div>
          <div className="stat-label">Total Users</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/roles')}>
          <div className="stat-icon roles">🔐</div>
          <div className="stat-value">{stats.roles}</div>
          <div className="stat-label">Roles</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/audit-logs')}>
          <div className="stat-icon logs">📋</div>
          <div className="stat-value">{recentLogs.length}</div>
          <div className="stat-label">Recent Activities</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Activity</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/audit-logs')}>View All →</button>
        </div>
        {recentLogs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <div className="empty-title">No recent activity</div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Action</th>
                <th>Status</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map(log => (
                <tr key={log.id} onClick={() => navigate('/audit-logs')}>
                  <td>{new Date(log.created_at).toLocaleString()}</td>
                  <td>{log.user_email || '-'}</td>
                  <td>{getActionPill(log.action)}</td>
                  <td>{getStatusPill(log.status)}</td>
                  <td>{log.ip_address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}