import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_students, create_student, update_student, delete_student } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams } from '../types';
import { GRADE_LEVEL_OPTIONS, STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ full_name: '', email: '', grade_level: '9' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await get_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadStudents(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setSearchDebounce(t);
  };
  const openCreate = () => { setEditing(null); setForm({ full_name: '', email: '', grade_level: '9', status: 'active' }); setShowModal(true); };
  const openEdit = (s: StudentResponse) => { setEditing(s); setForm({ full_name: s.full_name, email: s.email, phone: s.phone || '', grade_level: s.grade_level, emergency_contact_name: s.emergency_contact_name || '', emergency_contact_phone: s.emergency_contact_phone || '', status: s.status }); setShowModal(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editing) {
        const updated = await update_student(editing.id, form as StudentUpdate);
        setStudents(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Student updated successfully');
      } else {
        await create_student(form);
        loadStudents(filters);
        setToast('Student created successfully');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setStudents(prev => prev.filter(s => s.id !== id));
      setToast('Student deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : status === 'graduated' ? 'pill-blue' : 'pill-orange';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'grade_level', header: 'Grade', render: v => `Grade ${v}` },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'enrolled_classes_count', header: 'Classes' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn view" onClick={() => navigate(`/students/${row.id}`)}>👁</button>
        <button className="icon-btn edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn delete" onClick={() => handleDelete(row.id)}>🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name or email..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, grade_level: e.target.value as typeof f.grade_level || undefined, page: 1 }))}>
            <option value="">All Grades</option>
            {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof f.status || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        <DataTable<StudentResponse> data={students} columns={columns} loading={loading} emptyMessage="No students found" />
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
              <h2 className="modal-title">{editing ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Grade Level</label>
                <select className="form-select" value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value as typeof f.grade_level }))}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input type="text" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'active'} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof f.status }))}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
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