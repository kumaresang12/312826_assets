import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_attendance_records, get_attendance_record, mark_attendance, update_attendance } from '../api-client';
import type { AttendanceRecordResponse, AttendanceListParams, AttendanceMarkRequest, AttendanceUpdateRequest } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function AttendancePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<AttendanceRecordResponse[]>([]);
  const [selected, setSelected] = useState<AttendanceRecordResponse | null>(null);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: 20, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<AttendanceMarkRequest>({ session_id: '', student_id: '', status: 'present' });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_attendance_records(filters);
        setItems(res.items);
        setMeta(res.meta);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  useEffect(() => {
    if (id) {
      get_attendance_record(id).then(setSelected).catch(e => setToast((e as Error).message));
    } else { setSelected(null); }
  }, [id]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await mark_attendance(form);
      setModal(null);
      setFilters({ ...filters });
      setToast('Attendance marked');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const data: AttendanceUpdateRequest = { status: form.status, notes: form.notes };
      await update_attendance(selected.id, data);
      setModal(null);
      setFilters({ ...filters });
      setToast('Attendance updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openEdit = (item: AttendanceRecordResponse) => {
    setSelected(item);
    setForm({ session_id: item.session_id, student_id: item.student_id, status: item.status, notes: item.notes });
    setModal('edit');
  };
  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = { present: 'badge-success', absent: 'badge-danger', late: 'badge-warning', excused: 'badge-info', partial: 'badge-warning', not_marked: 'badge-neutral' };
    return <span className={`badge ${map[status] || 'badge-neutral'}`}>{status}</span>;
  };
  const columns = [
    { key: 'student_name' as keyof AttendanceRecordResponse, header: 'Student', render: (_: unknown, row: AttendanceRecordResponse) => (
      <div className="user-cell">
        <div className="avatar">{row.student_name.split(' ').map(n => n[0]).join('')}</div>
        <div className="user-info">
          <div className="user-name">{row.student_name}</div>
          <div className="user-email">{row.student_id_number}</div>
        </div>
      </div>
    )},
    { key: 'course_name' as keyof AttendanceRecordResponse, header: 'Course', render: (_: unknown, row: AttendanceRecordResponse) => <span>{row.course_code} - {row.course_name}</span> },
    { key: 'session_date' as keyof AttendanceRecordResponse, header: 'Date' },
    { key: 'status' as keyof AttendanceRecordResponse, header: 'Status', render: (v: unknown) => getStatusBadge(String(v)) },
    { key: 'marked_by_name' as keyof AttendanceRecordResponse, header: 'Marked By' },
    { key: 'id' as keyof AttendanceRecordResponse, header: 'Actions', render: (_: unknown, row: AttendanceRecordResponse) => (
      <div className="action-buttons">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/attendance/${row.id}`); }}>View</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        {row.can_undo && <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/attendance/${row.id}/undo`); }}>Undo</button>}
      </div>
    )}
  ];
  if (selected && !modal) {
    return (
      <>
        <div className="topbar">
          <div>
            <h1 className="page-title">Attendance Record</h1>
            <p className="page-subtitle">{selected.student_name} • {selected.session_date}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/attendance')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(selected)}>Edit</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusBadge(selected.status)}</div></div>
            <div className="detail-item"><div className="detail-label">Course</div><div className="detail-value">{selected.course_code} - {selected.course_name}</div></div>
            <div className="detail-item"><div className="detail-label">Session Date</div><div className="detail-value">{selected.session_date}</div></div>
            <div className="detail-item"><div className="detail-label">Marked By</div><div className="detail-value">{selected.marked_by_name}</div></div>
            <div className="detail-item"><div className="detail-label">Marked At</div><div className="detail-value">{new Date(selected.marked_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{selected.notes || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Can Undo</div><div className="detail-value">{selected.can_undo ? 'Yes' : 'No'}</div></div>
            <div className="detail-item"><div className="detail-label">Modifications</div><div className="detail-value">{selected.modification_count}</div></div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">View and manage attendance records</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ session_id: '', student_id: '', status: 'present' }); setModal('create'); }}>+ Mark Attendance</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as AttendanceListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input className="input" type="date" value={filters.start_date || ''} onChange={e => setFilters({ ...filters, start_date: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input className="input" type="date" value={filters.end_date || ''} onChange={e => setFilters({ ...filters, end_date: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : <DataTable data={items} columns={columns} emptyMessage="No attendance records found" />}
        {meta.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {meta.page} of {meta.total_pages}</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>←</button>
              <button className="page-btn" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>→</button>
            </div>
          </div>
        )}
      </div>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modal === 'create' ? 'Mark Attendance' : 'Edit Attendance'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            {modal === 'create' && (
              <>
                <div className="form-group">
                  <label className="form-label required">Session ID</label>
                  <input className="form-input" value={form.session_id} onChange={e => setForm({ ...form, session_id: e.target.value })} placeholder="Enter session UUID" />
                </div>
                <div className="form-group">
                  <label className="form-label required">Student ID</label>
                  <input className="form-input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} placeholder="Enter student UUID" />
                </div>
              </>
            )}
            <div className="form-group">
              <label className="form-label required">Status</label>
              <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AttendanceMarkRequest['status'] })}>
                {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-input form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={modal === 'create' ? handleCreate : handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : modal === 'create' ? 'Mark' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}