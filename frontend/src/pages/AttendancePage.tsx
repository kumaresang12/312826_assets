import { useState, useEffect } from 'react';
import { list_attendance_records, list_employees, check_in, check_out } from '../api-client';
import type { AttendanceResponse, AttendanceListParams, EmployeeResponse, CheckInRequest } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(d: string | null) {
  if (!d) return '-';
  return new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function AttendancePage() {
  const [items, setItems] = useState<AttendanceResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [checkInForm, setCheckInForm] = useState<CheckInRequest>({ employee_id: '', notes: null });
  const [submitting, setSubmitting] = useState(false);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const loadData = async (p: AttendanceListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_attendance_records({ ...p, page: pg, page_size: 20 });
      setItems(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const res = await list_employees({ page_size: 100, status: 'active' });
      setEmployees(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadEmployees(); }, []);
  useEffect(() => { loadData(filters, 1); }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCheckIn = async () => {
    setSubmitting(true);
    try {
      await check_in(checkInForm);
      showToast('Checked in successfully', 'success');
      setShowCheckIn(false);
      setCheckInForm({ employee_id: '', notes: null });
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async (id: string) => {
    setCheckingOut(id);
    try {
      await check_out(id, {});
      showToast('Checked out successfully', 'success');
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCheckingOut(null);
    }
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'employee_name', header: 'Employee Name' },
    { key: 'date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'check_in_time', header: 'Check-In Time', render: (v) => formatTime(v as string | null) },
    { key: 'check_out_time', header: 'Check-Out Time', render: (v) => formatTime(v as string | null) },
    { key: 'hours_worked', header: 'Hours Worked', render: (v) => v !== null ? `${Number(v).toFixed(2)} hrs` : '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v === 'checked_in' ? 'success' : v === 'checked_out' ? 'info' : 'danger'}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'notes', header: 'Notes', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => row.status === 'checked_in' ? (
      <button className="btn btn-sm btn-success" disabled={checkingOut === row.id} onClick={() => handleCheckOut(row.id)}>{checkingOut === row.id ? '...' : 'Check Out'}</button>
    ) : null }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => loadData(filters, page)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowCheckIn(true)}>+ Check In</button>
        </div>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Employee</label>
          <select className="filter-select" value={filters.employee_id || ''} onChange={e => setFilters(f => ({ ...f, employee_id: e.target.value || undefined }))}>
            <option value="">All</option>
            {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined }))}>
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => setFilters({})}>Clear</button>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} keyField="id" />}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => loadData(filters, page - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(Math.max(0, page - 3), Math.min(totalPages, page + 2)).map(p => (
              <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => loadData(filters, p)}>{p}</button>
            ))}
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => loadData(filters, page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCheckIn && (
        <div className="modal-overlay" onClick={() => setShowCheckIn(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Check In</span><button className="modal-close" onClick={() => setShowCheckIn(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Employee</label>
                <select className="form-select" value={checkInForm.employee_id} onChange={e => setCheckInForm(f => ({ ...f, employee_id: e.target.value }))}>
                  <option value="">Select employee</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={checkInForm.notes || ''} onChange={e => setCheckInForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCheckIn(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !checkInForm.employee_id} onClick={handleCheckIn}>{submitting ? 'Saving...' : 'Check In'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}