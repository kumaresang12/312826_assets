import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_classes, create_class, update_class, delete_class, get_users } from '../api-client';
import type { ClassResponse, CreateClassRequest, UpdateClassRequest, ClassListParams, UserResponse } from '../types';

export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editClass, setEditClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<CreateClassRequest>({
    name: '',
    grade: '',
    section: '',
    teacher_id: ''
  });
  const [filters, setFilters] = useState<ClassListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async (params: ClassListParams = {}) => {
    try {
      const response = await get_classes(params);
      setClasses(response.classes);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const response = await get_users({ role: 'Teacher' });
      setTeachers(response.users);
    } catch (err) {
      setToast((err as Error).message);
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
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newClass = await create_class(form);
      setClasses([...classes, newClass]);
      setShowModal(false);
      setForm({ name: '', grade: '', section: '', teacher_id: '' });
      setToast('Class created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editClass) return;

    try {
      const updateData: UpdateClassRequest = {
        name: form.name,
        grade: form.grade,
        section: form.section,
        teacher_id: form.teacher_id
      };
      const updatedClass = await update_class(editClass.id, updateData);
      setClasses(classes.map(c => c.id === editClass.id ? updatedClass : c));
      setShowModal(false);
      setEditClass(null);
      setToast('Class updated successfully');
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
    setEditClass(null);
    setForm({ name: '', grade: '', section: '', teacher_id: '' });
    setShowModal(true);
  };

  const openEditModal = (cls: ClassResponse) => {
    setEditClass(cls);
    setForm({
      name: cls.name,
      grade: cls.grade,
      section: cls.section,
      teacher_id: cls.teacher_id
    });
    setShowModal(true);
  };

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade', header: 'Grade' },
    { key: 'section', header: 'Section' },
    { key: 'teacher_name', header: 'Teacher', render: (value) => value || 'Not Assigned' },
    { 
      key: 'student_count', 
      header: 'Students',
      render: (value, row) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/students?class_id=${row.id}`)}
        >
          {value} students
        </button>
      )
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/classes/${row.id}`)}>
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
    return <div className="loading">Loading classes...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Class
        </button>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="filters">
            <input
              type="text"
              placeholder="Search classes..."
              className="filter-input"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && loadClasses(filters)}
            />
          </div>

          <DataTable data={classes} columns={columns} />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editClass ? 'Edit Class' : 'Create Class'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <form onSubmit={editClass ? handleEdit : handleCreate}>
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
                  <label className="form-label">Grade *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.grade}
                    onChange={(e) => setForm({ ...form, grade: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Section *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.section}
                    onChange={(e) => setForm({ ...form, section: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher *</label>
                  <select
                    className="form-select"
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
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editClass ? 'Update' : 'Create'}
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