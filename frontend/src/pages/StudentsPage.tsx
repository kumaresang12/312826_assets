import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student, export_students } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams } from '../types';
import { GENDER_OPTIONS, ETHNICITY_OPTIONS, GRADE_LEVEL_OPTIONS, STUDENT_STATUS_OPTIONS } from '../types';
function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: (searchParams.get('status') as StudentListParams['status']) || undefined,
    gender: undefined,
    grade_level: undefined,
    ethnicity: undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [exporting, setExporting] = useState(false);
  const loadStudents = useCallback(async (params: StudentListParams) => {
    setLoading(true);
    try {
      const data = await list_students(params);
      setStudents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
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
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1
    }));
  };
  const handleCreateStudent = async (data: StudentCreate) => {
    try {
      await create_student(data);
      showToast('Student created successfully', 'success');
      setShowCreateModal(false);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdateStudent = async (data: StudentUpdate) => {
    if (!selectedStudent) return;
    try {
      await update_student(selectedStudent.id, data);
      showToast('Student updated successfully', 'success');
      setShowEditModal(false);
      setSelectedStudent(null);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDeleteStudent = async (student: StudentResponse) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(student.id);
      showToast('Student deleted successfully', 'success');
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_students({ status: filters.status, grade_level: filters.grade_level });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      showToast('Export completed', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setExporting(false);
    }
  };
  const handleStatusChange = async (student: StudentResponse, newStatus: string) => {
    try {
      await update_student(student.id, { status: newStatus as StudentUpdate['status'] });
      showToast('Status updated', 'success');
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<StudentResponse>[] = [
    {
      key: 'photo_url',
      header: '',
      width: '60px',
      render: (_, row) => (
        <div className="avatar">
          {row.photo_url ? (
            <img src={row.photo_url} alt={row.first_name} />
          ) : (
            `${row.first_name[0]}${row.last_name[0]}`
          )}
        </div>
      )
    },
    { key: 'student_id', header: 'Student ID' },
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 500 }}>{row.first_name} {row.last_name}</div>
          {row.preferred_name && (
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
              Prefers: {row.preferred_name}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'grade_level',
      header: 'Grade',
      render: (val) => <span className="pill pill-info">{formatLabel(String(val))}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (val, row) => (
        <select
          className="filter-select"
          value={String(val)}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          style={{ padding: '4px 24px 4px 8px', fontSize: '12px' }}
        >
          {STUDENT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{formatLabel(s)}</option>
          ))}
        </select>
      )
    },
    { key: 'date_of_birth', header: 'DOB', render: (val) => formatDate(String(val)) },
    { key: 'primary_language', header: 'Language', render: (val) => val ? String(val) : '-' },
    { key: 'created_at', header: 'Created', render: (val) => formatDate(String(val)) },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => navigate(`/students/${row.id}`)} title="View">👁️</button>
          <button className="btn-icon" onClick={() => { setSelectedStudent(row); setShowEditModal(true); }} title="Edit">✏️</button>
          <button className="btn-icon danger" onClick={() => handleDeleteStudent(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="filters-bar">
        <div className="search-input">
          <input
            type="text"
            placeholder="Search by name, ID, or SSN last 4..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{formatLabel(s)}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.gender || ''}
          onChange={(e) => handleFilterChange('gender', e.target.value)}
        >
          <option value="">All Genders</option>
          {GENDER_OPTIONS.map(g => (
            <option key={g} value={g}>{formatLabel(g)}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.grade_level || ''}
          onChange={(e) => handleFilterChange('grade_level', e.target.value)}
        >
          <option value="">All Grades</option>
          {GRADE_LEVEL_OPTIONS.map(g => (
            <option key={g} value={g}>{formatLabel(g)}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.ethnicity || ''}
          onChange={(e) => handleFilterChange('ethnicity', e.target.value)}
        >
          <option value="">All Ethnicities</option>
          {ETHNICITY_OPTIONS.map(e => (
            <option key={e} value={e}>{formatLabel(e)}</option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
          {exporting ? '⏳' : '📤'} Export CSV
        </button>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Student
        </button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : (
          <>
            <DataTable
              data={students}
              columns={columns}
              emptyMessage="No students found"
              emptyIcon="👨‍🎓"
            />
            <div className="pagination">
              <div className="pagination-info">
                Showing {students.length} of {total} students
              </div>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary"
                  disabled={page === 1}
                  onClick={() => setFilters(prev => ({ ...prev, page: page - 1 }))}
                >
                  Previous
                </button>
                <span style={{ padding: '10px 16px', color: 'var(--color-text-secondary)' }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  className="btn btn-secondary"
                  disabled={page === totalPages}
                  onClick={() => setFilters(prev => ({ ...prev, page: page + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <StudentModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateStudent}
        />
      )}
      {showEditModal && selectedStudent && (
        <StudentModal
          student={selectedStudent}
          onClose={() => { setShowEditModal(false); setSelectedStudent(null); }}
          onSubmit={(data) => handleUpdateStudent(data as StudentUpdate)}
        />
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}
interface StudentModalProps {
  student?: StudentResponse;
  onClose: () => void;
  onSubmit: (data: StudentCreate) => Promise<void>;
}
function StudentModal({ student, onClose, onSubmit }: StudentModalProps) {
  const [form, setForm] = useState<StudentCreate>({
    first_name: student?.first_name || '',
    middle_name: student?.middle_name || '',
    last_name: student?.last_name || '',
    suffix: student?.suffix || '',
    preferred_name: student?.preferred_name || '',
    date_of_birth: student?.date_of_birth || '',
    gender: student?.gender || 'male',
    ethnicity: student?.ethnicity,
    primary_language: student?.primary_language || 'English',
    secondary_language: student?.secondary_language || '',
    grade_level: student?.grade_level || 'k',
    enrollment_date: student?.enrollment_date || '',
    status: student?.status || 'active',
    photo_url: student?.photo_url || '',
    special_accommodations: student?.special_accommodations || ''
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{student ? 'Edit Student' : 'Add New Student'}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name<span className="required">*</span></label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Middle Name</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.middle_name || ''}
                  onChange={(e) => setForm({ ...form, middle_name: e.target.value })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Last Name<span className="required">*</span></label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Suffix</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.suffix || ''}
                  onChange={(e) => setForm({ ...form, suffix: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Preferred Name</label>
              <input
                className="form-input"
                type="text"
                value={form.preferred_name || ''}
                onChange={(e) => setForm({ ...form, preferred_name: e.target.value })}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date of Birth<span className="required">*</span></label>
                <input
                  className="form-input"
                  type="date"
                  required
                  value={form.date_of_birth}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Gender<span className="required">*</span></label>
                <select
                  className="form-select"
                  required
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value as StudentCreate['gender'] })}
                >
                  {GENDER_OPTIONS.map(g => (
                    <option key={g} value={g}>{formatLabel(g)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Grade Level<span className="required">*</span></label>
                <select
                  className="form-select"
                  required
                  value={form.grade_level}
                  onChange={(e) => setForm({ ...form, grade_level: e.target.value as StudentCreate['grade_level'] })}
                >
                  {GRADE_LEVEL_OPTIONS.map(g => (
                    <option key={g} value={g}>{formatLabel(g)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status || 'active'}
                  onChange={(e) => setForm({ ...form, status: e.target.value as StudentCreate['status'] })}
                >
                  {STUDENT_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{formatLabel(s)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Ethnicity</label>
              <select
                className="form-select"
                value={form.ethnicity || ''}
                onChange={(e) => setForm({ ...form, ethnicity: (e.target.value || undefined) as StudentCreate['ethnicity'] })}
              >
                <option value="">Select...</option>
                {ETHNICITY_OPTIONS.map(e => (
                  <option key={e} value={e}>{formatLabel(e)}</option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Primary Language</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.primary_language || ''}
                  onChange={(e) => setForm({ ...form, primary_language: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Secondary Language</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.secondary_language || ''}
                  onChange={(e) => setForm({ ...form, secondary_language: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Enrollment Date</label>
              <input
                className="form-input"
                type="date"
                value={form.enrollment_date || ''}
                onChange={(e) => setForm({ ...form, enrollment_date: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Photo URL</label>
              <input
                className="form-input"
                type="url"
                value={form.photo_url || ''}
                onChange={(e) => setForm({ ...form, photo_url: e.target.value })}
                placeholder="https://example.com/photo.jpg"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Special Accommodations</label>
              <textarea
                className="form-textarea"
                value={form.special_accommodations || ''}
                onChange={(e) => setForm({ ...form, special_accommodations: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : (student ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
function formatLabel(str: string): string {
  if (str === 'pre_k') return 'Pre-K';
  if (str === 'k') return 'K';
  return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
export default StudentsPage;