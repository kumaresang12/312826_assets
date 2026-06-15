import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student, list_departments, list_users } from '../api-client';
import type { Student, StudentCreate, StudentUpdate, Department, User } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [atRiskFilter, setAtRiskFilter] = useState(searchParams.get('is_at_risk') === 'true');
  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentCreate>({ user_id: '', student_id_number: '', first_name: '', last_name: '', email: '', enrollment_status: 'enrolled', enrollment_date: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{type:'success'|'error',msg:string}|null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, d, u] = await Promise.all([
        list_students({ search: search || undefined, enrollment_status: statusFilter as StudentCreate['enrollment_status'] || undefined, department_id: deptFilter || undefined, is_at_risk: atRiskFilter || undefined, page, page_size: 20 }),
        list_departments({ page_size: 100 }),
        list_users({ role: 'student', page_size: 100 })
      ]);
      setStudents(s.items);
      setTotal(s.total);
      setDepartments(d.items);
      setUsers(u.items);
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setLoading(false);
  };
  useEffect(() => { loadData(); }, [search, statusFilter, deptFilter, atRiskFilter, page]);
  const openCreate = () => { setEditStudent(null); setForm({ user_id: '', student_id_number: '', first_name: '', last_name: '', email: '', enrollment_status: 'enrolled', enrollment_date: new Date().toISOString().split('T')[0] }); setModalOpen(true); };
  const openEdit = (s: Student) => { setEditStudent(s); setForm({ user_id: s.user_id, student_id_number: s.student_id_number, first_name: s.first_name, last_name: s.last_name, email: s.email, enrollment_status: s.enrollment_status, enrollment_date: s.enrollment_date, date_of_birth: s.date_of_birth, grade_level: s.grade_level, department_id: s.department_id, photo_privacy_enabled: s.photo_privacy_enabled }); setModalOpen(true); };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editStudent) { await update_student(editStudent.id, form as StudentUpdate); setToast({type:'success',msg:'Student updated'}); }
      else { await create_student(form); setToast({type:'success',msg:'Student created'}); }
      setModalOpen(false);
      loadData();
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setSaving(false);
  };
  const handleDelete = async (s: Student) => {
    if (!window.confirm(`Delete student ${s.first_name} ${s.last_name}?`)) return;
    try { await delete_student(s.id); setToast({type:'success',msg:'Student deleted'}); loadData(); }
    catch (e) { setToast({type:'error',msg:(e as Error).message}); }
  };
  const columns = [
    { key: 'student_id_number' as keyof Student, header: 'ID' },
    { key: 'first_name' as keyof Student, header: 'Name', render: (_: Student[keyof Student], r: Student) => <span className="table-cell-primary">{r.first_name} {r.last_name}</span> },
    { key: 'email' as keyof Student, header: 'Email' },
    { key: 'grade_level' as keyof Student, header: 'Grade', render: (v: Student[keyof Student]) => v ? String(v) : '-' },
    { key: 'enrollment_status' as keyof Student, header: 'Status', render: (v: Student[keyof Student]) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'attendance_rate' as keyof Student, header: 'Attendance', render: (v: Student[keyof Student]) => v !== null && v !== undefined ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'is_at_risk' as keyof Student, header: 'At Risk', render: (v: Student[keyof Student]) => v ? <span className="pill pill-error">Yes</span> : '-' },
    { key: 'id' as keyof Student, header: 'Actions', render: (_: Student[keyof Student], r: Student) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Students</h1><p className="page-subtitle">Manage student records</p></div>
        <button className="btn btn-primary" onClick={openCreate}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="">All Statuses</option>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Department</label><select className="input" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}><option value="">All Departments</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
        <div className="filter-group" style={{alignSelf:'flex-end'}}><label className="checkbox-wrapper"><input type="checkbox" checked={atRiskFilter} onChange={e => setAtRiskFilter(e.target.checked)} /> At-Risk Only</label></div>
      </div>
      <div className="card">
        <DataTable data={students} columns={columns} loading={loading} onRowClick={r => navigate(`/students/${r.id}`)} emptyMessage="No students found." />
        {total > 20 && (
          <div className="pagination">
            <span className="pagination-info">Showing {(page-1)*20+1}-{Math.min(page*20,total)} of {total}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>&lt;</button>
              <button className="pagination-btn active">{page}</button>
              <button className="pagination-btn" disabled={page*20>=total} onClick={() => setPage(p=>p+1)}>&gt;</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">User <span className="required">*</span></label><select className="form-input" value={form.user_id} onChange={e => setForm({...form, user_id: e.target.value})}><option value="">Select User</option>{users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Student ID <span className="required">*</span></label><input className="form-input" value={form.student_id_number} onChange={e => setForm({...form, student_id_number: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Enrollment Date <span className="required">*</span></label><input type="date" className="form-input" value={form.enrollment_date} onChange={e => setForm({...form, enrollment_date: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name <span className="required">*</span></label><input className="form-input" value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Last Name <span className="required">*</span></label><input className="form-input" value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="form-input" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Status <span className="required">*</span></label><select className="form-input" value={form.enrollment_status} onChange={e => setForm({...form, enrollment_status: e.target.value as StudentCreate['enrollment_status']})}>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Grade Level</label><input className="form-input" value={form.grade_level || ''} onChange={e => setForm({...form, grade_level: e.target.value || null})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm({...form, date_of_birth: e.target.value || null})} /></div>
                <div className="form-group"><label className="form-label">Department</label><select className="form-input" value={form.department_id || ''} onChange={e => setForm({...form, department_id: e.target.value || null})}><option value="">None</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="checkbox-wrapper"><input type="checkbox" checked={form.photo_privacy_enabled || false} onChange={e => setForm({...form, photo_privacy_enabled: e.target.checked})} /> Photo Privacy Enabled</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}><span className="toast-message">{toast.msg}</span></div>}
    </div>
  );
}