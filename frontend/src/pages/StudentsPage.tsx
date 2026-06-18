import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { STUDENT_STATUS_OPTIONS } from '../types';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreate>({ email: '', password: '' });
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState<StudentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as StudentStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadStudents = async (params: StudentListParams) => {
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
  useEffect(() => {
    loadStudents(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
      setSearchParams((p) => { value ? p.set('search', value) : p.delete('search'); return p; });
    }, 300);
    setDebounce(timer);
  };
  const handleStatusChange = (value: string) => {
    setFilters((f) => ({ ...f, status: value as StudentStatus || undefined, page: 1 }));
    setSearchParams((p) => { value ? p.set('status', value) : p.delete('status'); return p; });
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_student(createForm);
      setShowCreateModal(false);
      setCreateForm({ email: '', password: '' });
      setToast('Student created successfully');
      loadStudents(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingStudent) return;
    setSubmitting(true);
    try {
      await update_student(editingStudent.id, editForm);
      setShowEditModal(false);
      setEditingStudent(null);
      setToast('Student updated successfully');
      loadStudents(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted successfully');
      loadStudents(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setEditForm({ email: student.email, status: student.status });
    setShowEditModal(true);
  };
  const getStatusPill = (status: StudentStatus) => {
    const cls = status === 'pending' ? 'pill-yellow' : status === 'verified' ? 'pill-green' : status === 'rejected' ? 'pill-red' : 'pill-gray';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as StudentStatus) },
    { key: 'email_verified', header: 'Email Verified', render: (v) => (v ? '✅' : '❌') },
    { key: 'failed_login_attempts', header: 'Failed Logins' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="input input-search"
          placeholder="Search by name or email..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="select" value={filters.status || ''} onChange={(e) => handleStatusChange(e.target.value)}>
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <>
          <DataTable
            data={students}
            columns={columns}
            actions={(row) => (
              <div className="actions">
                <button className="icon-btn" onClick={() => navigate(`/students/${row.id}`)} title="View">👁️</button>
                <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </div>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Student</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Password</label>
                <input type="password" className="form-input" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.email || !createForm.password}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as StudentStatus })}>
                  {STUDENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}