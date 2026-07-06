import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_courses, create_course, update_course, delete_course } from '../api-client'
import type { CourseResponse, CreateCourseRequest, UpdateCourseRequest, CourseListParams } from '../types'
import { COURSE_CATEGORY_OPTIONS, COURSE_LEVEL_OPTIONS } from '../types'

function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editCourse, setEditCourse] = useState<CourseResponse | null>(null);
  const [filters, setFilters] = useState<CourseListParams>({});
  const [form, setForm] = useState<CreateCourseRequest>({
    code: '',
    name: '',
    description: '',
    category: 'mathematics',
    level: 'beginner',
    credits: 1,
    fee: 0,
    max_capacity: 1,
    start_date: '',
    end_date: '',
    prerequisites: [],
    instructor: '',
    schedule: ''
  });
  const [openSections, setOpenSections] = useState({ filters: true });

  useEffect(() => {
    loadCourses();
  }, [filters]);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const data = await get_courses(filters);
      setCourses(data.courses);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const newCourse = await create_course(form);
      setCourses([newCourse, ...courses]);
      setShowModal(false);
      resetForm();
      setToast('Course created successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleEdit = (course: CourseResponse) => {
    setEditCourse(course);
    setForm({
      code: course.code,
      name: course.name,
      description: course.description || '',
      category: course.category,
      level: course.level,
      credits: course.credits,
      fee: course.fee,
      max_capacity: course.max_capacity,
      start_date: course.start_date,
      end_date: course.end_date,
      prerequisites: course.prerequisites || [],
      instructor: course.instructor || '',
      schedule: course.schedule || ''
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editCourse) return;
    try {
      const { code, ...updateData } = form;
      const updatedCourse = await update_course(editCourse.id, updateData);
      setCourses(courses.map(c => c.id === editCourse.id ? updatedCourse : c));
      setShowModal(false);
      setEditCourse(null);
      resetForm();
      setToast('Course updated successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this course?')) return;
    try {
      await update_course(id, { is_active: false });
      setCourses(courses.map(c => c.id === id ? { ...c, is_active: false } : c));
      setToast('Course deactivated successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      code: '',
      name: '',
      description: '',
      category: 'mathematics',
      level: 'beginner',
      credits: 1,
      fee: 0,
      max_capacity: 1,
      start_date: '',
      end_date: '',
      prerequisites: [],
      instructor: '',
      schedule: ''
    });
  };

  const getLevelBadge = (level: string) => {
    const baseClass = 'status-badge';
    switch (level) {
      case 'beginner': return `${baseClass} status-pending`;
      case 'intermediate': return `${baseClass} status-verified`;
      case 'advanced': return `${baseClass} status-rejected`;
      default: return baseClass;
    }
  };

  const columns: Column<CourseResponse>[] = [
    { key: 'code', header: 'Code', render: (value) => <span className="font-medium">{String(value)}</span> },
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: (value) => <span className="font-medium">{String(value)}</span> },
    { key: 'level', header: 'Level', render: (value) => <span className={getLevelBadge(String(value))}>{String(value)}</span> },
    { key: 'credits', header: 'Credits' },
    { key: 'fee', header: 'Fee', render: (value) => `$${Number(value).toFixed(2)}` },
    {
      key: 'current_enrollment',
      header: 'Enrollment',
      render: (value, row) => `${value}/${row.max_capacity}`
    },
    { key: 'start_date', header: 'Start Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="action-btn" onClick={() => handleDelete(row.id)} title="Deactivate">
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Courses</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Course
        </button>
      </div>

      <div className="card filters-card">
        <div className="card-header">
          <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
            <h3 className="card-title">Filters</h3>
            <span>{openSections.filters ? '−' : '+'}</span>
          </div>
        </div>
        {openSections.filters && (
          <div className="card-content">
            <div className="filters-content">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={filters.category || ''}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value as any || undefined })}
                >
                  <option value="">All Categories</option>
                  {COURSE_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Level</label>
                <select
                  className="form-select"
                  value={filters.level || ''}
                  onChange={(e) => setFilters({ ...filters, level: e.target.value as any || undefined })}
                >
                  <option value="">All Levels</option>
                  {COURSE_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <div className="checkbox">
                  <input
                    type="checkbox"
                    checked={filters.available_only || false}
                    onChange={(e) => setFilters({ ...filters, available_only: e.target.checked })}
                  />
                  <label>Available Only</label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <DataTable data={courses} columns={columns} loading={loading} emptyMessage="No courses found" />
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editCourse ? 'Edit Course' : 'Add Course'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditCourse(null); resetForm(); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Code *</label>
                  <input
                    className="form-input"
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    disabled={!!editCourse}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    className="form-input"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                  >
                    {COURSE_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Level *</label>
                  <select
                    className="form-select"
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value as any })}
                  >
                    {COURSE_LEVEL_OPTIONS.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Credits *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="1"
                    max="10"
                    value={form.credits}
                    onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fee *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.fee}
                    onChange={(e) => setForm({ ...form, fee: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Max Capacity *</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  value={form.max_capacity}
                  onChange={(e) => setForm({ ...form, max_capacity: Number(e.target.value) })}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    className="form-input"
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    className="form-input"
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Instructor</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.instructor || ''}
                  onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Schedule</label>
                <textarea
                  className="form-textarea"
                  value={form.schedule || ''}
                  onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditCourse(null); resetForm(); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={editCourse ? handleUpdate : handleCreate}>
                {editCourse ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      {error && (
        <div className="toast error">
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}

export default CoursesPage;