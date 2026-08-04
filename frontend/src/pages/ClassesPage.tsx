import React, { useState, useEffect } from 'react'
import { get_classes, create_class, update_class, delete_class, get_users } from '../api-client'
import type { ClassResponse, CreateClassRequest, UpdateClassRequest, ClassListParams, UserResponse } from '../types'
import { USER_ROLE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<CreateClassRequest>({ name: '', grade: '', teacher_id: '' });
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async (params: ClassListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_classes(params);
      setClasses(data.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const data = await get_users({ role: 'teacher' });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingClass) {
        const updated = await update_class(editingClass.id, form);
        setClasses(classes.map(c => c.id === updated.id ? updated : c));
        setToast('Class updated successfully');
      } else {
        const created = await create_class(form);
        setClasses([...classes, created]);
        setToast('Class created successfully');
      }
      setShowModal(false);
      setEditingClass(null);
      setForm({ name: '', grade: '', teacher_id: '' });
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return;
    try {
      await delete_class(id);
      setClasses(classes.filter(c => c.id !== id));
      setToast('Class deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingClass(null);
    setForm({ name: '', grade: '', teacher_id: '' });
    setShowModal(true);
  };

  const openEditModal = (classItem: ClassResponse) => {
    setEditingClass(classItem);
    setForm({ name: classItem.name, grade: classItem.grade, teacher_id: classItem.teacher_id });
    setShowModal(true);
  };

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade', header: 'Grade' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'student_count', header: 'Students' },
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
        <h1 className="page-title">Classes</h1>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Class
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Class List</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                placeholder="Search classes..."
                value={filters.search || ''}
                onChange={e => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <div className="form-group">
              <select
                className="form-select"
                value={filters.grade || ''}
                onChange={e => setFilters({ ...filters, grade: e.target.value || undefined })}
              >
                <option value="">All Grades</option>
                <option value="1">Grade 1</option>
                <option value="2">Grade 2</option>
                <option value="3">Grade 3</option>
                <option value="4">Grade 4</option>
                <option value="5">Grade 5</option>
                <option value="6">Grade 6</option>
                <option value="7">Grade 7</option>
                <option value="8">Grade 8</option>
                <option value="9">Grade 9</option>
                <option value="10">Grade 10</option>
                <option value="11">Grade 11</option>
                <option value="12">Grade 12</option>
              </select>
            </div>
          </div>
          <DataTable
            data={classes}
            columns={columns}
            loading={loading}
            emptyMessage="No classes found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingClass ? 'Edit Class' : 'Create Class'}
              </h3>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Grade *</label>
                <select
                  className="form-select"
                  value={form.grade}
                  onChange={e => setForm({ ...form, grade: e.target.value })}
                  required
                >
                  <option value="">Select Grade</option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={String(i + 1)}>Grade {i + 1}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Teacher *</label>
                <select
                  className="form-select"
                  value={form.teacher_id}
                  onChange={e => setForm({ ...form, teacher_id: e.target.value })}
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
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ClassesPage;