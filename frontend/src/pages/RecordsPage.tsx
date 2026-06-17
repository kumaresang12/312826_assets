import { useState, useEffect } from 'react';
import { get_attendance_records, get_departments, get_employees } from '../api-client';
import type { AttendanceRecord, Department, Employee, AttendanceRecordListParams, AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function RecordsPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceRecordListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    loadDepartments();
    loadEmployees();
  }, []);
  const loadData = async () => {
    try {
      const res = await get_attendance_records(filters);
      setRecords(res.items);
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
  const loadEmployees = async () => {
    try {
      const res = await get_employees({ page_size: 100 });
      setEmployees(res.items);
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
    { key: 'date', header: 'Date' },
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
        <h1 className="page-title">Attendance Records</h1>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Employee</label>
            <select value={filters.employee_id || ''} onChange={(e) => setFilters({ ...filters, employee_id: e.target.value || undefined })}>
              <option value="">All Employees</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Department</label>
            <select value={filters.department_id || ''} onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">From</label>
            <input type="date" value={filters.date_from || ''} onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To</label>
            <input type="date" value={filters.date_to || ''} onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as AttendanceStatus) || undefined })}>
              <option value="">All Status</option>
              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        <DataTable data={records} columns={columns} keyField="id" />
      </div>
      {toast && <div className="toast toast-error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}