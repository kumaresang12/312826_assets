import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentsListParams, CreateStudentRequest, STUDENT_STATUS_OPTIONS } from '../types';

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentsListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<CreateStudentRequest>({
    first_name: '',
    last_name: '',
    student_id: '',
    email: '',
    grade_level: '',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadStudents = async (params: StudentsListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_students(params);
      setStudents(response.students);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof StudentsListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingStudent) {
        const updated = await update_student(editingStudent.id, form);
        setStudents(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Student updated successfully');
      } else {
        const created = await create_student(form);
        setStudents(prev => [...prev, created]);
        setToast('Student created successfully');
      }
      resetForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      student_id: student.student_id,
      email: student.email,
      grade_level: student.grade_level || '',
      status: student.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await delete_student(id);
        setStudents(prev => prev.filter(s => s.id !== id));
        setToast('Student deleted successfully');
      } catch (error) {
        setToast((error as Error).message);
      }
    }
  };

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      student_id: '',
      email: '',
      grade_level: '',
      status: 'active'
    });
    setEditingStudent(null);
    setShowModal(false);
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'grade_level', header: 'Grade Level' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-secondary">
            Edit
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-danger">
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Add Student
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters">
            <input
              type="text"
              placeholder="Search students..."
              className="input"
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <div className="card-body">
          <DataTable
            data={students}
            columns={columns}
            loading={loading}
            emptyMessage="No students found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h2>
              <button onClick={resetForm} className="modal-close">
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Student ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.student_id}
                    onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Grade Level</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.grade_level}
                    onChange={(e) => setForm(prev => ({ ...prev, grade_level: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="label">Status</label>
                  <select
                    className="form-input"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={resetForm} className="btn btn-secondary">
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
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}