import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_attendance_records, update_attendance } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AttendanceResponse, AttendanceUpdateRequest, AttendanceListParams, AttendanceStatus, VerificationMethod } from '../types';
import { ATTENDANCE_STATUS_OPTIONS, VERIFICATION_METHOD_OPTIONS } from '../types';

export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>(() => {
    const statusParam = searchParams.get('status');
    return {
      status: statusParam ? (statusParam as AttendanceStatus) : undefined,
      page: 1,
      page_size: 20
    };
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [editAttendance, setEditAttendance] = useState<AttendanceResponse | null>(null);
  const [editForm, setEditForm] = useState<AttendanceUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const res = await list_attendance_records(params);
      setAttendance(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAttendance) return;
    setSubmitting(true);
    try {
      await update_attendance(editAttendance.id, editForm);
      setToast('Attendance updated successfully');
      setEditAttendance(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (att: AttendanceResponse) => {
    setEditAttendance(att);
    setEditForm({ status: att.status, notes: att.notes });
  };

  const getStatusPill = (status: AttendanceStatus) => {
    const cls = status === 'present' ? 'pill-green' : status === 'absent' ? 'pill-red' : status === 'late' ? 'pill-orange' : 'pill-blue';
    return <span className={`pill ${cls}`}>{status}</span>;
  };

  const getMethodPill = (method: VerificationMethod) => {
    const cls = method === 'facial' ? 'pill-purple' : method === 'geofence' ? 'pill-blue' : 'pill-gray';
    return <span className={`pill ${cls}`}>{method}</span>;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'user_name', header: 'Student' },
    { key: 'session_name', header: 'Session' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as AttendanceStatus) },
    { key: 'verification_method', header: 'Method', render: v => getMethodPill(v as VerificationMethod) },
    { key: 'marked_at', header: 'Marked At', render: v => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: (e.target.value as AttendanceStatus) || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Method</label>
          <select
            className="filter-select"
            value={filters.verification_method || ''}
            onChange={e => setFilters(f => ({ ...f, verification_method: (e.target.value as VerificationMethod) || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {VERIFICATION_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_from || ''}
            onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_to || ''}
            onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))}
          />
        </div>
      </div>
      <DataTable data={attendance} columns={columns} loading={loading} emptyMessage="No attendance records found." />
      <div className="pagination">
        <span className="pagination-info">Showing {attendance.length} of {total} records</span>
        <div className="pagination-controls">
          <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
          <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      </div>
      {editAttendance && (
        <div className="modal-overlay" onClick={() => setEditAttendance(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Attendance</h2>
              <button className="modal-close" onClick={() => setEditAttendance(null)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as AttendanceStatus })}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditAttendance(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}