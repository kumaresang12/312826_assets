import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student, list_classes } from '../api-client';
import type { Student, StudentCreate, StudentUpdate, StudentListParams, Class } from '../types';
import { GENDER_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ enrollment_status: searchParams.get('enrollment_status') as StudentListParams['enrollment_status'] || undefined });
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentCreate>({ student_id: '', first_name: '', last_name: '', date_of_birth: '', gender: 'Male', enrollment_status: 'Prospective', grade_level: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const [res, cls] = await Promise.all([list_students({ ...f, page: p, page_size: 20 }), list_classes({ page_size: 100 })]);
      setStudents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setClasses(cls.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(1, filters); }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: v || undefined })); setPage(1); }, 300));
  };
  const handleFilter = (key: keyof StudentListParams, v: string) => {
    setFilters(f => ({ ...f, [key]: v || undefined }));
    setPage(1);
  };
  const openCreate = () => { setForm({ student_id: '', first_name: '', last_name: '', date_of_birth: '', gender: 'Male', enrollment_status: 'Prospective', grade_level: '' }); setModal('create'); };
  const openEdit = (s: Student) => { setEditStudent(s); setForm({ student_id: s.student_id, first_name: s.first_name, last_name: s.last_name, date_of_birth: s.date_of_birth, gender: s.gender, enrollment_status: s.enrollment_status, grade_level: s.grade_level, email: s.email, phone: s.phone, address: s.address, notes: s.notes }); setModal('edit'); };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (modal === 'create') { await create_student(form); showToast('Student created', 'success'); }
      else if (editStudent) { await update_student(editStudent.id, form as StudentUpdate); showToast('Student updated', 'success'); }
      setModal(null);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (s: Student) => {
    if (!window.confirm(`Delete ${s.first_name} ${s.last_name}?`)) return;
    try { await delete_student(s.id); showToast('Student deleted', 'success'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const statusPill = (status: string) => {
    const map: Record<string, string> = { Prospective: 'pill-gray', Enrolled: 'pill-blue', Active: 'pill-green', Inactive: 'pill-yellow', Graduated: 'pill-purple', Transferred: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<Student>[] = [
    { key: 'student_id', header: 'ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'enrollment_status', header: 'Status', render: (v) => statusPill(v as string) },
    { key: 'phone', header: 'Phone', render: (v) => v || '-' },
    { key: 'email', header: 'Email', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }} title="View">👁️</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )},
  ];
  const gradeOptions = [...new Set(students.map(s => s.grade_level))];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Students</h1><p className="page-subtitle">{total} students total</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filter-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Name or ID..." onChange={(e) => handleSearch(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.enrollment_status || ''} onChange={(e) => handleFilter('enrollment_status', e.target.value)}><option value="">All</option>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Grade</label><select className="input" value={filters.grade_level || ''} onChange={(e) => handleFilter('grade_level', e.target.value)}><option value="">All</option>{gradeOptions.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Class</label><select className="input" value={filters.class_id || ''} onChange={(e) => handleFilter('class_id', e.target.value)}><option value="">All</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner" /></div> : students.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">👨‍🎓</div><div className="empty-state-text">No students found</div><button className="btn btn-primary" onClick={openCreate}>Add Student</button></div>
        ) : (
          <>
            <DataTable data={students} columns={columns} keyField="id" onRowClick={(row) => navigate(`/students/${row.id}`)} />
            <div className="pagination">
              <div className="pagination-info">Showing {students.length} of {total}</div>
              <div className="pagination-controls">
                <button className="pagination-btn" disabled={page <= 1} onClick={() => { setPage(p => p - 1); loadData(page - 1); }}>Prev</button>
                {[...Array(Math.min(5, totalPages))].map((_, i) => {
                  const p = i + 1;
                  return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => { setPage(p); loadData(p); }}>{p}</button>;
                })}
                <button className="pagination-btn" disabled={page >= totalPages} onClick={() => { setPage(p => p + 1); loadData(page + 1); }}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{modal === 'create' ? 'Add Student' : 'Edit Student'}</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Student ID</label><input className="form-input" value={form.student_id} onChange={(e) => setForm(f => ({ ...f, student_id: e.target.value }))} disabled={modal === 'edit'} /></div>
                <div className="form-group"><label className="form-label required">Grade Level</label><input className="form-input" value={form.grade_level} onChange={(e) => setForm(f => ({ ...f, grade_level: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth} onChange={(e) => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Gender</label><select className="form-input" value={form.gender} onChange={(e) => setForm(f => ({ ...f, gender: e.target.value as typeof form.gender }))}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label required">Enrollment Status</label><select className="form-input" value={form.enrollment_status} onChange={(e) => setForm(f => ({ ...f, enrollment_status: e.target.value as typeof form.enrollment_status }))}>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm(f => ({ ...f, email: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-input" value={form.address || ''} onChange={(e) => setForm(f => ({ ...f, address: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}