import { useState, useEffect } from 'react';
import { get_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseRequest, CoursesListParams } from '../types';
import { COURSE_CATEGORY_OPTIONS, COURSE_LEVEL_OPTIONS, COURSE_STATUS_OPTIONS } from '../types';

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [filters, setFilters] = useState<CoursesListParams>({});

  const [createForm, setCreateForm] = useState<CourseRequest>({
    title: '',
    description: '',
    category: 'technology',
    level: 'beginner',
    price: 0,
    duration_hours: 1,
    prerequisites: '',
    status: 'draft'
  });

  const [editForm, setEditForm] = useState<CourseRequest | null>(null);

  useEffect(() => {
    loadCourses();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const response = await get_courses(filters);
      setCourses(response.courses);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCourse = await create_course(createForm);
      setCourses([newCourse, ...courses]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        category: 'technology',
        level: 'beginner',
        price: 0,
        duration_hours: 1,
        prerequisites: '',
        status: 'draft'
      });
      setToast('Course created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse || !editForm) return;
    
    try {
      const updatedCourse = await update_course(editingCourse.id, editForm);
      setCourses(courses.map(c => c.id === updatedCourse.id ? updatedCourse : c));
      setShowEditModal(false);
      setEditingCourse(null);
      setEditForm(null);
      setToast('Course updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (course: CourseResponse) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    
    try {
      await delete_course(course.id);
      setCourses(courses.filter(c => c.id !== course.id));
      setToast('Course deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course);
    setEditForm({
      title: course.title,
      description: course.description,
      category: course.category,
      level: course.level,
      price: course.price,
      duration_hours: course.duration_hours,
      prerequisites: course.prerequisites || '',
      status: course.status
    });
    setShowEditModal(true);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Course
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            className="input"
            type="text"
            placeholder="Search courses..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value as any })}
          >
            <option value="">All categories</option>
            {COURSE_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Level</label>
          <select
            className="select"
            value={filters.level || ''}
            onChange={(e) => setFilters({ ...filters, level: e.target.value as any })}
          >
            <option value="">All levels</option>
            {COURSE_LEVEL_OPTIONS.map(level => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All statuses</option>
            {COURSE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <div className="cards">
          {courses.length === 0 ? (
            <div className="empty-state">
              <h3 className="empty-state-title">No courses found</h3>
              <p>Create your first course to get started.</p>
            </div>
          ) : (
            courses.map(course => (
              <div key={course.id} className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">{course.title}</h3>
                    <div className="card-meta">
                      <span className={`pill pill-${course.category}`}>{course.category}</span>
                      <span className={`pill pill-${course.level}`}>{course.level}</span>
                      <span className={`pill pill-${course.status}`}>{course.status}</span>
                    </div>
                  </div>
                  <div className="card-actions">
                    <button className="btn btn-secondary" onClick={() => openEditModal(course)}>
                      Edit
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDelete(course)}>
                      Delete
                    </button>
                  </div>
                </div>
                <p className="card-meta">{course.description}</p>
                <div className="card-meta">
                  <div>Price: ${course.price}</div>
                  <div>Duration: {course.duration_hours} hours</div>
                  <div>Enrollments: {course.enrollment_count}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Course</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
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
                  required
                  value={createForm.level}
                  onChange={(e) => setCreateForm({ ...createForm, level: e.target.value as any })}
                >
                  {COURSE_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Price *</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={createForm.price}
                  onChange={(e) => setCreateForm({ ...createForm, price: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (hours) *</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  required
                  value={createForm.duration_hours}
                  onChange={(e) => setCreateForm({ ...createForm, duration_hours: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Prerequisites</label>
                <textarea
                  className="form-textarea"
                  value={createForm.prerequisites}
                  onChange={(e) => setCreateForm({ ...createForm, prerequisites: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                >
                  {COURSE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.category}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value as any })}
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
                  required
                  value={editForm.level}
                  onChange={(e) => setEditForm({ ...editForm, level: e.target.value as any })}
                >
                  {COURSE_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Price *</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (hours) *</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  required
                  value={editForm.duration_hours}
                  onChange={(e) => setEditForm({ ...editForm, duration_hours: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Prerequisites</label>
                <textarea
                  className="form-textarea"
                  value={editForm.prerequisites}
                  onChange={(e) => setEditForm({ ...editForm, prerequisites: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {COURSE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Course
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