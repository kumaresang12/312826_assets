import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_courses, list_departments, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreate, CourseUpdate, CourseListParams, DepartmentResponse } from '../types';
import { SEMESTER_OPTIONS, COURSE_STATUS_OPTIONS } from '../types';
const CoursesPage: React.FC = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreate>({ name: '', course_code: '', department_id: '', credits: 3, semester: 'fall', year: new Date().getFullYear() });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [coursesRes, deptRes] = await Promise.all([
        list_courses(filters),
        list_departments({ page_size: 100 })
      ]);
      setCourses(coursesRes.items);
      setTotal(coursesRes.total);
      setTotalPages(coursesRes.total_pages);
      setDepartments(deptRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const openCreateModal = () => {
    setEditingCourse(null);
    setForm({ name: '', course_code: '', department_id: departments[0]?.id || '', credits: 3, semester: 'fall', year: new Date().getFullYear() });
    setModalOpen(true);
  };
  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course);
    setForm({
      name: course.name,
      course_code: course.course_code,
      description: course.description,
      department_id: course.department_id,
      instructor_name: course.instructor_name,
      credits: course.credits,
      max_students: course.max_students,
      semester: course.semester,
      year: course.year,
      start_date: course.start_date,
      end_date: course.end_date,
      schedule: course.schedule,
      room: course.room
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCourse) {
        const updateData: CourseUpdate = {
          name: form.name,
          description: form.description,
          instructor_name: form.instructor_name,
          credits: form.credits,
          max_students: form.max_students,
          start_date: form.start_date,
          end_date: form.end_date,
          schedule: form.schedule,
          room: form.room
        };
        await update_course(editingCourse.id, updateData);
        showToast('Course updated successfully', 'success');
      } else {
        await create_course(form);
        showToast('Course created successfully', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (course: CourseResponse) => {
    if (!window.confirm(`Delete course ${course.name}?`)) return;
    try {
      await delete_course(course.id);
      showToast('Course deleted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'green', completed: 'blue', cancelled: 'gray' };
    return <span className={`pill ${colors[status] || 'gray'}`}>{status}</span>;
  };
  const getAttendanceClass = (rate: number) => rate >= 0.9 ? 'high' : rate >= 0.75 ? 'medium' : 'low';
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department_name', header: 'Department' },
    { key: 'instructor_name', header: 'Instructor' },
    { key: 'semester', header: 'Semester', render: (v, row) => `${String(v).charAt(0).toUpperCase() + String(v).slice(1)} ${row.year}` },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'enrolled_count', header: 'Enrolled', render: (v, row) => `${v}/${row.max_students}` },
    { key: 'average_attendance_rate', header: 'Attendance', render: (v) => <span className={`attendance-rate ${getAttendanceClass(Number(v) || 0)}`}>{((Number(v) || 0) * 100).toFixed(1)}%</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); navigate(`/courses/${row.id}`); }} title="View">👁</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">{total} courses total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input search-input" placeholder="Search by name or code..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select className="input" value={filters.department_id || ''} onChange={e => setFilters(f => ({ ...f, department_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Semester</label>
          <select className="input" value={filters.semester || ''} onChange={e => setFilters(f => ({ ...f, semester: e.target.value as CourseListParams['semester'] || undefined, page: 1 }))}>
            <option value="">All Semesters</option>
            {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Year</label>
          <input type="number" className="input" placeholder="Year" min={2000} max={2100} value={filters.year || ''} onChange={e => setFilters(f => ({ ...f, year: e.target.value ? Number(e.target.value) : undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as CourseListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable<CourseResponse> data={courses} columns={columns} loading={loading} emptyMessage="No courses found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {courses.length} of {total} courses</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const pageNum = i + 1;
              return <button key={pageNum} className={`pagination-btn ${filters.page === pageNum ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: pageNum }))}>{pageNum}</button>;
            })}
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCourse ? 'Edit Course' : 'Add Course'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Code <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.course_code} onChange={e => setForm(f => ({ ...f, course_code: e.target.value }))} disabled={!!editingCourse} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Department <span className="required">*</span></label>
                    <select className="form-input" required value={form.department_id} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))} disabled={!!editingCourse}>
                      <option value="">Select Department</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Instructor</label>
                    <input type="text" className="form-input" value={form.instructor_name || ''} onChange={e => setForm(f => ({ ...f, instructor_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Credits <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={1} max={6} value={form.credits} onChange={e => setForm(f => ({ ...f, credits: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Students</label>
                    <input type="number" className="form-input" min={1} max={500} value={form.max_students || 50} onChange={e => setForm(f => ({ ...f, max_students: Number(e.target.value) }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Semester <span className="required">*</span></label>
                    <select className="form-input" required value={form.semester} onChange={e => setForm(f => ({ ...f, semester: e.target.value as CourseCreate['semester'] }))} disabled={!!editingCourse}>
                      {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Year <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={2000} max={2100} value={form.year} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))} disabled={!!editingCourse} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input type="date" className="form-input" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input type="date" className="form-input" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Schedule</label>
                    <input type="text" className="form-input" placeholder="e.g., MWF 10:00-11:00" value={form.schedule || ''} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room</label>
                    <input type="text" className="form-input" value={form.room || ''} onChange={e => setForm(f => ({ ...f, room: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default CoursesPage;