import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { Student, StudentCreate, StudentUpdate, StudentListParams, EnrollmentStatus } from '../types';
import { GENDER_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    enrollment_status: (searchParams.get('enrollment_status') as EnrollmentStatus) || undefined,
    grade_level: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    student_id: '', first_name: '', last_name: '', date_of_birth: '',
    gender: 'Male', enrollment_status: 'Prospective', email: '', phone: '', address: '', grade_level: '', notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const fetchStudents = async (p: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(p);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchStudents(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (val: string) => {
    setFilters(f => ({ ...f, search: val, page: 1 }));
  };
  const handleStatusFilter = (val: string) => {
    setFilters(f => ({ ...f, enrollment_status: val as EnrollmentStatus || undefined, page: 1 }));
  };
  const handleGradeFilter = (val: string) => {
    setFilters(f => ({ ...f, grade_level: val || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditingStudent(null);
    setForm({ student_id: '', first_name: '', last_name: '', date_of_birth: '', gender: 'Male', enrollment_status: 'Prospective', email: '', phone: '', address: '', grade_level: '', notes: '' });
    setShowModal(true);
  };
  const openEdit = (s: Student) => {
    setEditingStudent(s);
    setForm({
      student_id: s.student_id, first_name: s.first_name, last_name: s.last_name,
      date_of_birth: s.date_of_birth, gender: s.gender, enrollment_status: s.enrollment_status,
      email: s.email || '', phone: s.phone || '', address: s.address || '',
      grade_level: s.grade_level || '', notes: s.notes || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingStudent) {
        const updateData: StudentUpdate = { ...form };
        await update_student(editingStudent.id, updateData);
        setToast({ message: 'Student updated successfully', type: 'success' });
      } else {
        await create_student(form);
        setToast({ message: 'Student created successfully', type: 'success' });
      }
      setShowModal(false);
      fetchStudents(filters);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast({ message: 'Student deleted successfully', type: 'success' });
      fetchStudents(filters);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleInlineStatusChange = async (s: Student, status: EnrollmentStatus) => {
    try {
      await update_student(s.id, { enrollment_status: status });
      fetchStudents(filters);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const getStatusBadgeClass = (status: EnrollmentStatus): string => {
    switch (status) {
      case 'Prospective': return 'badge-gray';
      case 'Enrolled': return 'badge-blue';
      case 'Active': return 'badge-green';
      case 'Inactive': return 'badge-yellow';
      case 'Graduated': return 'badge-purple';
      case 'Transferred': return 'badge-orange';
      default: return 'badge-gray';
    }
  };
  const columns: Column<Student>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'grade_level', header: 'Grade', render: v => v || '—' },
    {
      key: 'enrollment_status', header: 'Status',
      render: (v, row) => (
        <select className="status-select" value={v as string} onChange={e => handleInlineStatusChange(row, e.target.value as EnrollmentStatus)}>
          {ENROLLMENT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      )
    },
    { key: 'email', header: 'Email', render: v => v || '—' },
    { key: 'phone', header: 'Phone', render: v => v || '—' },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" title="View" onClick={() => navigate(`/students/${row.id}`)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      )
    }
  ];
  if (loading && students.length === 0) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{total} students total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Student
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search by name or ID..." value={filters.search || ''} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.enrollment_status || ''} onChange={e => handleStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {ENROLLMENT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <input type="text" className="input" placeholder="e.g. Grade 10" value={filters.grade_level || ''} onChange={e => handleGradeFilter(e.target.value)} />
        </div>
      </div>
      {error && <div className="toast error">{error}</div>}
      {students.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-title">No students found</div>
            <p className="empty-state-text">Get started by adding your first student</p>
            <button className="btn btn-primary" onClick={openCreate}>Add Student</button>
          </div>
        </div>
      ) : (
        <>
          <DataTable data={students} columns={columns} keyExtractor={s => s.id} />
          <div className="pagination">
            <div className="pagination-info">Showing {students.length} of {total} students</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = page <= 3 ? i + 1 : page + i - 2;
                if (p < 1 || p > totalPages) return null;
                return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: p }))}>{p}</button>;
              })}
              <button className="page-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Student ID</label>
                  <input type="text" className="form-input" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))} disabled={!!editingStudent} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Gender</label>
                  <select className="form-input" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as typeof f.gender }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Enrollment Status</label>
                  <select className="form-input" value={form.enrollment_status} onChange={e => setForm(f => ({ ...f, enrollment_status: e.target.value as typeof f.enrollment_status }))}>
                    {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <input type="text" className="form-input" placeholder="e.g. Grade 10" value={form.grade_level || ''} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-input" rows={2} value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}