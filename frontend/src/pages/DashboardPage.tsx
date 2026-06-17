import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_students, list_documents } from '../api-client';
import type { DashboardStats, StudentResponse, DocumentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentStudents, setRecentStudents] = useState<StudentResponse[]>([]);
  const [pendingDocs, setPendingDocs] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, st, d] = await Promise.all([
        get_dashboard_stats(),
        list_students({ page_size: 5, sort_by: 'created_at', order: 'desc' }),
        list_documents({ status: 'pending', page_size: 5 })
      ]);
      setStats(s);
      setRecentStudents(st.items);
      setPendingDocs(d.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (loading) return <div className="loading">Loading dashboard...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}><div className="stat-label">Total Students</div><div className="stat-value">{stats?.total_students ?? 0}</div></div>
        <div className="stat-card warning" onClick={() => navigate('/students?status=pending')}><div className="stat-label">Pending</div><div className="stat-value">{stats?.students_pending ?? 0}</div></div>
        <div className="stat-card info" onClick={() => navigate('/students?status=in_progress')}><div className="stat-label">In Progress</div><div className="stat-value">{stats?.students_in_progress ?? 0}</div></div>
        <div className="stat-card success" onClick={() => navigate('/students?status=completed')}><div className="stat-label">Completed</div><div className="stat-value">{stats?.students_completed ?? 0}</div></div>
        <div className="stat-card warning" onClick={() => navigate('/documents?status=pending')}><div className="stat-label">Documents Pending</div><div className="stat-value">{stats?.documents_pending_review ?? 0}</div></div>
        <div className="stat-card error" onClick={() => navigate('/tasks?is_overdue=true')}><div className="stat-label">Overdue Tasks</div><div className="stat-value">{stats?.tasks_overdue ?? 0}</div></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Recent Students</div>
          <div className="card-body">
            {recentStudents.length === 0 ? <p className="empty-state">No recent students</p> : (
              <table style={{ width: '100%' }}>
                <tbody>
                  {recentStudents.map(s => (
                    <tr key={s.id} className="clickable-row" onClick={() => navigate(`/students/${s.id}`)}>
                      <td>{s.full_name}</td>
                      <td><span className={`pill pill-${s.status}`}>{s.status.replace('_', ' ')}</span></td>
                      <td style={{ color: 'var(--color-gray)', fontSize: '0.75rem' }}>{formatDate(s.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Pending Documents</div>
          <div className="card-body">
            {pendingDocs.length === 0 ? <p className="empty-state">No pending documents</p> : (
              <table style={{ width: '100%' }}>
                <tbody>
                  {pendingDocs.map(d => (
                    <tr key={d.id} className="clickable-row" onClick={() => navigate('/documents?status=pending')}>
                      <td>{d.file_name}</td>
                      <td>{d.student_name}</td>
                      <td style={{ color: 'var(--color-gray)', fontSize: '0.75rem' }}>{formatDate(d.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}