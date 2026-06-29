import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student, send_activation_email } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentType, OnboardingStatus, VerificationStatus } from '../types';
import { STUDENT_TYPE_OPTIONS, ONBOARDING_STATUS_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getOnboardingPill = (status: OnboardingStatus) => {
  const map: Record<OnboardingStatus, string> = { pending: 'pill-yellow', in_progress: 'pill-blue', completed: 'pill-green', suspended: 'pill-red' };
  return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
};
const getVerificationPill = (status: VerificationStatus) => {
  const map: Record<VerificationStatus, string> = { unverified: 'pill-gray', pending_review: 'pill-yellow', verified: 'pill-green', rejected: 'pill-red' };
  return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
};
const getTypePill = (type: StudentType) => {
  const map: Record<StudentType, string> = { first_year: 'pill-blue', transfer: 'pill-purple', graduate: 'pill-indigo', international: 'pill-teal' };
  return <span className={`pill ${map[type]}`}>{type.replace('_', ' ')}</span>;
};
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    student_type: (searchParams.get('student_type') as StudentType) || undefined,
    onboarding_status: (searchParams.get('onboarding_status') as OnboardingStatus) || undefined,
    verification_status: (searchParams.get('verification_status') as VerificationStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ email: '', first_name: '', last_name: '', student_type: 'first_year', date_of_birth: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [sendingActivation, setSendingActivation] = useState<string | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const data = await list_students(params);
      setStudents(data.items);
      setTotal(data.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadStudents(filters); }, [filters.student_type, filters.onboarding_status, filters.verification_status, filters.page]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(timeout);
  };
  useEffect(() => {
    if (filters.search !== undefined) loadStudents(filters);
  }, [filters.search]);
  const openCreate = () => {
    setEditStudent(null);
    setForm({ email: '', first_name: '', last_name: '', student_type: 'first_year', date_of_birth: '' });
    setShowModal(true);
  };
  const openEdit = (s: StudentResponse) => {
    setEditStudent(s);
    setForm({ email: s.email, first_name: s.first_name, last_name: s.last_name, student_type: s.student_type, date_of_birth: s.date_of_birth, phone_number: s.phone_number, student_id_number: s.student_id_number });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editStudent) {
        const update: StudentUpdate = { first_name: form.first_name, last_name: form.last_name, phone_number: form.phone_number };
        const updated = await update_student(editStudent.id, update);
        setStudents(s => s.map(x => x.id === updated.id ? updated : x));
        showToast('Student updated', 'success');
      } else {
        const created = await create_student(form);
        setStudents(s => [created, ...s]);
        setTotal(t => t + 1);
        showToast('Student created', 'success');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(id);
      setStudents(s => s.filter(x => x.id !== id));
      setTotal(t => t - 1);
      showToast('Student deleted', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleSendActivation = async (id: string) => {
    setSendingActivation(id);
    try {
      await send_activation_email(id);
      showToast('Activation email sent', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSendingActivation(null); }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'student_type', header: 'Type', render: v => getTypePill(v as StudentType) },
    { key: 'onboarding_status', header: 'Onboarding', render: v => getOnboardingPill(v as OnboardingStatus) },
    { key: 'verification_status', header: 'Verification', render: v => getVerificationPill(v as VerificationStatus) },
    { key: 'onboarding_progress', header: 'Progress', render: v => (
      <div><div className="progress-bar" style={{ width: 80 }}><div className="progress-fill" style={{ width: `${v}%` }} /></div><div className="progress-text">{v}%</div></div>
    )},
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" title="View" onClick={() => navigate(`/students/${row.id}`)}>👁</button>
        <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑</button>
        <button className="btn btn-sm btn-secondary" disabled={sendingActivation === row.id} onClick={() => handleSendActivation(row.id)}>
          {sendingActivation === row.id ? '...' : '📧'}
        </button>
      </div>
    )},
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.student_type || ''} onChange={e => setFilters(f => ({ ...f, student_type: e.target.value as StudentType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {STUDENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.onboarding_status || ''} onChange={e => setFilters(f => ({ ...f, onboarding_status: e.target.value as OnboardingStatus || undefined, page: 1 }))}>
          <option value="">All Onboarding</option>
          {ONBOARDING_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.verification_status || ''} onChange={e => setFilters(f => ({ ...f, verification_status: e.target.value as VerificationStatus || undefined, page: 1 }))}>
          <option value="">All Verification</option>
          {VERIFICATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={students} columns={columns} keyField="id" loading={loading} emptyMessage="No students found" />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {students.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={!!editStudent} />
              </div>
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" type="text" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" type="text" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
              </div>
              {!editStudent && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Student Type</label>
                    <select className="form-select" value={form.student_type} onChange={e => setForm({ ...form, student_type: e.target.value as StudentType })}>
                      {STUDENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" type="text" value={form.phone_number || ''} onChange={e => setForm({ ...form, phone_number: e.target.value || null })} />
              </div>
              {!editStudent && (
                <div className="form-group">
                  <label className="form-label">Student ID Number</label>
                  <input className="form-input" type="text" value={form.student_id_number || ''} onChange={e => setForm({ ...form, student_id_number: e.target.value || null })} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}