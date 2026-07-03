import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { Student, CreateStudentRequest, StudentsListParams, STUDENT_STATUS_OPTIONS } from '../types';
import { get_students, create_student, update_student } from '../api-client';

function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentsListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CreateStudentRequest>({
    school_id: '',
    student_number: '',
    first_name: '',
    last_name: '',
    grade_level: '',
    status: 'active'
  });

  const gradeOptions = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  useEffect(() => {
    loadStudents();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const response = await get_students(filters);
      setStudents(response.students);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const newStudent = await create_student(form);
      setStudents(prev => [newStudent, ...prev]);
      setShowCreateModal(false);
      setForm({
        school_id: '',
        student_number: '',
        first_name: '',
        last_name: '',
        grade_level: '',
        status: 'active'
      });
      setToast('Student created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      setSaving(true);
      const updatedStudent = await update_student(editingStudent.id, form);
      setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s));
      setShowEditModal(false);
      setEditingStudent(null);
      setToast('Student updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      school_id: student.school_id,
      student_number: student.student_number,
      first_name: student.first_name,
      last_name: student.last_name,
      grade_level: student.grade_level,
      email: student.email,
      phone: student.phone,
      parent_email: student.parent_email,
      parent_phone: student.parent_phone,
      status: student.status
    });
    setShowEditModal(true);
  };

  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'grade_level', header: 'Grade' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'parent_email', header: 'Parent Email' },
    { key: 'parent_phone', header: 'Parent Phone' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student information and enrollment</p>
      </div>

      {error && (
        <div className="error-message">
          Error loading students: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Directory</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Student
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Grade Level</label>
              <select
                value={filters.grade_level || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, grade_level: e.target.value || undefined }))}
              >
                <option value="">All Grades</option>
                {gradeOptions.map(grade => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: (e.target.value || undefined) as any }))}
              >
                <option value="">All Status</option>
                {STUDENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                placeholder="Search students..."
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
              />
            </div>
          </div>

          <DataTable
            data={students}
            columns={columns}
            loading={loading}
            emptyMessage="No students found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Student</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">School ID <span className="form-required">*</span></label>
                  <input
                    type="text"
                    value={form.school_id}
                    onChange={(e) => setForm(prev => ({ ...prev, school_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Student Number <span className="form-required">*</span></label>
                  <input
                    type="text"
                    value={form.student_number}
                    onChange={(e) => setForm(prev => ({ ...prev, student_number: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    value={form.first_name}
                    onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    value={form.last_name}
                    onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level <span className="form-required">*</span></label>
                  <select
                    value={form.grade_level}
                    onChange={(e) => setForm(prev => ({ ...prev, grade_level: e.target.value }))}
                    required
                  >
                    <option value="">Select Grade</option>
                    {gradeOptions.map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    value={form.email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    value={form.phone || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Email</label>
                  <input
                    type="email"
                    value={form.parent_email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_email: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Phone</label>
                  <input
                    type="text"
                    value={form.parent_phone || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_phone: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="form-required">*</span></label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingStudent && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    value={form.first_name}
                    onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    value={form.last_name}
                    onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level</label>
                  <select
                    value={form.grade_level}
                    onChange={(e) => setForm(prev => ({ ...prev, grade_level: e.target.value }))}
                  >
                    {gradeOptions.map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    value={form.email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    value={form.phone || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Email</label>
                  <input
                    type="email"
                    value={form.parent_email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_email: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Phone</label>
                  <input
                    type="text"
                    value={form.parent_phone || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_phone: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Updating...' : 'Update Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}

export default StudentsPage;