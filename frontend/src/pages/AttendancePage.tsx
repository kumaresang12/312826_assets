import { useState, useEffect } from 'react';
import { list_attendance, list_students, list_courses, create_attendance, update_attendance, delete_attendance, bulk_create_attendance, list_enrollments } from '../api-client';
import type { Attendance, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceStatus, Student, Course, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<Attendance | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<AttendanceCreate>({
    student_id: '', course_id: '', date: '', status: 'present', notes: null, recorded_by: null
  });
  const [bulkForm, setBulkForm] = useState<{ course_id: string; date: string; recorded_by: string; records: BulkAttendanceRecord[] }>({
    course_id: '', date: '', recorded_by: '', records: []
  });
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const loadAttendance = async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const data = await list_attendance(params);
      setAttendance(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadOptions = async () => {
    try {
      const [studentsData, coursesData] = await Promise.all([
        list_students({ page_size: 100 }),
        list_courses({ page_size: 100 })
      ]);
      setStudents(studentsData.items);
      setCourses(coursesData.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadOptions(); }, []);
  useEffect(() => { loadAttendance(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setEditingAttendance(null);
    setForm({ student_id: '', course_id: '', date: '', status: 'present', notes: null, recorded_by: null });
    setShowModal(true);
  };
  const openEditModal = (att: Attendance) => {
    setEditingAttendance(att);
    setForm({
      student_id: att.student_id, course_id: att.course_id, date: att.date,
      status: att.status, notes: att.notes, recorded_by: att.recorded_by
    });
    setShowModal(true);
  };
  const openBulkModal = () => {
    setBulkForm({ course_id: '', date: '', recorded_by: '', records: [] });
    setEnrolledStudents([]);
    setShowBulkModal(true);
  };
  const loadEnrolledStudents = async (courseId: string) => {
    try {
      const enrollments = await list_enrollments({ course_id: courseId, status: 'enrolled', page_size: 100 });
      const studentIds = enrollments.items.map(e => e.student_id);
      const enrolled = students.filter(s => studentIds.includes(s.id));
      setEnrolledStudents(enrolled);
      setBulkForm(f => ({
        ...f,
        records: enrolled.map(s => ({ student_id: s.id, status: 'present' as AttendanceStatus, notes: null }))
      }));
    } catch (e) {
      console.error(e);
    }
  };
  const handleBulkCourseChange = (courseId: string) => {
    setBulkForm(f => ({ ...f, course_id: courseId }));
    if (courseId) loadEnrolledStudents(courseId);
    else { setEnrolledStudents([]); setBulkForm(f => ({ ...f, records: [] })); }
  };
  const updateBulkRecord = (studentId: string, status: AttendanceStatus) => {
    setBulkForm(f => ({
      ...f,
      records: f.records.map(r => r.student_id === studentId ? { ...r, status } : r)
    }));
  };
  const handleSubmit = async () => {
    try {
      if (editingAttendance) {
        const updateData: AttendanceUpdate = { status: form.status, notes: form.notes };
        await update_attendance(editingAttendance.id, updateData);
        showToast('Attendance updated successfully', 'success');
      } else {
        await create_attendance(form);
        showToast('Attendance recorded successfully', 'success');
      }
      setShowModal(false);
      loadAttendance(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleBulkSubmit = async () => {
    try {
      await bulk_create_attendance({
        course_id: bulkForm.course_id,
        date: bulkForm.date,
        recorded_by: bulkForm.recorded_by || null,
        records: bulkForm.records
      });
      showToast('Bulk attendance recorded successfully', 'success');
      setShowBulkModal(false);
      loadAttendance(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_attendance(id);
      showToast('Attendance deleted successfully', 'success');
      loadAttendance(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleInlineStatusChange = async (att: Attendance, newStatus: AttendanceStatus) => {
    try {
      await update_attendance(att.id, { status: newStatus });
      setAttendance(prev => prev.map(a => a.id === att.id ? { ...a, status: newStatus } : a));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusColor = (status: AttendanceStatus): string => {
    const colors: Record<AttendanceStatus, string> = {
      present: 'green', absent: 'red', late: 'yellow', excused: 'blue', sick: 'orange'
    };
    return colors[status];
  };
  const columns: Column<Attendance>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'course_name', header: 'Course' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)}
        onChange={(e) => handleInlineStatusChange(row, e.target.value as AttendanceStatus)}>
        {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'notes', header: 'Notes', render: (v) => v || '-' },
    { key: 'recorded_by', header: 'Recorded By', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">{total} records total</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={openBulkModal}>📋 Bulk Attendance</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Record Attendance</button>
        </div>
      </div>
      <div className="filters-bar">
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Courses</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
        </select>
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as AttendanceStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" placeholder="From"
          onChange={(e) => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" placeholder="To"
          onChange={(e) => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        <DataTable data={attendance} columns={columns} loading={loading} emptyMessage="No attendance records found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="pagination-btn" disabled={page >= totalPages}
                onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingAttendance ? 'Edit Attendance' : 'Record Attendance'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Student</label>
                <select className="form-input" value={form.student_id} disabled={!!editingAttendance}
                  onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Course</label>
                <select className="form-input" value={form.course_id} disabled={!!editingAttendance}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                  <option value="">Select course...</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input type="date" className="form-input" value={form.date} disabled={!!editingAttendance}
                    onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as AttendanceStatus })}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Recorded By</label>
                <input type="text" className="form-input" value={form.recorded_by || ''}
                  onChange={(e) => setForm({ ...form, recorded_by: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editingAttendance ? 'Update' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" style={{ maxWidth: 700 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Attendance</h2>
              <button className="modal-close" onClick={() => setShowBulkModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Course</label>
                  <select className="form-input" value={bulkForm.course_id}
                    onChange={(e) => handleBulkCourseChange(e.target.value)}>
                    <option value="">Select course...</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input type="date" className="form-input" value={bulkForm.date}
                    onChange={(e) => setBulkForm({ ...bulkForm, date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Recorded By</label>
                <input type="text" className="form-input" value={bulkForm.recorded_by}
                  onChange={(e) => setBulkForm({ ...bulkForm, recorded_by: e.target.value })} />
              </div>
              {enrolledStudents.length > 0 && (
                <table className="bulk-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrolledStudents.map(s => {
                      const record = bulkForm.records.find(r => r.student_id === s.id);
                      return (
                        <tr key={s.id}>
                          <td>{s.first_name} {s.last_name}</td>
                          <td>
                            <select className="inline-select" value={record?.status || 'present'}
                              onChange={(e) => updateBulkRecord(s.id, e.target.value as AttendanceStatus)}>
                              {ATTENDANCE_STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              {bulkForm.course_id && enrolledStudents.length === 0 && (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
                  No enrolled students found for this course
                </p>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit}
                disabled={!bulkForm.course_id || !bulkForm.date || bulkForm.records.length === 0}>
                Record All
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}