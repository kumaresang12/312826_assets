import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_current_user, get_dashboard_stats, list_applications } from '../api-client';
import type { UserResponse, DashboardStatsResponse, ApplicationDetailResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [applications, setApplications] = useState<ApplicationDetailResponse[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
        if (userData.role === 'ADMIN') {
          const statsData = await get_dashboard_stats();
          setStats(statsData);
        } else {
          const appsData = await list_applications();
          setApplications(appsData.items);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const getStatusPill = (status: string) => {
    const cls: Record<string, string> = {
      DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', UNDER_REVIEW: 'pill-yellow',
      APPROVED: 'pill-green', REJECTED: 'pill-red'
    };
    return <span className={`pill ${cls[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) return <div className="card">Loading...</div>;
  if (user?.role === 'ADMIN') {
    return (
      <div>
        <div className="page-header"><h1>Admin Dashboard</h1></div>
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/users?role=STUDENT')}>
            <div className="stat-value">{stats?.total_students || 0}</div>
            <div className="stat-label">Total Students</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/applications?status=SUBMITTED')}>
            <div className="stat-value">{stats?.pending_applications || 0}</div>
            <div className="stat-label">Pending Applications</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/applications?status=APPROVED')}>
            <div className="stat-value">{stats?.approved_applications || 0}</div>
            <div className="stat-label">Approved Applications</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/applications?status=REJECTED')}>
            <div className="stat-value">{stats?.rejected_applications || 0}</div>
            <div className="stat-label">Rejected Applications</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/courses')}>
            <div className="stat-value">{stats?.total_courses || 0}</div>
            <div className="stat-label">Total Courses</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/courses?status=ACTIVE')}>
            <div className="stat-value">{stats?.active_courses || 0}</div>
            <div className="stat-label">Active Courses</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header"><h1>Welcome, {user?.name}</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{applications.length}</div>
          <div className="stat-label">My Applications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/courses')}>
          <div className="stat-value">Browse</div>
          <div className="stat-label">Available Courses</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents')}>
          <div className="stat-value">Upload</div>
          <div className="stat-label">Documents</div>
        </div>
      </div>
      {applications.length > 0 && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">My Applications</h3></div>
          {applications.map(app => (
            <div key={app.id} style={{ padding: '1rem', borderBottom: '1px solid var(--gray-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>{app.course.name}</strong>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Created: {new Date(app.created_at).toLocaleDateString()}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {getStatusPill(app.status)}
                <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${app.id}`)}>View</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {applications.length === 0 && (
        <div className="card">
          <div className="empty-state">
            <p>Start your application by browsing courses</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/courses')}>Browse Courses</button>
          </div>
        </div>
      )}
    </div>
  );
}