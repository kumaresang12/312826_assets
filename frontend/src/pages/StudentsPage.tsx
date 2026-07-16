import { useState, useEffect } from 'react';
import { get_students, create_student, update_student } from '../api-client';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import type { StudentListParams, StudentResponse, StudentRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentRequest>({
    student_id: '',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    grade_level: '',
    enrollment_status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const gradeOptions = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  const loadStudents = async (params: StudentListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_students(params);
      setStudents(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      loadStudents(filters);
    }, 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newStudent = await create_student(form);
      setStudents([...students, newStudent]);
      setShowModal(false);
      setForm({
        student_id: '',
        first_name: '',
        last_name: '',
        date_of_birth: '',
        grade_level: '',
        enrollment_status: 'active'
      });
      setToast('Student created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      const updatedStudent = await update_student(editingStudent.id, form);
      setStudents(students.map(s => s.id === editingStudent.id ? updatedStudent : s));
      setShowModal(false);
      setEditingStudent(null);
      setForm({
        student_id: '',
        first_name: '',
        last_name: '',
        date_of_birth: '',
        grade_level: '',
        enrollment_status: 'active'
      });
      setToast('Student updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDeactivate = async (student: StudentResponse) => {
    if (!window.confirm(`Are you sure you want to deactivate ${student.first_name} ${student.last_name}?`)) {
      return;
    }
    try {
      const updatedStudent = await update_student(student.id, {
        ...student,
        enrollment_status: 'inactive'
      });
      setStudents(students.map(s => s.id === student.id ? updatedStudent : s));
      setToast('Student deactivated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingStudent(null);
    setForm({
      student_id: '',
      first_name: '',
      last_name: '',
      date_of_birth: '',
      grade_level: '',
      enrollment_status: 'active'
    });
    setShowModal(true);
  };

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({
      student_id: student.student_id,
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      enrollment_status: student.enrollment_status
    });
    setShowModal(true);
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'grade_level', header: 'Grade' },
    { 
      key: 'enrollment_status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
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
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-secondary"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Edit
          </button>
          {row.enrollment_status === 'active' && (
            <button
              onClick={() => handleDeactivate(row)}
              className="btn btn-error"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              Deactivate
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student enrollment and information.</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
            placeholder="Search by name or student ID"
          />
        </div>
        <div className="form-group">
          <label className="form-label">Grade Level</label>
          <select
            className="form-input"
            value={filters.grade_level || ''}
            onChange={(e) => setFilters({ ...filters, grade_level: e.target.value || undefined })}
          >
            <option value="">All Grades</option>
            {gradeOptions.map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={filters.enrollment_status || ''}
            onChange={(e) => setFilters({ ...filters, enrollment_status: (e.target.value as 'active' | 'inactive') || undefined })}
          >
            <option value="">All Status</option>
            {ENROLLMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Student
        </button>
      </div>

      <div className="card">
        {error && (
          <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        <DataTable data={students} columns={columns} loading={loading} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Create Student'}
              </h2>
            </div>
            <form onSubmit={editingStudent ? handleUpdate : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.student_id}
                    onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level *</label>
                  <select
                    className="form-input"
                    value={form.grade_level}
                    onChange={(e) => setForm({ ...form, grade_level: e.target.value })}
                    required
                  >
                    <option value="">Select Grade</option>
                    {gradeOptions.map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment Status</label>
                  <select
                    className="form-input"
                    value={form.enrollment_status}
                    onChange={(e) => setForm({ ...form, enrollment_status: e.target.value as 'active' | 'inactive' })}
                  >
                    {ENROLLMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}