import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ search: '', status: searchParams.get('status') as StudentStatus || undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ email: '', first_name: '', last_name: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStudents(filters); }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounce(timeout);
  };
  const handleStatusChange = (value: string) => {
    setFilters(f => ({ ...f, status: value as StudentStatus || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditingStudent(null);
    setForm({ email: '', first_name: '', last_name: '' });
    setShowModal(true);
  };
  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({ email: student.email, first_name: student.first_name, last_name: student.last_name, phone: student.phone, date_of_birth: student.date_of_birth });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingStudent) {
        const updateData: StudentUpdate = { first_name: form.first_name, last_name: form.last_name, phone: form.phone, date_of_birth: form.date_of_birth };
        await update_student(editingStudent.id, updateData);
        showToast('Student updated successfully', 'success');
      } else {
        await create_student(form);
        showToast('Student created successfully', 'success');
      }
      setShowModal(false);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      showToast('Student deleted successfully', 'success');
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: StudentStatus) => {
    const colors: Record<StudentStatus, string> = { incomplete: 'pill-gray', pending_verification: 'pill-yellow', verified: 'pill-blue', active: 'pill-green' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as StudentStatus) },
    { key: 'profile_completion_percentage', header: 'Profile', render: (v) => (
      <div><div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div><div className="progress-text">{v}%</div></div>
    )},
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleStatusChange(e.target.value)}>
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading students...</div> : (
          <>
            <DataTable data={students} columns={columns} onRowClick={(row) => navigate(`/students/${row.id}`)} actions={(row) => (
              <>
                <button className="btn-icon" onClick={() => navigate(`/students/${row.id}`)} title="View">👁️</button>
                <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {students.length} of {total} students</span>
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} disabled={!!editingStudent} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.first_name} onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.last_name} onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={(e) => setForm(f => ({ ...f, date_of_birth: e.target.value || null }))} />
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