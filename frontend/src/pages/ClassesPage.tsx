import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_classes, create_class, update_class, delete_class, get_users } from '../api-client';
import type { Class, CreateClassRequest, UpdateClassRequest, ClassListParams, User } from '../types';

export default function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [createForm, setCreateForm] = useState<CreateClassRequest>({
    name: '',
    grade: '',
    teacher_id: ''
  });
  const [editForm, setEditForm] = useState<UpdateClassRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadClasses = async (params: ClassListParams = {}) => {
    setLoading(true);
    try {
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
      const response = await get_users({ role: 'TEACHER' });
      setTeachers(response.users);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadClasses(filters);
  }, [filters]);

  useEffect(() => {
    loadTeachers();
  }, []);

  const handleSearch = (search: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newClass = await create_class(createForm);
      setClasses(prev => [newClass, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        grade: '',
        teacher_id: ''
      });
      setToast('Class created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    try {
      const updatedClass = await update_class(editingClass.id, editForm);
      setClasses(prev => prev.map(c => c.id === updatedClass.id ? updatedClass : c));
      setEditingClass(null);
      setEditForm({});
      setToast('Class updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (classItem: Class) => {
    if (!window.confirm(`Are you sure you want to delete ${classItem.name}?`)) return;
    try {
      await delete_class(classItem.id);
      setClasses(prev => prev.filter(c => c.id !== classItem.id));
      setToast('Class deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (classItem: Class) => {
    setEditingClass(classItem);
    setEditForm({
      name: classItem.name,
      grade: classItem.grade,
      section: classItem.section || '',
      teacher_id: classItem.teacher_id,
      description: classItem.description || ''
    });
  };

  const grades = Array.from(new Set(classes.map(c => c.grade))).sort();

  const columns: Column<Class>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade', header: 'Grade' },
    { key: 'section', header: 'Section', render: (value) => value || '-' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'student_count', header: 'Students' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-description">Manage class records and assignments</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Class Management</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Class
          </button>
        </div>
        <div className="card-content">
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
              <label className="filter-label">Grade</label>
              <select
                className="select"
                value={filters.grade || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, grade: e.target.value || undefined }))}
              >
                <option value="">All Grades</option>
                {grades.map(grade => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search classes..."
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <button
                className="btn btn-secondary"
                onClick={() => loadClasses(filters)}
                style={{ marginTop: '1.5rem' }}
              >
                🔄
              </button>
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading classes...</div>
          ) : (
            <DataTable
              data={classes}
              columns={columns}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Class</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate} className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Grade</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.grade}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, grade: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Section</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.section || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, section: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Teacher</label>
                <select
                  className="form-input"
                  value={createForm.teacher_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, teacher_id: e.target.value }))}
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
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingClass && (
        <div className="modal-overlay" onClick={() => setEditingClass(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Class</h3>
              <button className="modal-close" onClick={() => setEditingClass(null)}>×</button>
            </div>
            <form onSubmit={handleEdit} className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Grade</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.grade || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, grade: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Section</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.section || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, section: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Teacher</label>
                <select
                  className="form-input"
                  value={editForm.teacher_id || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, teacher_id: e.target.value }))}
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
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingClass(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}