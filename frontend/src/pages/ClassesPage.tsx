import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_classes, create_class, update_class, get_users, create_enrollment } from '../api-client';
import type { ClassResponse, ClassRequest, ClassListParams, UserResponse, EnrollmentRequest } from '../types';
import { CLASS_STATUS_OPTIONS } from '../types';

function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [students, setStudents] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassRequest>({
    name: '',
    description: '',
    teacher_id: '',
    schedule: '',
    capacity: 20,
    status: 'active'
  });
  const [enrollForm, setEnrollForm] = useState<EnrollmentRequest>({
    student_id: '',
    class_id: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async (params: ClassListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_classes(params);
      setClasses(response.classes);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const response = await get_users({ role: 'teacher' });
      setTeachers(response.users);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get_users({ role: 'student' });
      setStudents(response.users);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadClasses(filters);
  }, [filters]);

  useEffect(() => {
    loadTeachers();
    loadStudents();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newClass = await create_class(form);
      setClasses(prev => [...prev, newClass]);
      setShowCreateModal(false);
      setForm({
        name: '',
        description: '',
        teacher_id: '',
        schedule: '',
        capacity: 20,
        status: 'active'
      });
      setToast('Class created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    try {
      const updatedClass = await update_class(selectedClass.id, form);
      setClasses(prev => prev.map(c => c.id === selectedClass.id ? updatedClass : c));
      setShowEditModal(false);
      setSelectedClass(null);
      setToast('Class updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_enrollment(enrollForm);
      setShowEnrollModal(false);
      setEnrollForm({ student_id: '', class_id: '' });
      loadClasses(filters);
      setToast('Student enrolled successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (classItem: ClassResponse) => {
    setSelectedClass(classItem);
    setForm({
      name: classItem.name,
      description: classItem.description || '',
      teacher_id: classItem.teacher_id,
      schedule: classItem.schedule,
      capacity: classItem.capacity,
      status: classItem.status
    });
    setShowEditModal(true);
  };

  const openEnrollModal = (classItem: ClassResponse) => {
    setEnrollForm({ student_id: '', class_id: classItem.id });
    setShowEnrollModal(true);
  };

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Class Name' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'schedule', header: 'Schedule' },
    {
      key: 'enrolled_count',
      header: 'Enrollment',
      render: (_, row) => `${row.enrolled_count}/${row.capacity}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-success" onClick={() => openEnrollModal(row)}>
            Enroll Student
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage classes and enrollments</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Teacher</label>
          <select
            className="select"
            value={filters.teacher_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, teacher_id: e.target.value || undefined }))}
          >
            <option value="">All Teachers</option>
            {teachers.map(teacher => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.first_name} {teacher.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Statuses</option>
            {CLASS_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            className="input"
            type="text"
            placeholder="Search classes..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Class
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading classes...</div>
      ) : (
        <DataTable data={classes} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Class</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Class Name *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher *</label>
                  <select
                    className="form-select"
                    required
                    value={form.teacher_id}
                    onChange={(e) => setForm(prev => ({ ...prev, teacher_id: e.target.value }))}
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map(teacher => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.first_name} {teacher.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={form.schedule}
                    onChange={(e) => setForm(prev => ({ ...prev, schedule: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={form.capacity}
                    onChange={(e) => setForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {CLASS_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Class</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Class Name *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher *</label>
                  <select
                    className="form-select"
                    required
                    value={form.teacher_id}
                    onChange={(e) => setForm(prev => ({ ...prev, teacher_id: e.target.value }))}
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map(teacher => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.first_name} {teacher.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={form.schedule}
                    onChange={(e) => setForm(prev => ({ ...prev, schedule: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={form.capacity}
                    onChange={(e) => setForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {CLASS_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Class</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>×</button>
            </div>
            <form onSubmit={handleEnrollment}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={enrollForm.student_id}
                    onChange={(e) => setEnrollForm(prev => ({ ...prev, student_id: e.target.value }))}
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowEnrollModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Enroll Student</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default ClassesPage;