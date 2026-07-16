import { useState, useEffect } from 'react';
import { get_teachers, create_teacher, update_teacher } from '../api-client';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import type { TeacherListParams, TeacherResponse, TeacherRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeacherPage() {
  const [teachers, setTeachers] = useState<TeacherResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeacherListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherResponse | null>(null);
  const [form, setForm] = useState<TeacherRequest>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    department: '',
    qualification: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadTeachers = async (params: TeacherListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_teachers(params);
      setTeachers(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeachers(filters);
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
      const newTeacher = await create_teacher(form);
      setTeachers([...teachers, newTeacher]);
      setShowModal(false);
      setForm({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        department: '',
        qualification: ''
      });
      setToast('Teacher created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    try {
      const updatedTeacher = await update_teacher(editingTeacher.id, form);
      setTeachers(teachers.map(t => t.id === editingTeacher.id ? updatedTeacher : t));
      setShowModal(false);
      setEditingTeacher(null);
      setForm({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        department: '',
        qualification: ''
      });
      setToast('Teacher updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingTeacher(null);
    setForm({
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      department: '',
      qualification: ''
    });
    setShowModal(true);
  };

  const openEditModal = (teacher: TeacherResponse) => {
    setEditingTeacher(teacher);
    setForm({
      email: teacher.email,
      password: '',
      first_name: teacher.first_name,
      last_name: teacher.last_name,
      department: teacher.department,
      qualification: teacher.qualification || ''
    });
    setShowModal(true);
  };

  const columns: Column<TeacherResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'class_count', header: 'Classes' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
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
        <h1 className="page-title">Teachers</h1>
        <p className="page-subtitle">Manage teacher accounts and information.</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-input"
            value={filters.department || ''}
            onChange={(e) => setFilters({ ...filters, department: e.target.value || undefined })}
            placeholder="Filter by department"
          />
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Teacher
        </button>
      </div>

      <div className="card">
        {error && (
          <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        <DataTable data={teachers} columns={columns} loading={loading} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingTeacher ? 'Edit Teacher' : 'Create Teacher'}
              </h2>
            </div>
            <form onSubmit={editingTeacher ? handleUpdate : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required={!editingTeacher}
                    placeholder={editingTeacher ? 'Leave blank to keep current password' : ''}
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
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Qualification</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingTeacher ? 'Update' : 'Create'}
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