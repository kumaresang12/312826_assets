import { useState, useEffect } from 'react';
import { get_classes, create_class, update_class, get_teachers } from '../api-client';
import type { ClassListParams, ClassResponse, ClassRequest, TeacherResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [teachers, setTeachers] = useState<TeacherResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassRequest>({
    class_code: '',
    name: '',
    grade_level: '',
    teacher_id: '',
    capacity: 30,
    schedule: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const gradeOptions = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  const loadClasses = async (params: ClassListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_classes(params);
      setClasses(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const data = await get_teachers();
      setTeachers(data.items);
    } catch (err) {
      console.error('Failed to load teachers:', err);
    }
  };

  useEffect(() => {
    loadClasses(filters);
  }, [filters]);

  useEffect(() => {
    loadTeachers();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newClass = await create_class(form);
      setClasses([...classes, newClass]);
      setShowModal(false);
      setForm({
        class_code: '',
        name: '',
        grade_level: '',
        teacher_id: '',
        capacity: 30,
        schedule: ''
      });
      setToast('Class created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    try {
      const updatedClass = await update_class(editingClass.id, form);
      setClasses(classes.map(c => c.id === editingClass.id ? updatedClass : c));
      setShowModal(false);
      setEditingClass(null);
      setForm({
        class_code: '',
        name: '',
        grade_level: '',
        teacher_id: '',
        capacity: 30,
        schedule: ''
      });
      setToast('Class updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingClass(null);
    setForm({
      class_code: '',
      name: '',
      grade_level: '',
      teacher_id: '',
      capacity: 30,
      schedule: ''
    });
    setShowModal(true);
  };

  const openEditModal = (classItem: ClassResponse) => {
    setEditingClass(classItem);
    setForm({
      class_code: classItem.class_code,
      name: classItem.name,
      grade_level: classItem.grade_level,
      teacher_id: classItem.teacher_id,
      capacity: classItem.capacity,
      schedule: classItem.schedule
    });
    setShowModal(true);
  };

  const columns: Column<ClassResponse>[] = [
    { key: 'class_code', header: 'Class Code' },
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'enrollment_count', header: 'Enrolled' },
    { key: 'capacity', header: 'Capacity' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          onClick={() => openEditModal(row)}
          className="btn btn-secondary"
          style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
        >
          Edit
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage classes and teacher assignments.</p>
      </div>

      <div className="filters">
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
          <label className="form-label">Teacher</label>
          <select
            className="form-input"
            value={filters.teacher_id || ''}
            onChange={(e) => setFilters({ ...filters, teacher_id: e.target.value || undefined })}
          >
            <option value="">All Teachers</option>
            {teachers.map(teacher => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.first_name} {teacher.last_name}
              </option>
            ))}
          </select>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Class
        </button>
      </div>

      <div className="card">
        {error && (
          <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        <DataTable data={classes} columns={columns} loading={loading} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingClass ? 'Edit Class' : 'Create Class'}
              </h2>
            </div>
            <form onSubmit={editingClass ? handleUpdate : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Class Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.class_code}
                    onChange={(e) => setForm({ ...form, class_code: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                  <label className="form-label">Teacher *</label>
                  <select
                    className="form-input"
                    value={form.teacher_id}
                    onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                    required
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
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                    min="1"
                    max="50"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule</label>
                  <textarea
                    className="form-input"
                    value={form.schedule}
                    onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingClass ? 'Update' : 'Create'}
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