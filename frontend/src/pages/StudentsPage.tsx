import { useState, useEffect } from 'react';
import { list_students, create_student, update_student, delete_student, list_programs, list_cohorts, list_users } from '../api-client';
import type { StudentResponse, StudentCreate, StudentListParams, ProgramResponse, CohortResponse, UserResponse } from '../types';
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const [data, setData] = useState<StudentResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [cohorts, setCohorts] = useState<CohortResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ user_id: '', program_id: '', enrollment_date: '', status: 'active' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const [res, p, c, u] = await Promise.all([list_students(filters), list_programs({ page_size: 100 }), list_cohorts({ page_size: 100 }), list_users({ role: 'student', page_size: 100 })]);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setPrograms(p.items); setCohorts(c.items); setUsers(u.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ user_id: users[0]?.id || '', program_id: programs[0]?.id || '', enrollment_date: new Date().toISOString().split('T')[0], status: 'active' }); setModalOpen(true); };
  const handleEdit = (item: StudentResponse) => { setEditItem(item); setForm({ user_id: item.user_id, program_id: item.program_id, cohort_id: item.cohort_id || undefined, enrollment_date: item.enrollment_date, expected_graduation_date: item.expected_graduation_date || undefined, date_of_birth: item.date_of_birth || undefined, gender: item.gender as StudentCreate['gender'], nationality: item.nationality || undefined, national_id: item.national_id || undefined, address: item.address || undefined, emergency_contact_name: item.emergency_contact_name || undefined, emergency_contact_phone: item.emergency_contact_phone || undefined, medical_notes: item.medical_notes || undefined, status: item.status }); setModalOpen(true); };
  const handleDelete = async (item: StudentResponse) => { if (window.confirm(`Delete student ${item.student_number}?`)) { try { await delete_student(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_student(editItem.id, form); } else { await create_student(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const getAttendanceClass = (rate: number | null) => { if (!rate) return ''; return rate >= 85 ? 'high' : rate >= 70 ? 'medium' : 'low'; };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'user', header: 'Name', render: (_, row) => row.user?.full_name || '-' },
    { key: 'user', header: 'Email', render: (_, row) => row.user?.email || '-' },
    { key: 'program_name', header: 'Program' },
    { key: 'cohort_name', header: 'Cohort', render: v => v ? String(v) : '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'active' ? 'green' : v === 'graduated' ? 'blue' : v === 'withdrawn' ? 'gray' : v === 'suspended' ? 'red' : 'yellow'}`}>{String(v)}</span> },
    { key: 'attendance_rate', header: 'Attendance', render: v => v !== null ? <span className={`attendance-rate ${getAttendanceClass(v as number)}`}>{(v as number).toFixed(1)}%</span> : '-' },
    { key: 'enrollment_date', header: 'Enrolled', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Students</h1><p className="page-subtitle">Manage student records</p></div>
        <button className="btn btn-primary" onClick={handleCreate}><svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group search-input"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg><input className="input" placeholder="Search students..." value={filters.search || ''} onChange={e => setFilters({...filters, search: e.target.value, page: 1})} /></div>
        <div className="filter-group"><label className="filter-label">Program</label><select className="select" value={filters.program_id || ''} onChange={e => setFilters({...filters, program_id: e.target.value || undefined, page: 1})}><option value="">All</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Cohort</label><select className="select" value={filters.cohort_id || ''} onChange={e => setFilters({...filters, cohort_id: e.target.value || undefined, page: 1})}><option value="">All</option>{cohorts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="select" value={filters.status || ''} onChange={e => setFilters({...filters, status: e.target.value as StudentListParams['status'] || undefined, page: 1})}><option value="">All</option>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm btn-icon" onClick={() => handleEdit(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button><button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button></>)} />
      <div className="pagination"><span className="pagination-info">Showing {data.length} of {total}</span><div className="pagination-btns"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({...filters, page: (filters.page || 1) - 1})}>Previous</button><button className="pagination-btn active">{filters.page}</button><button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({...filters, page: (filters.page || 1) + 1})}>Next</button></div></div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Student' : 'Add Student'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label required">User</label><select className="form-select" value={form.user_id} onChange={e => setForm({...form, user_id: e.target.value})} disabled={!!editItem}>{users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>)}</select></div>
            <div className="form-row"><div className="form-group"><label className="form-label required">Program</label><select className="form-select" value={form.program_id} onChange={e => setForm({...form, program_id: e.target.value})}>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div><div className="form-group"><label className="form-label">Cohort</label><select className="form-select" value={form.cohort_id || ''} onChange={e => setForm({...form, cohort_id: e.target.value || undefined})}><option value="">None</option>{cohorts.filter(c => c.program_id === form.program_id).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div></div>
            <div className="form-row"><div className="form-group"><label className="form-label required">Enrollment Date</label><input className="form-input" type="date" value={form.enrollment_date} onChange={e => setForm({...form, enrollment_date: e.target.value})} /></div><div className="form-group"><label className="form-label">Expected Graduation</label><input className="form-input" type="date" value={form.expected_graduation_date || ''} onChange={e => setForm({...form, expected_graduation_date: e.target.value || undefined})} /></div></div>
            <div className="form-row"><div className="form-group"><label className="form-label">Date of Birth</label><input className="form-input" type="date" value={form.date_of_birth || ''} onChange={e => setForm({...form, date_of_birth: e.target.value || undefined})} /></div><div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={form.gender || ''} onChange={e => setForm({...form, gender: e.target.value as StudentCreate['gender'] || undefined})}><option value="">Select</option>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div></div>
            <div className="form-row"><div className="form-group"><label className="form-label">Nationality</label><input className="form-input" value={form.nationality || ''} onChange={e => setForm({...form, nationality: e.target.value})} /></div><div className="form-group"><label className="form-label">National ID</label><input className="form-input" value={form.national_id || ''} onChange={e => setForm({...form, national_id: e.target.value})} /></div></div>
            <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})} /></div>
            <div className="form-row"><div className="form-group"><label className="form-label">Emergency Contact</label><input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({...form, emergency_contact_name: e.target.value})} placeholder="Name" /></div><div className="form-group"><label className="form-label">Emergency Phone</label><input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({...form, emergency_contact_phone: e.target.value})} /></div></div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value as StudentCreate['status']})}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}