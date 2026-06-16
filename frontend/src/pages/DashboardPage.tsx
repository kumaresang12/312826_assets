import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_dashboard_analytics } from '../api-client';
import type { DashboardAnalyticsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardAnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const role = searchParams.get('role') || 'admin';
  const dateFrom = searchParams.get('date_from') || '';
  const dateTo = searchParams.get('date_to') || '';
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await get_dashboard_analytics(role, dateFrom || undefined, dateTo || undefined);
      setData(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [role, dateFrom, dateTo]);
  const handleRefresh = () => {
    loadData();
  };
  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRole = e.target.value;
    setSearchParams({ role: newRole, date_from: dateFrom, date_to: dateTo });
  };
  const handleDateFromChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDateFrom = e.target.value;
    setSearchParams({ role, date_from: newDateFrom, date_to: dateTo });
  };
  const handleDateToChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDateTo = e.target.value;
    setSearchParams({ role, date_from: dateFrom, date_to: newDateTo });
  };
  if (loading) {
    return (
      <div>
        <div className="topbar-content" style={{ marginBottom: 'var(--spacing-xl)' }}>
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="stat-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton" style={{ height: '150px' }}></div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <h1 className="page-title">Dashboard</h1>
        <div className="card">
          <p style={{ color: 'var(--color-error)' }}>{error}</p>
          <button onClick={handleRefresh}>Retry</button>
        </div>
      </div>
    );
  }
  if (!data) return null;
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xl)' }}>
        <h1 className="page-title">Dashboard</h1>
        <button onClick={handleRefresh} className="secondary">
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>
      <div className="filters" style={{ marginBottom: 'var(--spacing-xl)' }}>
        <div className="filter-group">
          <label>Role</label>
          <select value={role} onChange={handleRoleChange}>
            <option value="admin">Admin</option>
            <option value="faculty">Faculty</option>
            <option value="department_head">Department Head</option>
            <option value="leadership">Leadership</option>
            <option value="student">Student</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Date From</label>
          <input type="date" value={dateFrom} onChange={handleDateFromChange} />
        </div>
        <div className="filter-group">
          <label>Date To</label>
          <input type="date" value={dateTo} onChange={handleDateToChange} />
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/students?status=active')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{data.total_students}</div>
          <div className="stat-change positive">
            {data.active_students} active
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/analytics?tab=at-risk')}>
          <div className="stat-label">At-Risk Students</div>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{data.at_risk_count}</div>
          <div className="stat-change negative">
            Attendance below threshold
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Classes</div>
          <div className="stat-value">{data.total_classes}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/analytics?tab=summary')}>
          <div className="stat-label">Overall Attendance Rate</div>
          <div className="stat-value">{data.overall_attendance_rate.toFixed(1)}%</div>
          <div className="stat-change positive">
            Last period
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Attendance by Status</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 'var(--spacing-lg)' }}>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Present</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-success)' }}>{data.attendance_by_status.present || 0}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Absent</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-error)' }}>{data.attendance_by_status.absent || 0}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Late</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-warning)' }}>{data.attendance_by_status.late || 0}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Excused</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-info)' }}>{data.attendance_by_status.excused || 0}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-xs)' }}>Sick</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-purple)' }}>{data.attendance_by_status.sick || 0}</div>
          </div>
        </div>
      </div>
      {data.recent_attendance_trend && data.recent_attendance_trend.length > 0 && (
        <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
          <div className="card-header">
            <h2 className="card-title">7-Day Attendance Trend</h2>
          </div>
          <div style={{ display: 'flex', gap: 'var(--spacing-md)', alignItems: 'flex-end', height: '200px' }}>
            {data.recent_attendance_trend.map((item, idx) => (
              <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '100%', background: 'var(--color-accent-primary)', height: `${item.rate}%`, borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0' }}></div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: 'var(--spacing-xs)' }}>
                  {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{item.rate.toFixed(1)}%</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}