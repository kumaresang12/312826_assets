import { useState, useEffect } from 'react';
import { get_courses, create_course, update_course } from '../api-client';
import { DataTable, type Column } from '../components/DataTable';
import type { CourseResponse, CourseRequest, CourseListParams } from '../types';

export function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CourseListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [formData, setFormData] = useState<CourseRequest>({
    course_code: '',
    name: '',
    description: null,
    due_days_offset: 30,
    is_mandatory: true,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const data = await get_courses(filters);
      setCourses(data.courses);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof CourseListParams, value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value || undefined,
      }));
    }, key === 'search' ? 300 : 0);
    setDebounce(timer);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_course(formData);
      setCourses(prev => [created, ...prev]);
      setShowCreateModal(false);
      setFormData({
        course_code: '',
        name: '',
        description: null,
        due_days_offset: 30,
        is_mandatory: true,
      });
      setToast('Course created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    try {
      const updated = await update_course(editingCourse.id, formData);
      setCourses(prev => prev.map(course => course.id === updated.id ? updated : course));
      setShowEditModal(false);
      setEditingCourse(null);
      setToast('Course updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course);
    setFormData({
      course_code: course.course_code,
      name: course.name,
      description: course.description,
      due_days_offset: course.due_days_offset,
      is_mandatory: course.is_mandatory,
    });
    setShowEditModal(true);
  };

  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Course Code' },
    { key: 'name', header: 'Name' },
    { key: 'due_days_offset', header: 'Due Days' },
    {
      key: 'is_mandatory',
      header: 'Mandatory',
      render: (value) => (
        <span className={`badge ${value ? 'badge-success' : 'badge-secondary'}`}>
          {value ? 'Yes' : 'No'}
        </span>
      ),
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add Course
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-control"
            placeholder="Search by course name or code"
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="error-message">Error: {error}</div>
      ) : (
        <DataTable data={courses} columns={columns} />
      )}

      {(showCreateModal || showEditModal) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{showCreateModal ? 'Create Course' : 'Edit Course'}</h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setEditingCourse(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreate : handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Course Code *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      maxLength={20}
                      value={formData.course_code}
                      onChange={(e) => setFormData(prev => ({ ...prev, course_code: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Days Offset *</label>
                    <input
                      type="number"
                      className="form-control"
                      required
                      min={1}
                      max={365}
                      value={formData.due_days_offset}
                      onChange={(e) => setFormData(prev => ({ ...prev, due_days_offset: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      maxLength={200}
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      maxLength={1000}
                      value={formData.description || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <div className="checkbox-group">
                      <input
                        type="checkbox"
                        id="is_mandatory"
                        checked={formData.is_mandatory}
                        onChange={(e) => setFormData(prev => ({ ...prev, is_mandatory: e.target.checked }))}
                      />
                      <label htmlFor="is_mandatory" className="form-label">Mandatory Course</label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setEditingCourse(null);
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {showCreateModal ? 'Create' : 'Update'}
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