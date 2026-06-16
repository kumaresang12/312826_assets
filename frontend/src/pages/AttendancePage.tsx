import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_attendance_records, list_courses, list_students, create_attendance_record, update_attendance_record, delete_attendance_record, bulk_create_attendance, list_course_enrollments } from '../api-client';
import type { AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, CourseResponse, StudentResponse, BulkAttendanceRecord, EnrollmentResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
const AttendancePage: React.FC = () => {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreate>({ student_id: '', course_id: '', date: new Date().toISOString().split('T')[0], status: 'present' });
  const [bulkCourseId, setBulkCourseId] = useState('');
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split('T')[0]);
  const [bulkRecords, setBulkRecords] = useState<Record<string, BulkAttendanceRecord>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [recordsRes, coursesRes, studentsRes] = await Promise.all([
        list_attendance_records(filters),
        list_courses({ page_size: 100 }),
        list_students({ page_size: 500 })
      ]);
      setRecords(recordsRes.items);
      setTotal(recordsRes.total);
      setTotalPages(recordsRes.total_pages);
      setCourses(coursesRes.items);
      setStudents(studentsRes.items);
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
  const openCreateModal = () => {
    setEditingRecord(null);
    setForm({ student_id: students[0]?.id || '', course_id: courses[0]?.id || '', date: new Date().toISOString().split('T')[0], status: 'present' });
    setModalOpen(true);
  };
  const openEditModal = (record: AttendanceResponse) => {
    setEditingRecord(record);
    setForm({ student_id: record.student_id, course_id: record.course_id, date: record.date, status: record.status, check_in_time: record.check_in_time, notes: record.notes });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingRecord) {
        const updateData: AttendanceUpdate = { status: form.status, check_in_time: form.check_in_time, notes: form.notes };
        await update_attendance_record(editingRecord.id, updateData);
        showToast('Record updated successfully', 'success');
      } else {
        await create_attendance_record(form);
        showToast('Record created successfully', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (record: AttendanceResponse) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await delete_attendance_record(record.id);
      showToast('Record deleted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openBulkModal = () => {
    setBulkCourseId(courses[0]?.id || '');
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkRecords({});
    setEnrollments([]);
    setBulkModalOpen(true);
  };
  const loadEnrollmentsForBulk = async (courseId: string) => {
    if (!courseId) return;
    try {
      const res = await list_course_enrollments(courseId, { page_size: 100 });
      setEnrollments(res.items);
      const recs: Record<string, BulkAttendanceRecord> = {};
      res.items.forEach(e => { recs[e.student_id] = { student_id: e.student_id, status: 'present' }; });
      setBulkRecords(recs);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    if (bulkModalOpen && bulkCourseId) {
      loadEnrollmentsForBulk(bulkCourseId);
    }
  }, [bulkCourseId, bulkModalOpen]);
  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await bulk_create_attendance({ course_id: bulkCourseId, date: bulkDate, records: Object.values(bulkRecords) });
      showToast('Attendance recorded successfully', 'success');
      setBulkModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { present: 'green', absent: 'red', late: 'yellow', excused: 'blue' };
    return <span className={`pill ${colors[status] || 'gray'}`}>{status}</span>;
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'student_number', header: 'ID' },
    { key: 'course_name', header: 'Course' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'check_in_time', header: 'Check-in', render: (v) => v || 'N/A' },
    { key: 'notes', header: 'Notes', render: (v) => v ? String(v).substring(0, 30) + (String(v).length > 30 ? '...' : '') : '' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑</button>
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
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openBulkModal}>📋 Bulk Entry</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Record Attendance</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select className="input" value={filters.course_id || ''} onChange={e => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select className="input" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AttendanceListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <DataTable<AttendanceResponse> data={records} columns={columns} loading={loading} emptyMessage="No attendance records found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {records.length} of {total} records</span>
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
              <h2 className="modal-title">{editingRecord ? 'Edit Attendance' : 'Record Attendance'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student <span className="required">*</span></label>
                  <select className="form-input" required value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))} disabled={!!editingRecord}>
                    <option value="">Select Student</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Course <span className="required">*</span></label>
                  <select className="form-input" required value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))} disabled={!!editingRecord}>
                    <option value="">Select Course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} disabled={!!editingRecord} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-input" required value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as AttendanceCreate['status'] }))}>
                      {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Check-in Time</label>
                  <input type="time" className="form-input" value={form.check_in_time || ''} onChange={e => setForm(f => ({ ...f, check_in_time: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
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
      {bulkModalOpen && (
        <div className="modal-overlay" onClick={() => setBulkModalOpen(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Attendance Entry</h2>
              <button className="modal-close" onClick={() => setBulkModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleBulkSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Course <span className="required">*</span></label>
                    <select className="form-input" required value={bulkCourseId} onChange={e => setBulkCourseId(e.target.value)}>
                      <option value="">Select Course</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
                  </div>
                </div>
                {enrollments.length > 0 ? (
                  <table className="bulk-attendance-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrollments.map(e => (
                        <tr key={e.student_id}>
                          <td>{e.student_name}</td>
                          <td>
                            <select className="inline-select" value={bulkRecords[e.student_id]?.status || 'present'} onChange={ev => setBulkRecords(r => ({ ...r, [e.student_id]: { student_id: e.student_id, status: ev.target.value as BulkAttendanceRecord['status'] } }))}>
                              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>
                    {bulkCourseId ? 'No students enrolled in this course' : 'Select a course to see enrolled students'}
                  </p>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setBulkModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || enrollments.length === 0}>{saving ? 'Saving...' : 'Save Attendance'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default AttendancePage;