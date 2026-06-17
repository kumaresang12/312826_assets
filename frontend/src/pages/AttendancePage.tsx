import { useState, useEffect } from 'react';
import { get_team_attendance, get_team_summary, get_departments } from '../api-client';
import type { AttendanceRecord, Department, TeamAttendanceParams, TeamSummaryResponse, AttendanceStatus } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<TeamSummaryResponse | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teamSummary, setTeamSummary] = useState<{ total_employees: number; present_count: number; absent_count: number; late_count: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamAttendanceParams>({ date: new Date().toISOString().split('T')[0] });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    loadDepartments();
    loadSummary();
  }, []);
  const loadData = async () => {
    try {
      const res = await get_team_attendance(filters);
      setRecords(res.items);
      setTeamSummary(res.summary);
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
  const loadSummary = async () => {
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    try {
      const res = await get_team_summary({
        date_from: weekAgo.toISOString().split('T')[0],
        date_to: today.toISOString().split('T')[0]
      });
      setSummary(res);
    } catch {
      // ignore
    }
  };
  const formatTime = (dt: string | null) => {
    if (!dt) return '-';
    return new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };
  const getStatusPill = (status: AttendanceStatus) => {
    const colors: Record<AttendanceStatus, string> = {
      present: 'green', absent: 'red', late: 'yellow', half_day: 'orange', on_leave: 'blue'
    };
    return <span className={`pill pill-${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<AttendanceRecord>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'department_name', header: 'Department' },
    { key: 'check_in_time', header: 'Check In', render: (v) => formatTime(v as string | null) },
    { key: 'check_out_time', header: 'Check Out', render: (v) => formatTime(v as string | null) },
    { key: 'total_hours', header: 'Hours', render: (v) => v ? `${Number(v).toFixed(2)}h` : '-' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as AttendanceStatus) }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Attendance</h1>
        <button className="btn btn-secondary btn-icon" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Employees</div>
          <div className="stat-value">{teamSummary?.total_employees || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Present Today</div>
          <div className="stat-value success">{teamSummary?.present_count || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Absent</div>
          <div className="stat-value error">{teamSummary?.absent_count || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Late Arrivals</div>
          <div className="stat-value warning">{teamSummary?.late_count || 0}</div>
        </div>
      </div>
      {summary && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Avg Attendance Rate (7d)</div>
            <div className="stat-value">{(summary.average_attendance_rate * 100).toFixed(1)}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Late (7d)</div>
            <div className="stat-value warning">{summary.total_late_arrivals}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Early Checkouts (7d)</div>
            <div className="stat-value">{summary.total_early_checkouts}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending Corrections</div>
            <div className="stat-value">{summary.pending_corrections}</div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Date</label>
            <input type="date" value={filters.date || ''} onChange={(e) => setFilters({ ...filters, date: e.target.value || undefined })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Department</label>
            <select value={filters.department_id || ''} onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
        {records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <p>No attendance records found for this date</p>
          </div>
        ) : (
          <DataTable data={records} columns={columns} keyField="id" />
        )}
      </div>
      {toast && <div className="toast toast-error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}