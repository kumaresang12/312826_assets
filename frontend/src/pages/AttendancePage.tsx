import { useState, useEffect, useCallback } from 'react';
import { list_attendance, record_attendance, update_attendance, delete_attendance, bulk_record_attendance, list_courses, list_students, list_course_enrollments } from '../api-client';
import type { AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceStatus, CourseResponse, StudentResponse, EnrollmentResponse, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20, date_from: thirtyDaysAgo, date_to: today });
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [courseFilter, setCourseFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo);
  const [dateTo, setDateTo] = useState(today);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreate>({
    student_id: '', course_id: '', attendance_date: today, status: 'present'
  });
  const [bulkCourseId, setBulkCourseId] = useState('');
  const [bulkDate, setBulkDate] = useState(today);
  const [bulkEnrollments, setBulkEnrollments] = useState<EnrollmentResponse[]>([]);
  const [bulkRecords, setBulkRecords] = useState<Record<string, BulkAttendanceRecord>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = useCallback(async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const res = await list_attendance(params);
      setAttendance(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const load = async () => {
      try {
        const [c, s] = await Promise.all([
          list_courses({ page_size: 100, status: 'active' }),
          list_students({ page_size: 100, status: 'active' })
        ]);
        setCourses(c.items);
        setStudents(s.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      }
    };
    load();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCourseFilter = (val: string) => {
    setCourseFilter(val);
    setFilters(f => ({ ...f, course_id: val || undefined, page: 1 }));
  };
  const handleStudentFilter = (val: string) => {
    setStudentFilter(val);
    setFilters(f => ({ ...f, student_id: val || undefined, page: 1 }));
  };
  const handleDateFromFilter = (val: string) => {
    setDateFrom(val);
    setFilters(f => ({ ...f, date_from: val || undefined, page: 1 }));
  };
  const handleDateToFilter = (val: string) => {
    setDateTo(val);
    setFilters(f => ({ ...f, date_to: val || undefined, page: 1 }));
  };
  const handleStatusFilter = (val: string) => {
    setStatusFilter(val);
    setFilters(f => ({ ...f, status: val as AttendanceStatus || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditingRecord(null);
    setForm({ student_id: '', course_id: '', attendance_date: today, status: 'present' });
    setShowModal(true);
  };
  const openEditModal = (record: AttendanceResponse) => {
    setEditingRecord(record);
    setForm({
      student_id: record.student_id,
      course_id: record.course_id,
      attendance_date: record.attendance_date,
      status: record.status,
      notes: record.notes
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingRecord) {
        const update: AttendanceUpdate = { status: form.status, notes: form.notes };
        await update_attendance(editingRecord.id, update);
        showToast('Attendance updated successfully', 'success');
      } else {
        await record_attendance(form);
        showToast('Attendance recorded successfully', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await delete_attendance(id);
      showToast('Record deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (record: AttendanceResponse, newStatus: AttendanceStatus) => {
    try {
      await update_attendance(record.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openBulkModal = () => {
    setBulkCourseId('');
    setBulkDate(today);
    setBulkEnrollments([]);
    setBulkRecords({});
    setShowBulkModal(true);
  };
  const loadBulkEnrollments = async (courseId: string) => {
    if (!courseId) { setBulkEnrollments([]); setBulkRecords({}); return; }
    try {
      const res = await list_course_enrollments(courseId, { page_size: 100 });
      setBulkEnrollments(res.items);
      const recs: Record<string, BulkAttendanceRecord> = {};
      res.items.forEach(e => { recs[e.student_id] = { student_id: e.student_id, status: 'present' }; });
      setBulkRecords(recs);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleBulkCourseChange = (val: string) => {
    setBulkCourseId(val);
    loadBulkEnrollments(val);
  };
  const handleBulkStatusChange = (studentId: string, status: AttendanceStatus) => {
    setBulkRecords(prev => ({ ...prev, [studentId]: { ...prev[studentId], status } }));
  };
  const handleBulkSubmit = async () => {
    if (!bulkCourseId || bulkEnrollments.length === 0) return;
    setSaving(true);
    try {
      await bulk_record_attendance({
        course_id: bulkCourseId,
        attendance_date: bulkDate,
        records: Object.values(bulkRecords)
      });
      showToast('Bulk attendance recorded', 'success');
      setShowBulkModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date', render: (val) => new Date(String(val)).toLocaleDateString() },
    { key: 'student_name', header: 'Student' },
    { key: 'course_name', header: 'Course' },
    {
      key: 'status', header: 'Status',
      render: (_, row) => (
        <select
          className="select"
          style={{ minWidth: '100px', padding: '4px 8px' }}
          value={row.status}
          onChange={e => handleStatusChange(row, e.target.value as AttendanceStatus)}
        >
          {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )
    },
    { key: 'notes', header: 'Notes', render: (val) => String(val || '-') },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openBulkModal}>📋 Bulk Attendance</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Record Attendance</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select className="select" value={courseFilter} onChange={e => handleCourseFilter(e.target.value)}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.course_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select className="select" value={studentFilter} onChange={e => handleStudentFilter(e.target.value)}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input className="input" type="date" value={dateFrom} onChange={e => handleDateFromFilter(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input className="input" type="date" value={dateTo} onChange={e => handleDateToFilter(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={e => handleStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable
        data={attendance}
        columns={columns}
        loading={loading}
        emptyMessage="No attendance records found"
        emptyAction={<button className="btn btn-primary" onClick={openCreateModal}>+ Record Attendance</button>}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {attendance.length} of {total} records</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingRecord ? 'Edit Attendance' : 'Record Attendance'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Course <span className="required">*</span></label>
                  <select className="select" value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })} disabled={!!editingRecord}>
                    <option value="">-- Select --</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.course_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Student <span className="required">*</span></label>
                  <select className="select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} disabled={!!editingRecord}>
                    <option value="">-- Select --</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input className="input" type="date" value={form.attendance_date} onChange={e => setForm({ ...form, attendance_date: e.target.value })} disabled={!!editingRecord} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AttendanceStatus })}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group full">
                  <label className="form-label">Notes</label>
                  <input className="input" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : editingRecord ? 'Update' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Attendance</h2>
              <button className="modal-close" onClick={() => setShowBulkModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Course <span className="required">*</span></label>
                  <select className="select" value={bulkCourseId} onChange={e => handleBulkCourseChange(e.target.value)}>
                    <option value="">-- Select Course --</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.course_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input className="input" type="date" value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
                </div>
              </div>
              {bulkEnrollments.length > 0 && (
                <table className="bulk-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Name</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkEnrollments.map(e => (
                      <tr key={e.student_id}>
                        <td>{e.student_code}</td>
                        <td>{e.student_name}</td>
                        <td>
                          <select
                            className="select"
                            style={{ minWidth: '100px' }}
                            value={bulkRecords[e.student_id]?.status || 'present'}
                            onChange={ev => handleBulkStatusChange(e.student_id, ev.target.value as AttendanceStatus)}
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {bulkCourseId && bulkEnrollments.length === 0 && (
                <p style={{ color: 'var(--text-secondary)', marginTop: '16px' }}>No students enrolled in this course.</p>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit} disabled={saving || !bulkCourseId || bulkEnrollments.length === 0}>
                {saving ? 'Recording...' : 'Submit Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}