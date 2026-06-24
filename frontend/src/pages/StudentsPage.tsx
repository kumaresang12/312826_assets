import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student, list_cohorts } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, CohortResponse } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [cohorts, setCohorts] = useState<CohortResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: (searchParams.get('status') as StudentListParams['status']) || undefined,
    cohort_id: '',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ full_name: '', email: '', phone: '', cohort_id: '', status: 'PENDING' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadCohorts = async () => {
      try {
        const res = await list_cohorts({ page_size: 100 });
        setCohorts(res.items);
      } catch (e) { console.error(e); }
    };
    loadCohorts();
  }, []);
  useEffect(() => {
    loadStudents();
  }, [filters]);
  const loadStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanFilters: StudentListParams = {};
      if (filters.search) cleanFilters.search = filters.search;
      if (filters.status) cleanFilters.status = filters.status;
      if (filters.cohort_id) cleanFilters.cohort_id = filters.cohort_id;
      cleanFilters.page = filters.page;
      cleanFilters.page_size = filters.page_size;
      const res = await list_students(cleanFilters);
      setStudents(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setEditingStudent(null);
    setForm({ full_name: '', email: '', phone: '', cohort_id: '', status: 'PENDING' });
    setShowModal(true);
  };
  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({
      full_name: student.full_name,
      email: student.email,
      phone: student.phone || '',
      cohort_id: student.cohort_id || '',
      status: student.status,
    });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: StudentCreate | StudentUpdate = {
        full_name: form.full_name,
        email: form.email,
        phone: form.phone || undefined,
        cohort_id: form.cohort_id || undefined,
        status: form.status,
      };
      if (editingStudent) {
        await update_student(editingStudent.id, payload);
        showToast('Student updated');
      } else {
        await create_student(payload as StudentCreate);
        showToast('Student created');
      }
      setShowModal(false);
      loadStudents();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student "${student.full_name}"?`)) return;
    try {
      await delete_student(student.id);
      showToast('Student deleted');
      loadStudents();
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (v: number) => `$${v.toFixed(2)}`;
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'cohort_name', header: 'Cohort', render: (v) => v || '—' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'orientation_completed', header: 'Orientation', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'total_fees_due', header: 'Fees Due', render: (v) => formatCurrency(Number(v)) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search name or email..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as StudentListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.cohort_id || ''}
          onChange={(e) => setFilters({ ...filters, cohort_id: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Cohorts</option>
          {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading students...</div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : (
        <>
          <DataTable
            data={students}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn-icon" title="View" onClick={() => navigate(`/students/${row.id}`)}>👁</button>
                <button className="btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
                <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑</button>
              </>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {students.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-secondary" disabled={students.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input className="form-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Cohort</label>
                <select className="form-select" value={form.cohort_id || ''} onChange={(e) => setForm({ ...form, cohort_id: e.target.value })}>
                  <option value="">Select cohort</option>
                  {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as StudentCreate['status'] })}>
                  {STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.full_name || !form.email}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}