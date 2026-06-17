import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import { STUDENT_STATUS_OPTIONS } from '../types';
import type { StudentResponse, StudentListParams, StudentCreate, StudentUpdate, StudentStatus } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: (searchParams.get('status') as StudentStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ first_name: '', last_name: '', email: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleStatusFilter = (value: string) => {
    setFilters(f => ({ ...f, status: value as StudentStatus || undefined, page: 1 }));
  };
  const handleCreate = async () => {
    try {
      await create_student(form);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', email: '' });
      setToast('Student created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editStudent) return;
    try {
      const updateData: StudentUpdate = {
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        date_of_birth: form.date_of_birth,
        address: form.address,
        program: form.program,
        enrollment_term: form.enrollment_term
      };
      await update_student(editStudent.id, updateData);
      setEditStudent(null);
      setShowModal(false);
      setToast('Student updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openCreate = () => {
    setEditStudent(null);
    setForm({ first_name: '', last_name: '', email: '' });
    setShowModal(true);
  };
  const openEdit = (student: StudentResponse) => {
    setEditStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      date_of_birth: student.date_of_birth,
      address: student.address,
      program: student.program,
      enrollment_term: student.enrollment_term
    });
    setShowModal(true);
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress_percentage', header: 'Progress', render: v => (
      <div>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search name or email..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<StudentResponse>
              data={students}
              columns={columns}
              actions={row => (
                <>
                  <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${row.id}`)}>View</button>
                  <button className="btn btn-sm btn-icon" onClick={() => openEdit(row)}>✏️</button>
                  <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
                </>
              )}
            />
            {students.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {students.length} of {total} students</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                  <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label">First Name <span className="required">*</span></label>
              <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name <span className="required">*</span></label>
              <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Email <span className="required">*</span></label>
              <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} disabled={!!editStudent} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input className="form-input" type="date" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value || null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Program</label>
              <input className="form-input" value={form.program || ''} onChange={e => setForm(f => ({ ...f, program: e.target.value || null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Enrollment Term</label>
              <input className="form-input" value={form.enrollment_term || ''} onChange={e => setForm(f => ({ ...f, enrollment_term: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editStudent ? handleUpdate : handleCreate}>{editStudent ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}