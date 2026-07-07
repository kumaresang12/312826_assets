import React, { useState, useEffect } from 'react';
import { get_courses, create_course, update_course, delete_course, create_enrollment_request } from '../api-client';
import DataTable from '../components/DataTable';
import type { CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, EnrollmentRequestCreateRequest } from '../types';
import { COURSE_LEVEL_OPTIONS } from '../types';

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [enrollCourse, setEnrollCourse] = useState<CourseResponse | null>(null);
  const [createForm, setCreateForm] = useState<CourseCreateRequest>({
    code: '',
    title: '',
    credits: 3,
    level: 'beginner',
    capacity: 30,
    start_date: '',
    end_date: '',
    is_active: true,
  });
  const [editForm, setEditForm] = useState<CourseUpdateRequest>({});
  const [enrollForm, setEnrollForm] = useState<EnrollmentRequestCreateRequest>({
    course_id: '',
  });
  const [filters, setFilters] = useState<CourseListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadCourses();
  }, [filters]);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const response = await get_courses(filters);
      setCourses(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCourse = await create_course(createForm);
      setCourses([...courses, newCourse]);
      setShowCreateModal(false);
      setCreateForm({
        code: '',
        title: '',
        credits: 3,
        level: 'beginner',
        capacity: 30,
        start_date: '',
        end_date: '',
        is_active: true,
      });
      setToast('Course created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    
    try {
      const updatedCourse = await update_course(editingCourse.id, editForm);
      setCourses(courses.map(c => c.id === updatedCourse.id ? updatedCourse : c));
      setShowEditModal(false);
      setEditingCourse(null);
      setEditForm({});
      setToast('Course updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (course: CourseResponse) => {
    if (!window.confirm(`Delete course ${course.code}?`)) return;
    
    try {
      await delete_course(course.id);
      setCourses(courses.filter(c => c.id !== course.id));
      setToast('Course deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollCourse) return;
    
    try {
      await create_enrollment_request({ ...enrollForm, course_id: enrollCourse.id });
      setShowEnrollModal(false);
      setEnrollCourse(null);
      setEnrollForm({ course_id: '' });
      setToast('Enrollment request submitted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course);
    setEditForm({
      title: course.title,
      description: course.description || '',
      credits: course.credits,
      level: course.level,
      category: course.category || '',
      instructor: course.instructor || '',
      capacity: course.capacity,
      start_date: course.start_date,
      end_date: course.end_date,
      semester: course.semester || '',
      prerequisites: course.prerequisites || '',
      is_active: course.is_active,
    });
    setShowEditModal(true);
  };

  const openEnrollModal = (course: CourseResponse) => {
    setEnrollCourse(course);
    setShowEnrollModal(true);
  };

  const columns = [
    { key: 'code' as keyof CourseResponse, header: 'Code' },
    { key: 'title' as keyof CourseResponse, header: 'Title' },
    {
      key: 'level' as keyof CourseResponse,
      header: 'Level',
      render: (value: string) => <span className={`badge badge-${value}`}>{value}</span>,
    },
    { key: 'credits' as keyof CourseResponse, header: 'Credits' },
    { key: 'instructor' as keyof CourseResponse, header: 'Instructor' },
    { key: 'capacity' as keyof CourseResponse, header: 'Capacity' },
    { key: 'enrolled_count' as keyof CourseResponse, header: 'Enrolled' },
    { key: 'start_date' as keyof CourseResponse, header: 'Start Date' },
    { key: 'semester' as keyof CourseResponse, header: 'Semester' },
    {
      key: 'id' as keyof CourseResponse,
      header: 'Actions',
      render: (_: string, row: CourseResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-primary" onClick={() => openEnrollModal(row)}>
            Enroll
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Course
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search courses..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <input
                type="text"
                className="form-input"
                value={filters.category || ''}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                placeholder="Filter by category..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Level</label>
              <select
                className="form-select"
                value={filters.level || ''}
                onChange={(e) => setFilters({ ...filters, level: e.target.value as any })}
              >
                <option value="">All Levels</option>
                {COURSE_LEVEL_OPTIONS.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Semester</label>
              <input
                type="text"
                className="form-input"
                value={filters.semester || ''}
                onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
                placeholder="Filter by semester..."
              />
            </div>
            <div className="form-checkbox">
              <input
                type="checkbox"
                checked={filters.is_active === true}
                onChange={(e) => setFilters({ ...filters, is_active: e.target.checked ? true : undefined })}
              />
              <label>Active Only</label>
            </div>
          </div>

          <DataTable
            data={courses}
            columns={columns}
            loading={loading}
            emptyMessage="No courses found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Course</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form">
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Code *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={createForm.code}
                        onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Level *</label>
                      <select
                        className="form-select"
                        value={createForm.level}
                        onChange={(e) => setCreateForm({ ...createForm, level: e.target.value as any })}
                        required
                      >
                        {COURSE_LEVEL_OPTIONS.map(level => (
                          <option key={level} value={level}>{level}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Title *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.title}
                      onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Credits *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={createForm.credits}
                        onChange={(e) => setCreateForm({ ...createForm, credits: Number(e.target.value) })}
                        min="1"
                        max="10"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Capacity *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={createForm.capacity}
                        onChange={(e) => setCreateForm({ ...createForm, capacity: Number(e.target.value) })}
                        min="1"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <input
                        type="text"
                        className="form-input"
                        value={createForm.category || ''}
                        onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Instructor</label>
                      <input
                        type="text"
                        className="form-input"
                        value={createForm.instructor || ''}
                        onChange={(e) => setCreateForm({ ...createForm, instructor: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Start Date *</label>
                      <input
                        type="date"
                        className="form-input"
                        value={createForm.start_date}
                        onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End Date *</label>
                      <input
                        type="date"
                        className="form-input"
                        value={createForm.end_date}
                        onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Semester</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.semester || ''}
                      onChange={(e) => setCreateForm({ ...createForm, semester: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Prerequisites</label>
                    <textarea
                      className="form-input"
                      value={createForm.prerequisites || ''}
                      onChange={(e) => setCreateForm({ ...createForm, prerequisites: e.target.value })}
                      rows={2}
                    />
                  </div>
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={createForm.is_active}
                      onChange={(e) => setCreateForm({ ...createForm, is_active: e.target.checked })}
                    />
                    <label>Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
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

      {showEditModal && editingCourse && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Course</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Credits</label>
                      <input
                        type="number"
                        className="form-input"
                        value={editForm.credits || ''}
                        onChange={(e) => setEditForm({ ...editForm, credits: Number(e.target.value) })}
                        min="1"
                        max="10"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Level</label>
                      <select
                        className="form-select"
                        value={editForm.level || ''}
                        onChange={(e) => setEditForm({ ...editForm, level: e.target.value as any })}
                      >
                        {COURSE_LEVEL_OPTIONS.map(level => (
                          <option key={level} value={level}>{level}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={editForm.is_active}
                      onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    />
                    <label>Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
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

      {showEnrollModal && enrollCourse && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Request Enrollment</h3>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>×</button>
            </div>
            <form onSubmit={handleEnroll}>
              <div className="modal-body">
                <div className="form">
                  <div className="form-group">
                    <label className="form-label">Course</label>
                    <div>{enrollCourse.code} - {enrollCourse.title}</div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      value={enrollForm.notes || ''}
                      onChange={(e) => setEnrollForm({ ...enrollForm, notes: e.target.value })}
                      placeholder="Any additional notes for your enrollment request..."
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}