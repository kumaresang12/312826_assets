import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams } from '../types';
export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [pages, setPages] = useState(0);
  const [filters, setFilters] = useState<CourseListParams>({});
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseResponse | null>(null);
  const [createForm, setCreateForm] = useState<CourseCreateRequest>({
    course_code: '',
    name: '',
    department: '',
    description: ''
  });
  const [editForm, setEditForm] = useState<CourseUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const result = await list_courses({ ...filters, page, page_size: pageSize });
      setCourses(result.items);
      setTotal(result.total);
      setPages(result.pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
      setPage(1);
    }, 300));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await create_course(createForm);
      setShowCreateModal(false);
      setCreateForm({ course_code: '', name: '', department: '', description: '' });
      setToast('Course created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    setLoading(true);
    try {
      await update_course(selectedCourse.id, editForm);
      setShowEditModal(false);
      setSelectedCourse(null);
      setToast('Course updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    setLoading(true);
    try {
      await delete_course(id);
      setToast('Course deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEditModal = (course: CourseResponse) => {
    setSelectedCourse(course);
    setEditForm({
      name: course.name,
      department: course.department,
      description: course.description
    });
    setShowEditModal(true);
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Course Code' },
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'enrolled_count', header: 'Enrolled' },
    {
      key: 'average_attendance',
      header: 'Avg Attendance',
      render: (val) => `${Number(val).toFixed(2)}%`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-button" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-button icon-button-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="button button-primary" onClick={() => setShowCreateModal(true)}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="form-field">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Course code or name"
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-input"
            placeholder="Filter by department"
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
          />
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <DataTable
          data={courses}
          columns={columns}
          page={page}
          pageSize={pageSize}
          total={total}
          pages={pages}
          onPageChange={setPage}
        />
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Course</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Course Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.course_code}
                    onChange={(e) => setCreateForm({ ...createForm, course_code: e.target.value })}
                    maxLength={20}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    maxLength={200}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.department}
                    onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    maxLength={2000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && selectedCourse && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    maxLength={200}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.department || ''}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    maxLength={2000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading}>Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          <div className="toast-message">{toast}</div>
        </div>
      )}
    </div>
  );
}