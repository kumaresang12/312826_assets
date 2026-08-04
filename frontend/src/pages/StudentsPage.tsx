import React, { useState, useEffect } from 'react'
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client'
import type { StudentResponse, CreateStudentRequest, UpdateStudentRequest, StudentListParams, ClassResponse } from '../types'
import { STUDENT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<CreateStudentRequest>({ 
    first_name: '', 
    last_name: '', 
    student_number: '', 
    email: '', 
    class_id: '',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadStudents = async (params: StudentListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_students(params);
      setStudents(data.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const data = await get_classes();
      setClasses(data.items);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  useEffect(() => {
    loadStudents(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingStudent) {
        const updated = await update_student(editingStudent.id, form);
        setStudents(students.map(s => s.id === updated.id ? updated : s));
        setToast('Student updated successfully');
      } else {
        const created = await create_student(form);
        setStudents([...students, created]);
        setToast('Student created successfully');
      }
      setShowModal(false);
      setEditingStudent(null);
      setForm({ first_name: '', last_name: '', student_number: '', email: '', class_id: '', status: 'active' });
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setStudents(students.filter(s => s.id !== id));
      setToast('Student deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingStudent(null);
    setForm({ first_name: '', last_name: '', student_number: '', email: '', class_id: '', status: 'active' });
    setShowModal(true);
  };

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({ 
      first_name: student.first_name, 
      last_name: student.last_name, 
      student_number: student.student_number, 
      email: student.email, 
      class_id: student.class_id,
      status: student.status
    });
    setShowModal(true);
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'class_name', header: 'Class' },
    { key: 'grade', header: 'Grade' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'attendance_rate', 
      header: 'Attendance',
      render: (value) => `${Number(value).toFixed(1)}%`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="btn btn-secondary btn-sm">
            Edit
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-danger btn-sm">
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
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Student
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student List</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                placeholder="Search students..."
                value={filters.search || ''}
                onChange={e => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <div className="form-group">
              <select
                className="form-select"
                value={filters.class_id || ''}
                onChange={e => setFilters({ ...filters, class_id: e.target.value || undefined })}
              >
                <option value="">All Classes</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All Status</option>
                {STUDENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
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

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Create Student'}
              </h3>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={e => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={e => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Student Number *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.student_number}
                  onChange={e => setForm({ ...form, student_number: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className="form-select"
                  value={form.class_id}
                  onChange={e => setForm({ ...form, class_id: e.target.value })}
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name} - {cls.grade}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {STUDENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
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
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default StudentsPage;