import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_classes, create_class, update_class, delete_class, get_users } from '../api-client';
import type { ClassResponse, CreateClassRequest, UpdateClassRequest, ClassListParams, UserResponse } from '../types';
import { CLASS_STATUS_OPTIONS } from '../types';

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateClassRequest>({
    name: '',
    code: '',
    teacher_id: ''
  });
  const [editForm, setEditForm] = useState<UpdateClassRequest>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async (searchParams = filters) => {
    try {
      setLoading(true);
      const response = await get_classes(searchParams);
      setClasses(response.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const response = await get_users({ role: 'teacher' });
      setTeachers(response.items);
    } catch (err) {
      console.error('Failed to load teachers:', err);
    }
  };

  useEffect(() => {
    loadClasses();
    loadTeachers();
  }, []);

  useEffect(() => {
    loadClasses(filters);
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
      const newClass = await create_class(createForm);
      setClasses(prev => [...prev, newClass]);
      setShowCreateModal(false);
      setCreateForm({ name: '', code: '', teacher_id: '' });
      setToast('Class created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    
    try {
      const updated = await update_class(editingClass.id, editForm);
      setClasses(prev => prev.map(c => c.id === updated.id ? updated : c));
      setShowEditModal(false);
      setEditingClass(null);
      setEditForm({});
      setToast('Class updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (classItem: ClassResponse) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return;
    
    try {
      await delete_class(classItem.id);
      setClasses(prev => prev.filter(c => c.id !== classItem.id));
      setToast('Class deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (classItem: ClassResponse) => {
    setEditingClass(classItem);
    setEditForm({
      name: classItem.name,
      description: classItem.description,
      start_date: classItem.start_date,
      end_date: classItem.end_date,
      status: classItem.status
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status: string) => (
    <span className={`status-badge status-${status}`}>
      {status}
    </span>
  );

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'code', header: 'Code' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'student_count', header: 'Students' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            className="action-btn edit" 
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="action-btn delete" 
            onClick={() => handleDelete(row)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1>Classes</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Class
          </button>
        </div>
      </div>

      <div className="card filters-card">
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Teacher</label>
              <select 
                className="form-select"
                value={filters.teacher_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, teacher_id: e.target.value || undefined }))}
              >
                <option value="">All Teachers</option>
                {teachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
              >
                <option value="">All Statuses</option>
                {CLASS_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={classes}
          columns={columns}
          loading={loading}
          emptyMessage="No classes found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Class</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Code *</label>
                    <input
                      className="form-input"
                      value={createForm.code}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, code: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Teacher *</label>
                    <select
                      className="form-select"
                      value={createForm.teacher_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, teacher_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Teacher</option>
                      {teachers.map(teacher => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.start_date || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.end_date || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, end_date: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && editingClass && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      className="form-input"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {CLASS_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.start_date || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.end_date || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, end_date: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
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
    </div>
  );
}