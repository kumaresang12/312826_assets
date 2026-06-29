import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, Status, ProfileStatus } from '../types';
import { STATUS_OPTIONS, PROFILE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: (searchParams.get('status') as Status) || undefined,
    profile_status: undefined,
    page: 1,
    page_size: 20,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreate>({ email: '', password: '', full_name: '' });
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStudents(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_student(createForm);
      setShowCreateModal(false);
      setCreateForm({ email: '', password: '', full_name: '' });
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
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student ${student.full_name}?`)) return;
    try {
      await delete_student(student.id);
      setToast('Student deleted');
      loadStudents(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setEditForm({
      full_name: student.full_name,
      date_of_birth: student.date_of_birth,
      phone_number: student.phone_number,
      nationality: student.nationality,
      status: student.status,
    });
    setShowEditModal(true);
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'profile_status', header: 'Profile', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'profile_completion_percent', header: 'Completion', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }}></div>
        </div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${row.id}`)}>View</button>
        <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Student</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as Status || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.profile_status || ''} onChange={e => setFilters(f => ({ ...f, profile_status: e.target.value as ProfileStatus || undefined, page: 1 }))}>
          <option value="">All Profile Statuses</option>
          {PROFILE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">Error: {error}</div> : (
          <>
            <DataTable data={students} columns={columns} />
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', padding: '0.5rem 0' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Showing {students.length} of {total}</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                  <span style={{ padding: '0.25rem 0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Student</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Password (min 12 chars)</label>
                <input type="password" className="form-input" value={createForm.password} onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={createForm.full_name} onChange={e => setCreateForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className="form-input" value={createForm.date_of_birth || ''} onChange={e => setCreateForm(f => ({ ...f, date_of_birth: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="text" className="form-input" value={createForm.phone_number || ''} onChange={e => setCreateForm(f => ({ ...f, phone_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Nationality</label>
                <input type="text" className="form-input" value={createForm.nationality || ''} onChange={e => setCreateForm(f => ({ ...f, nationality: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className="form-input" value={editForm.date_of_birth || ''} onChange={e => setEditForm(f => ({ ...f, date_of_birth: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="text" className="form-input" value={editForm.phone_number || ''} onChange={e => setEditForm(f => ({ ...f, phone_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Nationality</label>
                <input type="text" className="form-input" value={editForm.nationality || ''} onChange={e => setEditForm(f => ({ ...f, nationality: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Status }))}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}