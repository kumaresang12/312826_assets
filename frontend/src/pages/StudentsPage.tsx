import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({ search: '', status: searchParams.get('status') as StudentListParams['status'] || undefined, page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ email: '', full_name: '' });
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (f: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(f);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_student(form);
      setShowCreate(false);
      setForm({ email: '', full_name: '' });
      loadData(filters);
      setToast('Student created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSaving(true);
    try {
      await update_student(showEdit.id, editForm);
      setShowEdit(null);
      loadData(filters);
      setToast('Student updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(id);
      loadData(filters);
      setToast('Student deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (s: StudentResponse) => {
    setShowEdit(s);
    setEditForm({ full_name: s.full_name, phone_number: s.phone_number, date_of_birth: s.date_of_birth, address: s.address, program: s.program, enrollment_term: s.enrollment_term, status: s.status });
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const getProgressClass = (p: number) => p <= 25 ? 'low' : p <= 50 ? 'medium' : p <= 75 ? 'high' : 'complete';
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'status', header: 'Status', render: (_, r) => <span className={`pill pill-${r.status}`}>{r.status.replace('_', ' ')}</span> },
    { key: 'progress_percentage', header: 'Progress', render: (_, r) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: 80 }}><div className={`progress-fill ${getProgressClass(r.progress_percentage)}`} style={{ width: `${r.progress_percentage}%` }} /></div>
        <span style={{ fontSize: '0.75rem' }}>{r.progress_percentage}%</span>
      </div>
    )},
    { key: 'created_at', header: 'Created', render: (_, r) => formatDate(r.created_at) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(r)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Student</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as StudentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={students} columns={columns} onRowClick={r => navigate(`/students/${r.id}`)} loading={loading} emptyMessage="No students found." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Student</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Full Name <span className="required">*</span></label><input className="form-input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone_number || ''} onChange={e => setForm(f => ({ ...f, phone_number: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Date of Birth</label><input className="form-input" type="date" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={form.program || ''} onChange={e => setForm(f => ({ ...f, program: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Enrollment Term</label><input className="form-input" value={form.enrollment_term || ''} onChange={e => setForm(f => ({ ...f, enrollment_term: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.email || !form.full_name}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Student</span><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Full Name <span className="required">*</span></label><input className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone_number || ''} onChange={e => setEditForm(f => ({ ...f, phone_number: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Date of Birth</label><input className="form-input" type="date" value={editForm.date_of_birth || ''} onChange={e => setEditForm(f => ({ ...f, date_of_birth: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={editForm.program || ''} onChange={e => setEditForm(f => ({ ...f, program: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Enrollment Term</label><input className="form-input" value={editForm.enrollment_term || ''} onChange={e => setEditForm(f => ({ ...f, enrollment_term: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as StudentUpdate['status'] }))}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}