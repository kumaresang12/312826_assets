import React, { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_attendance_records, record_attendance, update_attendance, delete_attendance, record_bulk_attendance, list_courses, list_students, list_course_enrollments } from '../api-client';
import type { AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams, AttendanceStatus, CourseResponse, StudentResponse, EnrollmentResponse, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
function AttendancePage() {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editRecord, setEditRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreateRequest>({ student_id: '', course_id: '', attendance_date: '', status: 'present' });
  const [updateForm, setUpdateForm] = useState<AttendanceUpdateRequest>({ status: 'present', modification_reason: '' });
  const [bulkCourseId, setBulkCourseId] = useState('');
  const [bulkDate, setBulkDate] = useState('');
  const [bulkRecords, setBulkRecords] = useState<(BulkAttendanceRecord & { student_name: string; student_number: string })[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = useCallback(async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const res = await list_attendance_records(params);
      setRecords(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => {
    const load = async () => {
      try {
        const [c, s] = await Promise.all([list_courses({ page_size: 100 }), list_students({ page_size: 100 })]);
        setCourses(c.items);
        setStudents(s.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  const handleFilterChange = (key: keyof AttendanceListParams, value: string | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };
  const openCreateModal = () => {
    setEditRecord(null);
    setForm({ student_id: '', course_id: '', attendance_date: new Date().toISOString().split('T')[0], status: 'present' });
    setShowModal(true);
  };
  const openEditModal = (record: AttendanceResponse) => {
    setEditRecord(record);
    setUpdateForm({ status: record.status, notes: record.notes || '', minutes_late: record.minutes_late || undefined, modification_reason: '' });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editRecord) {
        await update_attendance(editRecord.id, updateForm);
        setToast({ message: 'Attendance updated successfully', type: 'success' });
      } else {
        await record_attendance(form);
        setToast({ message: 'Attendance recorded successfully', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (record: AttendanceResponse) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) return;
    try {
      await delete_attendance(record.id);
      setToast({ message: 'Attendance deleted successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const openBulkModal = () => {
    setBulkCourseId('');
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkRecords([]);
    setEnrollments([]);
    setShowBulkModal(true);
  };
  const loadEnrollments = async (courseId: string) => {
    if (!courseId) { setEnrollments([]); setBulkRecords([]); return; }
    try {
      const res = await list_course_enrollments(courseId, { page_size: 100 });
      setEnrollments(res.items);
      setBulkRecords(res.items.map(e => ({
        student_id: e.student_id,
        student_name: e.student_name,
        student_number: e.student_number,
        status: 'present' as AttendanceStatus
      })));
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkCourseId || !bulkDate || bulkRecords.length === 0) return;
    setSaving(true);
    try {
      const res = await record_bulk_attendance({
        course_id: bulkCourseId,
        attendance_date: bulkDate,
        records: bulkRecords.map(r => ({ student_id: r.student_id, status: r.status, notes: r.notes, minutes_late: r.minutes_late }))
      });
      setToast({ message: `Recorded ${res.success_count} attendance records`, type: 'success' });
      setShowBulkModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const updateBulkRecord = (studentId: string, field: keyof BulkAttendanceRecord, value: string | number | undefined) => {
    setBulkRecords(prev => prev.map(r => r.student_id === studentId ? { ...r, [field]: value } : r));
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Student Name' },
    { key: 'course_code', header: 'Course' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v}`}>{v}</span> },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">Track and manage student attendance</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openBulkModal}>📋 Bulk Attendance</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Record Attendance</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select className="select" value={filters.course_id || ''} onChange={e => handleFilterChange('course_id', e.target.value)}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select className="select" value={filters.student_id || ''} onChange={e => handleFilterChange('student_id', e.target.value)}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.student_number} - {s.first_name} {s.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value as AttendanceStatus)}>
            <option value="">All Statuses</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" className="input" value={filters.date || ''} onChange={e => handleFilterChange('date', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input type="date" className="input" value={filters.start_date || ''} onChange={e => handleFilterChange('start_date', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input type="date" className="input" value={filters.end_date || ''} onChange={e => handleFilterChange('end_date', e.target.value)} />
        </div>
      </div>
      <DataTable data={records} columns={columns} loading={loading} emptyMessage="No attendance records found" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {records.length} of {total} records</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editRecord ? 'Update Attendance' : 'Record Attendance'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  {!editRecord && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Student <span className="required">*</span></label>
                        <select className="form-select" required value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                          <option value="">Select Student</option>
                          {students.map(s => <option key={s.id} value={s.id}>{s.student_number} - {s.first_name} {s.last_name}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Course <span className="required">*</span></label>
                        <select className="form-select" required value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })}>
                          <option value="">Select Course</option>
                          {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Date <span className="required">*</span></label>
                        <input type="date" className="form-input" required value={form.attendance_date} onChange={e => setForm({ ...form, attendance_date: e.target.value })} />
                      </div>
                    </>
                  )}
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={editRecord ? updateForm.status : form.status} onChange={e => editRecord ? setUpdateForm({ ...updateForm, status: e.target.value as AttendanceStatus }) : setForm({ ...form, status: e.target.value as AttendanceStatus })}>
                      {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  {((editRecord ? updateForm.status : form.status) === 'late') && (
                    <div className="form-group">
                      <label className="form-label">Minutes Late</label>
                      <input type="number" className="form-input" min="0" value={editRecord ? (updateForm.minutes_late || '') : (form.minutes_late || '')} onChange={e => editRecord ? setUpdateForm({ ...updateForm, minutes_late: e.target.value ? Number(e.target.value) : undefined }) : setForm({ ...form, minutes_late: e.target.value ? Number(e.target.value) : undefined })} />
                    </div>
                  )}
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={editRecord ? (updateForm.notes || '') : (form.notes || '')} onChange={e => editRecord ? setUpdateForm({ ...updateForm, notes: e.target.value }) : setForm({ ...form, notes: e.target.value })} />
                  </div>
                  {editRecord && (
                    <div className="form-group full-width">
                      <label className="form-label">Modification Reason <span className="required">*</span></label>
                      <textarea className="form-textarea" required value={updateForm.modification_reason} onChange={e => setUpdateForm({ ...updateForm, modification_reason: e.target.value })} placeholder="Reason for modification..." />
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editRecord ? 'Update' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" style={{ maxWidth: '800px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Attendance</h2>
              <button className="modal-close" onClick={() => setShowBulkModal(false)}>×</button>
            </div>
            <form onSubmit={handleBulkSubmit}>
              <div className="modal-body">
                <div className="form-grid" style={{ marginBottom: '24px' }}>
                  <div className="form-group">
                    <label className="form-label">Course <span className="required">*</span></label>
                    <select className="form-select" required value={bulkCourseId} onChange={e => { setBulkCourseId(e.target.value); loadEnrollments(e.target.value); }}>
                      <option value="">Select Course</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
                  </div>
                </div>
                {enrollments.length > 0 ? (
                  <div className="bulk-attendance-grid">
                    {bulkRecords.map(r => (
                      <div key={r.student_id} className="bulk-attendance-row">
                        <div className="bulk-student-info">
                          <div className="bulk-student-name">{r.student_name}</div>
                          <div className="bulk-student-id">{r.student_number}</div>
                        </div>
                        <select className="form-select" style={{ width: '120px' }} value={r.status} onChange={e => updateBulkRecord(r.student_id, 'status', e.target.value as AttendanceStatus)}>
                          {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        {r.status === 'late' && (
                          <input type="number" className="form-input" style={{ width: '80px' }} placeholder="Min" min="0" value={r.minutes_late || ''} onChange={e => updateBulkRecord(r.student_id, 'minutes_late', e.target.value ? Number(e.target.value) : undefined)} />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    {bulkCourseId ? 'No students enrolled in this course' : 'Select a course to load enrolled students'}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || bulkRecords.length === 0}>{saving ? 'Saving...' : `Record ${bulkRecords.length} Attendance`}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default AttendancePage;