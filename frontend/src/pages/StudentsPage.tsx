import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { Student, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentsPage() {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: (searchParams.get('status') as StudentStatus) || undefined,
    grade_level: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentCreate>({ first_name: '', last_name: '', email: '', date_of_birth: '', grade_level: 9 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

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

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_student(form);
      showToast('Student created successfully', 'success');
      setShowModal(false);
      setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', grade_level: 9 });
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingStudent) return;
    setSaving(true);
    try {
      const updateData: StudentUpdate = { ...form };
      await update_student(editingStudent.id, updateData);
      showToast('Student updated successfully', 'success');
      setShowModal(false);
      setEditingStudent(null);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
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

  const handleStatusChange = async (student: Student, newStatus: StudentStatus) => {
    try {
      await update_student(student.id, { status: newStatus });
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      phone_number: student.phone_number,
      address: student.address,
      notes: student.notes
    });
    setShowModal(true);
  };

  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'grade_level', header: 'Grade' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className="inline-select"
          value={row.status}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as StudentStatus)}
        >
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'onboarding_progress',
      header: 'Progress',
      render: (value) => (
        <div className="progress-wrapper">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span className="progress-text">{value}%</span>
        </div>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={() => { setEditingStudent(null); setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', grade_level: 9 }); setShowModal(true); }}>
          + Add Student
        </button>
      </div>
      <div className="filters-bar">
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
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as StudentStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.grade_level || ''}
          onChange={e => setFilters(f => ({ ...f, grade_level: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
        >
          <option value="">All Grades</option>
          {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading students...</div>
        ) : (
          <>
            <DataTable
              data={students}
              columns={columns}
              keyExtractor={s => s.id}
              onRowClick={s => navigate(`/students/${s.id}`)}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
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
                <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth <span className="required">*</span></label>
                <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level <span className="required">*</span></label>
                <select className="form-select" value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: Number(e.target.value) }))}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" value={form.phone_number || ''} onChange={e => setForm(f => ({ ...f, phone_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingStudent ? handleUpdate : handleCreate} disabled={saving}>
                {saving ? 'Saving...' : (editingStudent ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}