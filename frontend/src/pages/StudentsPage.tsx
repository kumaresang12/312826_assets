import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ first_name: '', last_name: '', email: '', date_of_birth: '', status: 'active' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [programDebounce, setProgramDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadStudents(filters); }, [filters]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleProgramChange = (value: string) => {
    if (programDebounce) clearTimeout(programDebounce);
    setProgramDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, program: value || undefined, page: 1 }));
    }, 300));
  };
  const handleStatusChange = (value: string) => {
    setFilters(f => ({ ...f, status: value === '' ? undefined : value as StudentStatus, page: 1 }));
  };
  const openCreateModal = () => {
    setEditStudent(null);
    setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', status: 'active' });
    setModalOpen(true);
  };
  const openEditModal = (student: StudentResponse) => {
    setEditStudent(student);
    setForm({ first_name: student.first_name, last_name: student.last_name, email: student.email, phone: student.phone, date_of_birth: student.date_of_birth, address: student.address, program: student.program, status: student.status, emergency_contact_name: student.emergency_contact_name, emergency_contact_phone: student.emergency_contact_phone });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.first_name || !form.last_name || !form.email || !form.date_of_birth) return;
    setSubmitting(true);
    try {
      if (editStudent) {
        const updateData: StudentUpdate = { ...form };
        await update_student(editStudent.id, updateData);
        showToast('success', 'Student updated successfully');
      } else {
        await create_student(form);
        showToast('success', 'Student created successfully');
      }
      setModalOpen(false);
      loadStudents(filters);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      showToast('success', 'Student deleted');
      loadStudents(filters);
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const getStatusPill = (status: StudentStatus) => {
    const cls = status === 'active' ? 'pill-success' : status === 'inactive' ? 'pill-gray' : status === 'graduated' ? 'pill-info' : 'pill-danger';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getAttendanceBadge = (pct: number | null) => {
    if (pct === null) return '-';
    const cls = pct >= 90 ? 'good' : pct >= 75 ? 'warning' : 'danger';
    return <span className={`attendance-badge ${cls}`}>{pct.toFixed(1)}%</span>;
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'status', header: 'Status', render: (_, r) => getStatusPill(r.status) },
    { key: 'attendance_percentage', header: 'Attendance', render: (_, r) => getAttendanceBadge(r.attendance_percentage) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEditModal(r)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="btn-icon danger" onClick={() => handleDelete(r)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{total} total students</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Student
        </button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or ID..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-input" onChange={e => handleStatusChange(e.target.value)} defaultValue="">
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="text" className="filter-input" placeholder="Filter by program..." onChange={e => handleProgramChange(e.target.value)} />
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : (
          <DataTable data={students} columns={columns} keyExtractor={r => r.id} onRowClick={r => navigate(`/students/${r.id}`)} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <input type="text" className="form-input" value={form.program || ''} onChange={e => setForm({ ...form, program: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as StudentStatus })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="text" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.first_name || !form.last_name || !form.email || !form.date_of_birth}>
                {submitting ? 'Saving...' : editStudent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}