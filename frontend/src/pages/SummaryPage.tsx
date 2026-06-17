import { useState, useEffect } from 'react';
import { get_team_summary, get_departments } from '../api-client';
import type { Department, TeamSummaryResponse, TeamSummaryParams } from '../types';
export default function SummaryPage() {
  const [summary, setSummary] = useState<TeamSummaryResponse | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamSummaryParams>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    loadDepartments();
  }, []);
  const loadData = async () => {
    try {
      const res = await get_team_summary(filters);
      setSummary(res);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDepartments = async () => {
    try {
      const res = await get_departments({ page_size: 100 });
      setDepartments(res.items);
    } catch {
      // ignore
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Summary</h1>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">From</label>
            <input type="date" value={filters.date_from || ''} onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To</label>
            <input type="date" value={filters.date_to || ''} onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Department</label>
            <select value={filters.department_id || ''} onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
      </div>
      {summary && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Employees</div>
            <div className="stat-value">{summary.total_employees}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Working Days</div>
            <div className="stat-value">{summary.total_working_days}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Attendance Rate</div>
            <div className="stat-value success">{(summary.average_attendance_rate * 100).toFixed(1)}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Late Arrivals</div>
            <div className="stat-value warning">{summary.total_late_arrivals}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Early Checkouts</div>
            <div className="stat-value">{summary.total_early_checkouts}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending Corrections</div>
            <div className="stat-value">{summary.pending_corrections}</div>
          </div>
        </div>
      )}
      {toast && <div className="toast toast-error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}