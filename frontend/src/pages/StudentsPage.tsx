import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, GradeLevel, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [formData, setFormData] = useState<StudentCreate>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    grade_level: 'freshman',
    status: 'active',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_students(params);
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStudents(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditStudent(null);
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      date_of_birth: '',
      grade_level: 'freshman',
      status: 'active',
      address: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (student: StudentResponse) => {
    setEditStudent(student);
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      status: student.status,
      address: student.address || '',
      emergency_contact_name: student.emergency_contact_name || '',
      emergency_contact_phone: student.emergency_contact_phone || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editStudent) {
        const updateData: StudentUpdate = { ...formData };
        const updated = await update_student(editStudent.id, updateData);
        setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setToast('Student updated successfully');
      } else {
        const created = await create_student(formData);
        setStudents((prev) => [created, ...prev]);
        setToast('Student created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      setStudents((prev) => prev.filter((s) => s.id !== student.id));
      setToast('Student deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = {
      active: 'green',
      inactive: 'gray',
      graduated: 'blue',
      suspended: 'red',
    };
    return classes[status] || 'gray';
  };
  const getGradePillClass = (grade: string) => {
    const classes: Record<string, string> = {
      freshman: 'light-blue',
      sophomore: 'teal',
      junior: 'purple',
      senior: 'indigo',
    };
    return classes[grade] || 'gray';
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'grade_level',
      header: 'Grade',
      render: (val) => <span className={`pill ${getGradePillClass(String(val))}`}>{String(val)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${getStatusPillClass(String(val))}`}>{String(val)}</span>,
    },
    { key: 'enrollment_date', header: 'Enrolled' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search students..."
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as StudentStatus || undefined, page: 1 }))}
          >
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.grade_level || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, grade_level: e.target.value as GradeLevel || undefined, page: 1 }))}
          >
            <option value="">All Grades</option>
            {GRADE_LEVEL_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : (
          <>
            <DataTable
              data={students}
              columns={columns}
              keyExtractor={(row) => row.id}
              onRowClick={(row) => navigate(`/students/${row.id}`)}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
                <button
                  className="pagination-btn"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData((prev) => ({ ...prev, date_of_birth: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={formData.grade_level}
                    onChange={(e) => setFormData((prev) => ({ ...prev, grade_level: e.target.value as GradeLevel }))}
                  >
                    {GRADE_LEVEL_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as StudentStatus }))}
                  >
                    {STUDENT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={formData.address || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.emergency_contact_name || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, emergency_contact_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.emergency_contact_phone || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, emergency_contact_phone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}