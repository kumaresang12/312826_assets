import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student, validate_student } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus, IntakeChannel } from '../types';
import { STUDENT_STATUS_OPTIONS, INTAKE_CHANNEL_OPTIONS, EDUCATION_LEVEL_OPTIONS } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: (searchParams.get('status') as StudentStatus) || undefined,
    intake_channel: undefined,
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [validating, setValidating] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreate>({
    first_name: '',
    last_name: '',
    email: '',
    phone: null,
    ssn: null,
    date_of_birth: '',
    address_line1: null,
    address_line2: null,
    city: null,
    state: null,
    postal_code: null,
    country: 'USA',
    prior_education_level: null,
    gpa: null,
    intended_program: null,
    intake_channel: 'web'
  });
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const loadData = async (params: StudentListParams) => {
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
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timer);
  };
  const handleCreate = async () => {
    try {
      await create_student(createForm);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '', last_name: '', email: '', phone: null, ssn: null, date_of_birth: '',
        address_line1: null, address_line2: null, city: null, state: null, postal_code: null,
        country: 'USA', prior_education_level: null, gpa: null, intended_program: null, intake_channel: 'web'
      });
      loadData(filters);
      setToast('Student created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student);
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      address_line1: student.address_line1,
      address_line2: student.address_line2,
      city: student.city,
      state: student.state,
      postal_code: student.postal_code,
      country: student.country,
      prior_education_level: student.prior_education_level,
      gpa: student.gpa,
      intended_program: student.intended_program,
      status: student.status
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editingStudent) return;
    try {
      await update_student(editingStudent.id, editForm);
      setShowEditModal(false);
      setEditingStudent(null);
      loadData(filters);
      setToast('Student updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      loadData(filters);
      setToast('Student deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleValidate = async (id: string) => {
    setValidating(id);
    try {
      const result = await validate_student(id);
      loadData(filters);
      setToast(result.passed ? 'Validation passed' : 'Validation completed with errors');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setValidating(null);
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'intake_channel', header: 'Channel', render: (v) => <span className="pill">{String(v)}</span> },
    { key: 'validation_passed', header: 'Valid', render: (v) => v ? <span className="icon-success">✓</span> : <span className="icon-error">✗</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Student</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or email..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: (e.target.value as StudentStatus) || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.intake_channel || ''}
          onChange={e => setFilters(f => ({ ...f, intake_channel: (e.target.value as IntakeChannel) || undefined, page: 1 }))}
        >
          <option value="">All Channels</option>
          {INTAKE_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div style={{ color: 'var(--error)' }}>Error: {error}</div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            <p>No students found</p>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Add First Student</button>
          </div>
        ) : (
          <>
            <DataTable
              data={students}
              columns={columns}
              onRowClick={row => navigate(`/students/${row.id}`)}
              actions={row => (
                <div className="actions">
                  <button className="btn btn-sm btn-secondary" onClick={() => handleValidate(row.id)} disabled={validating === row.id}>
                    {validating === row.id ? '...' : 'Validate'}
                  </button>
                  <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                  <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </div>
              )}
            />
            <div className="pagination">
              <button className="page-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="page-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Student</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={createForm.first_name} onChange={e => setCreateForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={createForm.last_name} onChange={e => setCreateForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">SSN (XXX-XX-XXXX)</label>
                  <input className="form-input" value={createForm.ssn || ''} onChange={e => setCreateForm(f => ({ ...f, ssn: e.target.value || null }))} placeholder="123-45-6789" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={createForm.date_of_birth} onChange={e => setCreateForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Intake Channel</label>
                  <select className="form-select" value={createForm.intake_channel} onChange={e => setCreateForm(f => ({ ...f, intake_channel: e.target.value as IntakeChannel }))}>
                    {INTAKE_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={createForm.address_line1 || ''} onChange={e => setCreateForm(f => ({ ...f, address_line1: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={createForm.address_line2 || ''} onChange={e => setCreateForm(f => ({ ...f, address_line2: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={createForm.city || ''} onChange={e => setCreateForm(f => ({ ...f, city: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={createForm.state || ''} onChange={e => setCreateForm(f => ({ ...f, state: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input className="form-input" value={createForm.postal_code || ''} onChange={e => setCreateForm(f => ({ ...f, postal_code: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <input className="form-input" value={createForm.country || 'USA'} onChange={e => setCreateForm(f => ({ ...f, country: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Prior Education</label>
                  <select className="form-select" value={createForm.prior_education_level || ''} onChange={e => setCreateForm(f => ({ ...f, prior_education_level: (e.target.value as typeof createForm.prior_education_level) || null }))}>
                    <option value="">Select...</option>
                    {EDUCATION_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA (0-4)</label>
                  <input type="number" min="0" max="4" step="0.01" className="form-input" value={createForm.gpa ?? ''} onChange={e => setCreateForm(f => ({ ...f, gpa: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Intended Program</label>
                <input className="form-input" value={createForm.intended_program || ''} onChange={e => setCreateForm(f => ({ ...f, intended_program: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create Student</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={editForm.address_line1 || ''} onChange={e => setEditForm(f => ({ ...f, address_line1: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={editForm.address_line2 || ''} onChange={e => setEditForm(f => ({ ...f, address_line2: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={editForm.city || ''} onChange={e => setEditForm(f => ({ ...f, city: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={editForm.state || ''} onChange={e => setEditForm(f => ({ ...f, state: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input className="form-input" value={editForm.postal_code || ''} onChange={e => setEditForm(f => ({ ...f, postal_code: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <input className="form-input" value={editForm.country || ''} onChange={e => setEditForm(f => ({ ...f, country: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Prior Education</label>
                  <select className="form-select" value={editForm.prior_education_level || ''} onChange={e => setEditForm(f => ({ ...f, prior_education_level: (e.target.value as typeof editForm.prior_education_level) || null }))}>
                    <option value="">Select...</option>
                    {EDUCATION_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA (0-4)</label>
                  <input type="number" min="0" max="4" step="0.01" className="form-input" value={editForm.gpa ?? ''} onChange={e => setEditForm(f => ({ ...f, gpa: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Intended Program</label>
                <input className="form-input" value={editForm.intended_program || ''} onChange={e => setEditForm(f => ({ ...f, intended_program: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}