import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_attendance, list_class_sections, update_attendance } from '../api-client';
import type { AttendanceResponse, AttendanceListParams, AttendanceUpdate, AttendanceStatus, ClassSectionResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function AttendanceHistoryPage() {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [classSections, setClassSections] = useState<ClassSectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({
    page: 1,
    page_size: 20,
    class_section_id: searchParams.get('class_section_id') || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceUpdate>({ status: 'present', correction_reason: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await list_class_sections({ page_size: 100 });
        setClassSections(res.items);
      } catch (e) { console.error(e); }
    };
    loadClasses();
  }, []);
  const loadData = async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const res = await list_attendance(params);
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = (item: AttendanceResponse) => {
    setEditItem(item);
    setForm({ status: item.status, remarks: item.remarks, correction_reason: '' });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.correction_reason) { showToast('error', 'Correction reason is required'); return; }
    if (!editItem) return;
    setSaving(true);
    try {
      const updated = await update_attendance(editItem.id, form);
      setRecords(r => r.map(rec => rec.id === updated.id ? updated : rec));
      showToast('success', 'Attendance updated');
      setModalOpen(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSaving(false); }
  };
  const getStatusPill = (status: AttendanceStatus) => {
    const classes: Record<AttendanceStatus, string> = {
      present: 'pill-success',
      absent: 'pill-danger',
      leave: 'pill-info',
      half_day: 'pill-warning',
    };
    return <span className={`pill ${classes[status]}`}>{status}</span>;
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'class_name', header: 'Class' },
    { key: 'section', header: 'Section' },
    { key: 'student_name', header: 'Student' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as AttendanceStatus) },
    { key: 'submitted_at', header: 'Submitted At', render: v => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance History</h1>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Class Section</label>
          <select className="form-select" value={filters.class_section_id || ''} onChange={e => setFilters(f => ({ ...f, class_section_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Classes</option>
            {classSections.map(cs => <option key={cs.id} value={cs.id}>Class {cs.class_name} - {cs.section}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">From Date</label>
          <input className="form-input" type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="form-group">
          <label className="form-label">To Date</label>
          <input className="form-input" type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AttendanceStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <DataTable data={records} columns={columns} keyField="id" loading={loading} emptyMessage="No attendance records found." />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          )}
        </div>
      </div>
      {modalOpen && editItem && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--gray-50)', borderRadius: 'var(--radius-sm)' }}>
                <strong>{editItem.student_name}</strong> ({editItem.student_roll_number})<br />
                <span style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Class {editItem.class_name} - {editItem.section} • {editItem.date}</span>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as AttendanceStatus }))}>
                  {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <input className="form-input" value={form.remarks || ''} onChange={e => setForm(f => ({ ...f, remarks: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Correction Reason *</label>
                <input className="form-input" placeholder="Explain why this change is needed" value={form.correction_reason} onChange={e => setForm(f => ({ ...f, correction_reason: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}