import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_uploads, get_pending_reviews } from '../api-client';
import type { DashboardStatsResponse, UploadBatchResponse, StudentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentUploads, setRecentUploads] = useState<UploadBatchResponse[]>([]);
  const [pendingReviews, setPendingReviews] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, u, p] = await Promise.all([
          get_dashboard_stats(),
          get_recent_uploads(5),
          get_pending_reviews(5)
        ]);
        setStats(s);
        setRecentUploads(u.items);
        setPendingReviews(p.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'pill pill-pending';
      case 'PROCESSING': return 'pill pill-processing';
      case 'COMPLETED': return 'pill pill-completed';
      case 'FAILED': return 'pill pill-failed';
      case 'APPROVED': return 'pill pill-approved';
      case 'REJECTED': return 'pill pill-rejected';
      case 'EXPORTED': return 'pill pill-exported';
      default: return 'pill';
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats?.total_students ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=PENDING')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats?.pending_review ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=APPROVED')}>
          <div className="stat-label">Approved Today</div>
          <div className="stat-value">{stats?.approved_today ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=REJECTED')}>
          <div className="stat-label">Rejected Today</div>
          <div className="stat-value">{stats?.rejected_today ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/uploads')}>
          <div className="stat-label">Uploads This Week</div>
          <div className="stat-value">{stats?.uploads_this_week ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?has_validation_errors=true')}>
          <div className="stat-label">Validation Errors</div>
          <div className="stat-value">{stats?.validation_errors_pending ?? 0}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Recent Uploads</div>
          <div className="card-body">
            {recentUploads.length === 0 ? (
              <div className="empty-state">No recent uploads</div>
            ) : (
              <table style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Filename</th>
                    <th>Status</th>
                    <th>Records</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUploads.map(u => (
                    <tr key={u.id} className="clickable" onClick={() => navigate(`/uploads/${u.id}`)}>
                      <td>{u.filename}</td>
                      <td><span className={statusPillClass(u.status)}>{u.status}</span></td>
                      <td>{u.total_records}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Pending Reviews</div>
          <div className="card-body">
            {pendingReviews.length === 0 ? (
              <div className="empty-state">No pending reviews</div>
            ) : (
              <table style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Program</th>
                    <th>Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingReviews.map(s => (
                    <tr key={s.id} className="clickable" onClick={() => navigate(`/students/${s.id}`)}>
                      <td>{s.first_name} {s.last_name}</td>
                      <td>{s.program_name}</td>
                      <td>{s.validation_error_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}