import React, { useState, useEffect } from 'react';
import type { LessonResponse, LessonRequest, LessonListParams, CourseResponse, ModuleResponse } from '../types';
import { get_lessons, create_lesson, update_lesson, delete_lesson, get_courses, get_modules } from '../api-client';
import DataTable, { Column } from '../components/DataTable';

function LessonsPage() {
  const [lessons, setLessons] = useState<LessonResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [filters, setFilters] = useState<LessonListParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonResponse | null>(null);
  const [form, setForm] = useState<LessonRequest>({
    title: '',
    content: '',
    module_id: '',
    order_index: 0,
    duration_minutes: null,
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
    if (filters.course_id) {
      loadModules(filters.course_id);
    } else {
      setModules([]);
    }
  }, [filters.course_id]);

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
      const response = await get_lessons(filters);
      setLessons(response.lessons);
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

  const loadModules = async (courseId: string) => {
    try {
      const response = await get_modules({ course_id: courseId, page_size: 100 });
      setModules(response.modules);
    } catch (e) {
      console.error('Failed to load modules:', e);
    }
  };

  const handleCreate = () => {
    setEditingLesson(null);
    setForm({
      title: '',
      content: '',
      module_id: '',
      order_index: 0,
      duration_minutes: null,
    });
    setShowModal(true);
  };

  const handleEdit = (lesson: LessonResponse) => {
    setEditingLesson(lesson);
    setForm({
      title: lesson.title,
      content: lesson.content || '',
      module_id: lesson.module_id,
      order_index: lesson.order_index,
      duration_minutes: lesson.duration_minutes,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingLesson) {
        await update_lesson(editingLesson.id, form);
        setToast('Lesson updated successfully');
      } else {
        await create_lesson(form);
        setToast('Lesson created successfully');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (lesson: LessonResponse) => {
    if (window.confirm(`Are you sure you want to delete "${lesson.title}"?`)) {
      try {
        await delete_lesson(lesson.id);
        setToast('Lesson deleted successfully');
        loadData();
      } catch (e) {
        setToast((e as Error).message);
      }
    }
  };

  const handleCourseFilterChange = (courseId: string) => {
    setFilters({ ...filters, course_id: courseId, module_id: undefined });
  };

  const columns: Column<LessonResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'module_title', header: 'Module' },
    { key: 'course_title', header: 'Course' },
    { key: 'duration_minutes', header: 'Duration (min)', render: (value) => value || '-' },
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
        <h1 className="page-title">Lessons</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Lesson
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search lessons..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.course_id || ''}
          onChange={(e) => handleCourseFilterChange(e.target.value)}
        >
          <option value="">All Courses</option>
          {courses.map(course => (
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.module_id || ''}
          onChange={(e) => setFilters({ ...filters, module_id: e.target.value })}
          disabled={!filters.course_id}
        >
          <option value="">All Modules</option>
          {modules.map(module => (
            <option key={module.id} value={module.id}>{module.title}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={lessons}
        columns={columns}
        loading={loading}
        emptyMessage="No lessons found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingLesson ? 'Edit Lesson' : 'Create Lesson'}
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
                <label className="form-label">Content</label>
                <textarea
                  className="form-textarea"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Module *</label>
                <select
                  className="form-select"
                  required
                  value={form.module_id}
                  onChange={(e) => setForm({ ...form, module_id: e.target.value })}
                >
                  <option value="">Select module</option>
                  {modules.map(module => (
                    <option key={module.id} value={module.id}>{module.title}</option>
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
              <div className="form-group">
                <label className="form-label">Duration (minutes)</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  value={form.duration_minutes || ''}
                  onChange={(e) => setForm({ ...form, duration_minutes: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingLesson ? 'Update' : 'Create'}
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

export default LessonsPage;