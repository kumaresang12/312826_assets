import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Student, StudentCreate, StudentUpdate, StudentListParams } from '../types';
import { ENROLLMENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    enrollment_status: searchParams.get('enrollment_status') as StudentListParams['enrollment_status'] || undefined,
    grade_level: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'Male',
    enrollment_status: 'Prospective',
    grade_level: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadStudents = useCallback(async (params: StudentListParams) => {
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
  }, []);
  useEffect(() => {
    loadStudents(filters);
  }, [filters, loadStudents]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditStudent(null);
    setForm({
      first_name: '',
      last_name: '',
      date_of_birth: '',
      gender: 'Male',
      enrollment_status: 'Prospective',
      grade_level: ''
    });
    setShowModal(true);
  };
  const openEditModal = (student: Student) => {
    setEditStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      gender: student.gender,
      enrollment_status: student.enrollment_status,
      grade_level: student.grade_level,
      student_id_number: student.student_id_number,
      email: student.email || undefined,
      phone: student.phone || undefined,
      address: student.address || undefined,
      notes: student.notes || undefined
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editStudent) {
        const updateData: StudentUpdate = { ...form };
        await update_student(editStudent.id, updateData);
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
      setSaving(false);
    }
  };
  const handleDelete = async (student: Student) => {
    if (!window.confirm(`Delete student "${student.first_name} ${student.last_name}"?`)) return;
    try {
      await delete_student(student.id);
      showToast('Student deleted successfully', 'success');
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      Prospective: 'pill-gray',
      Enrolled: 'pill-blue',
      Active: 'pill-green',
      Inactive: 'pill-yellow',
      Graduated: 'pill-purple',
      Transferred: 'pill-orange'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<Student>[] = [
    { key: 'student_id_number', header: 'ID', render: (v) => v || '-' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'enrollment_status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'email', header: 'Email', render: (v) => v || '-' },
    { key: 'phone', header: 'Phone', render: (v) => v || '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="table-actions" onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✎</button>
          <button className="btn-icon danger" onClick={() => handleDelete(row)} title="Delete">×</button>
        </div>
      )
    }
  ];
  const gradeOptions = [...new Set(students.map(s => s.grade_level).filter(Boolean))];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input type="text" className="input" placeholder="Name or ID..." onChange={e => handleSearch(e.target.value)} />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="select" value={filters.enrollment_status || ''} onChange={e => handleFilterChange('enrollment_status', e.target.value)}>
                <option value="">All Statuses</option>
                {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Grade Level</label>
              <select className="select" value={filters.grade_level || ''} onChange={e => handleFilterChange('grade_level', e.target.value)}>
                <option value="">All Grades</option>
                {gradeOptions.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>
          <DataTable
            data={students}
            columns={columns}
            loading={loading}
            onRowClick={(row) => navigate(`/students/${row.id}`)}
            emptyMessage="No students found"
            emptyIcon="👥"
          />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {students.length} of {total} students</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender <span className="required">*</span></label>
                    <select className="form-select" required value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as StudentCreate['gender'] })}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade Level <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.grade_level} onChange={e => setForm({ ...form, grade_level: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={form.enrollment_status} onChange={e => setForm({ ...form, enrollment_status: e.target.value as StudentCreate['enrollment_status'] })}>
                      {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student ID</label>
                    <input type="text" className="form-input" value={form.student_id_number || ''} onChange={e => setForm({ ...form, student_id_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}