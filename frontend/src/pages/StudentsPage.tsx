import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client';
import type { StudentResponse, CreateStudentRequest, UpdateStudentRequest, StudentListParams, ClassResponse } from '../types';

export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<CreateStudentRequest>({
    student_id: '',
    first_name: '',
    last_name: '',
    class_id: '',
    roll_number: '',
    email: null,
    phone: null,
    is_active: true
  });
  const [filters, setFilters] = useState<StudentListParams>({
    class_id: searchParams.get('class_id') || undefined
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadStudents = async (params: StudentListParams = {}) => {
    try {
      const response = await get_students(params);
      setStudents(response.students);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (err) {
      setToast((err as Error).message);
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
      const timer = setTimeout(() => setToast(null), 5000);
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
        class_id: '',
        roll_number: '',
        email: null,
        phone: null,
        is_active: true
      });
      setToast('Student created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStudent) return;

    try {
      const updateData: UpdateStudentRequest = {
        first_name: form.first_name,
        last_name: form.last_name,
        class_id: form.class_id,
        roll_number: form.roll_number,
        email: form.email || null,
        phone: form.phone || null,
        is_active: form.is_active
      };
      const updatedStudent = await update_student(editStudent.id, updateData);
      setStudents(students.map(s => s.id === editStudent.id ? updatedStudent : s));
      setShowModal(false);
      setEditStudent(null);
      setToast('Student updated successfully');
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
    setEditStudent(null);
    setForm({
      student_id: '',
      first_name: '',
      last_name: '',
      class_id: '',
      roll_number: '',
      email: null,
      phone: null,
      is_active: true
    });
    setShowModal(true);
  };

  const openEditModal = (student: StudentResponse) => {
    setEditStudent(student);
    setForm({
      student_id: student.student_id,
      first_name: student.first_name,
      last_name: student.last_name,
      class_id: student.class_id,
      roll_number: student.roll_number,
      email: student.email || '',
      phone: student.phone || '',
      is_active: student.is_active
    });
    setShowModal(true);
  };

  const getActiveBadge = (isActive: boolean) => {
    return (
      <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
        {isActive ? 'Active' : 'Inactive'}
      </span>
    );
  };

  const getAttendanceBadge = (percentage: number | undefined) => {
    if (percentage === undefined) return <span className="badge badge-secondary">N/A</span>;
    
    let badgeClass = 'badge-success';
    if (percentage < 80) badgeClass = 'badge-error';
    else if (percentage < 90) badgeClass = 'badge-warning';

    return (
      <button 
        className={`badge ${badgeClass}`}
        style={{ cursor: 'pointer', border: 'none' }}
        onClick={() => navigate(`/attendance?student_id=${percentage}`)}
      >
        {percentage.toFixed(1)}%
      </button>
    );
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'roll_number', header: 'Roll Number' },
    { key: 'class_name', header: 'Class', render: (value) => value || 'Not Assigned' },
    { 
      key: 'attendance_percentage', 
      header: 'Attendance',
      render: (value) => getAttendanceBadge(value as number | undefined)
    },
    { key: 'is_active', header: 'Status', render: (value) => getActiveBadge(value as boolean) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading students...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Student
        </button>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="filters">
            <input
              type="text"
              placeholder="Search students..."
              className="filter-input"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && loadStudents(filters)}
            />
            <select
              className="filter-input"
              value={filters.class_id || ''}
              onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined })}
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Section..."
              className="filter-input"
              value={filters.section || ''}
              onChange={(e) => setFilters({ ...filters, section: e.target.value })}
            />
          </div>

          <DataTable data={students} columns={columns} />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Create Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <form onSubmit={editStudent ? handleEdit : handleCreate}>
                {!editStudent && (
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
                )}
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
                  <label className="form-label">Class *</label>
                  <select
                    className="form-select"
                    value={form.class_id}
                    onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Roll Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.roll_number}
                    onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email || ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone || ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    Active
                  </label>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editStudent ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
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