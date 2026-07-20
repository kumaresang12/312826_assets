import React, { useState, useEffect } from 'react';
import type { CourseResponse, CourseRequest, CourseListParams, UserResponse, COURSE_STATUS_OPTIONS } from '../types';
import { get_courses, create_course, update_course, delete_course, get_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { COURSE_STATUS_OPTIONS as STATUS_OPTIONS } from '../types';

function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [instructors, setInstructors] = useState<UserResponse[]>([]);
  const [filters, setFilters] = useState<CourseListParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseRequest>({
    title: '',
    description: '',
    instructor_id: '',
    status: 'draft',
    duration_hours: null,
    price: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadData();
    loadInstructors();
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
      const response = await get_courses(filters);
      setCourses(response.courses);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadInstructors = async () => {
    try {
      const response = await get_users({ role: 'instructor', page_size: 100 });
      setInstructors(response.users);
    } catch (e) {
      console.error('Failed to load instructors:', e);
    }
  };

  const handleCreate = () => {
    setEditingCourse(null);
    setForm({
      title: '',
      description: '',
      instructor_id: '',
      status: 'draft',
      duration_hours: null,
      price: null,
    });
    setShowModal(true);
  };

  const handleEdit = (course: CourseResponse) => {
    setEditingCourse(course);
    setForm({
      title: course.title,
      description: course.description || '',
      instructor_id: course.instructor_id,
      status: course.status,
      duration_hours: course.duration_hours,
      price: course.price,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingCourse) {
        await update_course(editingCourse.id, form);
        setToast('Course updated successfully');
      } else {
        await create_course(form);
        setToast('Course created successfully');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (course: CourseResponse) => {
    if (window.confirm(`Are you sure you want to delete "${course.title}"?`)) {
      try {
        await delete_course(course.id);
        setToast('Course deleted successfully');
        loadData();
      } catch (e) {
        setToast((e as Error).message);
      }
    }
  };

  const handleStatusChange = async (course: CourseResponse, newStatus: string) => {
    try {
      await update_course(course.id, {
        title: course.title,
        description: course.description,
        instructor_id: course.instructor_id,
        status: newStatus as any,
        duration_hours: course.duration_hours,
        price: course.price,
      });
      setToast('Status updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<CourseResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'instructor_name', header: 'Instructor' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'module_count', header: 'Modules' },
    { key: 'lesson_count', header: 'Lessons' },
    { key: 'duration_hours', header: 'Duration (hrs)', render: (value) => value || '-' },
    { key: 'price', header: 'Price', render: (value) => value ? `$${value}` : '-' },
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
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Course
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search courses..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.instructor_id || ''}
          onChange={(e) => setFilters({ ...filters, instructor_id: e.target.value })}
        >
          <option value="">All Instructors</option>
          {instructors.map(instructor => (
            <option key={instructor.id} value={instructor.id}>{instructor.name}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={courses}
        columns={columns}
        loading={loading}
        emptyMessage="No courses found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCourse ? 'Edit Course' : 'Create Course'}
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
                <label className="form-label">Instructor *</label>
                <select
                  className="form-select"
                  required
                  value={form.instructor_id}
                  onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}
                >
                  <option value="">Select instructor</option>
                  {instructors.map(instructor => (
                    <option key={instructor.id} value={instructor.id}>{instructor.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (hours)</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  value={form.duration_hours || ''}
                  onChange={(e) => setForm({ ...form, duration_hours: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Price</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={form.price || ''}
                  onChange={(e) => setForm({ ...form, price: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingCourse ? 'Update' : 'Create'}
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

export default CoursesPage;