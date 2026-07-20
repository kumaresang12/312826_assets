import React, { useState, useEffect } from 'react';
import type { ModuleResponse, ModuleRequest, ModuleListParams, CourseResponse } from '../types';
import { get_modules, create_module, update_module, delete_module, get_courses } from '../api-client';
import DataTable, { Column } from '../components/DataTable';

function ModulesPage() {
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [filters, setFilters] = useState<ModuleListParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleRequest>({
    title: '',
    description: '',
    course_id: '',
    order_index: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadData();
    loadCourses();
  }, []);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => loadData(), 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_modules(filters);
      setModules(response.modules);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    try {
      const response = await get_courses({ page_size: 100 });
      setCourses(response.courses);
    } catch (e) {
      console.error('Failed to load courses:', e);
    }
  };

  const handleCreate = () => {
    setEditingModule(null);
    setForm({
      title: '',
      description: '',
      course_id: '',
      order_index: 0,
    });
    setShowModal(true);
  };

  const handleEdit = (module: ModuleResponse) => {
    setEditingModule(module);
    setForm({
      title: module.title,
      description: module.description || '',
      course_id: module.course_id,
      order_index: module.order_index,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingModule) {
        await update_module(editingModule.id, form);
        setToast('Module updated successfully');
      } else {
        await create_module(form);
        setToast('Module created successfully');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (module: ModuleResponse) => {
    if (window.confirm(`Are you sure you want to delete "${module.title}"?`)) {
      try {
        await delete_module(module.id);
        setToast('Module deleted successfully');
        loadData();
      } catch (e) {
        setToast((e as Error).message);
      }
    }
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'course_title', header: 'Course' },
    { key: 'lesson_count', header: 'Lessons' },
    { key: 'order_index', header: 'Order' },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">
            🗑️
          </button>
        </div>
      )
    },
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Module
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search modules..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.course_id || ''}
          onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
        >
          <option value="">All Courses</option>
          {courses.map(course => (
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={modules}
        columns={columns}
        loading={loading}
        emptyMessage="No modules found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingModule ? 'Edit Module' : 'Create Module'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="form-select"
                  required
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                >
                  <option value="">Select course</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>{course.title}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Order Index</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  value={form.order_index}
                  onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingModule ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </>
  );
}

export default ModulesPage;