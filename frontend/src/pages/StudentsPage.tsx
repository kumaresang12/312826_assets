import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams } from '../types';
import { STUDENT_STATUS_OPTIONS, ONBOARDING_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    onboarding_status: searchParams.get('onboarding_status') || '',
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreate>({ email: '', first_name: '', last_name: '' });
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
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
  useEffect(() => {
    loadStudents(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_student(createForm);
      showToast('Student created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ email: '', first_name: '', last_name: '' });
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEdit = async () => {
    if (!editingStudent) return;
    try {
      await update_student(editingStudent.id, editForm);
      showToast('Student updated successfully', 'success');
      setShowEditModal(false);
      setEditingStudent(null);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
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
  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setEditForm({ first_name: student.first_name, last_name: student.last_name, status: student.status });
    setShowEditModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getOnboardingPill = (status: string) => {
    const colors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-yellow', completed: 'pill-green' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'onboarding_status', header: 'Onboarding', render: (v) => getOnboardingPill(String(v)) },
    { key: 'onboarding_progress_percentage', header: 'Progress', render: (v) => (
      <div style={{ width: '80px' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => navigate(`/students/${row.id}`)} title="View">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Student</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input type="text" className="filter-input" placeholder="Search by name or email..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
          <select className="filter-select" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.onboarding_status} onChange={e => setFilters(f => ({ ...f, onboarding_status: e.target.value, page: 1 }))}>
            <option value="">All Onboarding</option>
            {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={students} columns={columns} keyField="id" onRowClick={row => navigate(`/students/${row.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Student</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.first_name} onChange={e => setCreateForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.last_name} onChange={e => setCreateForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="text" className="form-input" value={createForm.phone_number || ''} onChange={e => setCreateForm(f => ({ ...f, phone_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className="form-input" value={createForm.date_of_birth || ''} onChange={e => setCreateForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as StudentUpdate['status'] }))}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}