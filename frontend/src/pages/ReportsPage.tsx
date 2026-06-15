import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_workload_report, get_completion_report } from '../api-client';
import type { WorkloadReportResponse, CompletionReportResponse, GroupBy } from '../types';
import { GROUP_BY_OPTIONS } from '../types';
export default function ReportsPage() {
  const navigate = useNavigate();
  const [workload, setWorkload] = useState<WorkloadReportResponse | null>(null);
  const [completion, setCompletion] = useState<CompletionReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [groupBy, setGroupBy] = useState<GroupBy>('day');
  const [toast, setToast] = useState<string | null>(null);
  const loadReports = async () => {
    setLoading(true);
    try {
      const [w, c] = await Promise.all([
        get_workload_report(dateFrom || undefined, dateTo || undefined),
        get_completion_report(dateFrom || undefined, dateTo || undefined, groupBy),
      ]);
      setWorkload(w);
      setCompletion(c);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadReports(); }, [dateFrom, dateTo, groupBy]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const maxTasks = workload?.user_workloads.reduce((max, u) => Math.max(max, u.total_tasks), 0) || 1;
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Workload and completion analytics</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Group By</label>
          <select className="select" value={groupBy} onChange={e => setGroupBy(e.target.value as GroupBy)}>
            {GROUP_BY_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div className="card">
          <h3 style={{ marginBottom: 20, fontWeight: 600 }}>Workload Distribution</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{workload?.total_assigned ?? 0}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Assigned</div>
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{workload?.total_unassigned ?? 0}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Unassigned</div>
            </div>
          </div>
          <div className="bar-chart">
            {workload?.user_workloads.map(u => (
              <div key={u.user.id} className="bar-item" onClick={() => navigate(`/tasks?assignee_id=${u.user.id}`)} style={{ cursor: 'pointer' }}>
                <div className="bar-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="avatar" style={{ width: 24, height: 24, fontSize: '0.625rem' }}>
                    {u.user.avatar_url ? <img src={u.user.avatar_url} alt="" /> : u.user.full_name?.charAt(0) || '?'}
                  </div>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.user.full_name}</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(u.total_tasks / maxTasks) * 100}%` }} />
                </div>
                <div className="bar-value">{u.total_tasks}</div>
              </div>
            ))}
            {(!workload?.user_workloads.length) && <p style={{ color: 'var(--text-muted)' }}>No workload data</p>}
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 20, fontWeight: 600 }}>Task Completion</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-blue)' }}>{completion?.total_created ?? 0}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Created</div>
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-green)' }}>{completion?.total_completed ?? 0}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Completed</div>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ minWidth: 300 }}>
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Created</th>
                  <th>Completed</th>
                </tr>
              </thead>
              <tbody>
                {completion?.data_points.map((dp, i) => (
                  <tr key={i}>
                    <td>{dp.period}</td>
                    <td style={{ color: 'var(--accent-blue)' }}>{dp.created}</td>
                    <td style={{ color: 'var(--accent-green)' }}>{dp.completed}</td>
                  </tr>
                ))}
                {(!completion?.data_points.length) && (
                  <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No data</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <h3 style={{ marginBottom: 20, fontWeight: 600 }}>Team Workload Details</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Team Member</th>
                <th>Total</th>
                <th>Pending</th>
                <th>In Progress</th>
                <th>Completed</th>
                <th>Overdue</th>
                <th>Est. Hours</th>
              </tr>
            </thead>
            <tbody>
              {workload?.user_workloads.map(u => (
                <tr key={u.user.id} onClick={() => navigate(`/tasks?assignee_id=${u.user.id}`)} style={{ cursor: 'pointer' }}>
                  <td>
                    <div className="user-cell">
                      <div className="avatar">{u.user.avatar_url ? <img src={u.user.avatar_url} alt="" /> : u.user.full_name?.charAt(0) || '?'}</div>
                      <span>{u.user.full_name}</span>
                    </div>
                  </td>
                  <td><strong>{u.total_tasks}</strong></td>
                  <td><span className="pill status-pending">{u.pending}</span></td>
                  <td><span className="pill status-in_progress">{u.in_progress}</span></td>
                  <td><span className="pill status-completed">{u.completed}</span></td>
                  <td>{u.overdue > 0 ? <span style={{ color: 'var(--accent-red)', fontWeight: 600 }}>{u.overdue}</span> : 0}</td>
                  <td>{u.estimated_hours?.toFixed(1) ?? '-'}</td>
                </tr>
              ))}
              {(!workload?.user_workloads.length) && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No workload data</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}