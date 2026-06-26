import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_attendance_records, create_attendance_record, update_attendance_record, delete_attendance_record, get_students, get_classes } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, StudentResponse, ClassResponse, AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceListParams>(() => {
    const initial: AttendanceListParams = { page: 1, page_size: 20 };
    const status = searchParams.get('status');
    const dateFrom = searchParams.get('date_from');
    const dateTo = searchParams.get('date_to');
    if (status) initial.status = status as AttendanceStatus;
    if (dateFrom) initial.date_from = dateFrom;
    if (dateTo) initial.date_to = dateTo;
    return initial;
  });
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreate>({ student_id: '', class_id: '', date: new Date().toISOString().split('T')[0], status: 'present' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadRecords = async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const res = await get_attendance_records(params);
      setRecords(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDropdowns = async () => {
    try {
      const [studentsRes, classesRes] = await Promise.all([get_students({ page_size: 100 }), get_classes({ page_size: 100 })]);
      setStudents(studentsRes.items);
      setClasses(classesRes.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadRecords(filters); }, [filters]);
  useEffect(() => { loadDropdowns(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditing(null); setForm({ student_id: '', class_id: '', date: new Date().toISOString().split('T')[0], status: 'present' }); setShowModal(true); };
  const openEdit = (r: AttendanceResponse) => { setEditing(r); setForm({ student_id: r.student_id, class_id: r.class_id, date: r.date, status: r.status, time_in: r.time_in || '', notes: r.notes || '' }); setShowModal(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editing) {
        const updated = await update_attendance_record(editing.id, { status: form.status, time_in: form.time_in, notes: form.notes } as AttendanceUpdate);
        setRecords(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Attendance updated successfully');
      } else {
        await create_attendance_record(form);
        loadRecords(filters);
        setToast('Attendance recorded successfully');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_attendance_record(id);
      setRecords(prev => prev.filter(r => r.id !== id));
      setToast('Record deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleInlineStatusChange = async (record: AttendanceResponse, newStatus: AttendanceStatus) => {
    try {
      const updated = await update_attendance_record(record.id, { status: newStatus });
      setRecords(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: string, record: AttendanceResponse) => {
    const cls = status === 'present' ? 'pill-green' : status === 'absent' ? 'pill-red' : status === 'late' ? 'pill-yellow' : 'pill-blue';
    return (
      <select className={`pill ${cls}`} value={status} onChange={e => handleInlineStatusChange(record, e.target.value as AttendanceStatus)} style={{ cursor: 'pointer', border: 'none' }}>
        {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    );
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: (v, row) => getStatusPill(v as string, row) },
    { key: 'time_in', header: 'Time In', render: v => v || '—' },
    { key: 'notes', header: 'Notes', render: v => v || '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn delete" onClick={() => handleDelete(row.id)}>🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Attendance</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select className="filter-select" value={filters.class_id || ''} onChange={e => setFilters(f => ({ ...f, class_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AttendanceStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="table-container">
        <DataTable<AttendanceResponse> data={records} columns={columns} loading={loading} emptyMessage="No attendance records found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>← Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next →</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Attendance' : 'Record Attendance'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editing && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Student</label>
                    <select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}>
                      <option value="">Select student...</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Class</label>
                    <select className="form-select" value={form.class_id} onChange={e => setForm(f => ({ ...f, class_id: e.target.value }))}>
                      <option value="">Select class...</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date</label>
                    <input type="date" className="form-input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as AttendanceStatus }))}>
                  {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Time In</label>
                <input type="time" className="form-input" value={form.time_in || ''} onChange={e => setForm(f => ({ ...f, time_in: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}