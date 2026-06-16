import { useState, useEffect } from 'react';
import { list_attendance_records, create_attendance_record, update_attendance_record, delete_attendance_record, list_students, list_courses, create_bulk_attendance } from '../api-client';
import type { AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, StudentResponse, CourseResponse, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModal, setBulkModal] = useState(false);
  const [editRecord, setEditRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreate>({ student_id: '', course_id: '', attendance_date: new Date().toISOString().split('T')[0], status: 'present' });
  const [bulkCourse, setBulkCourse] = useState('');
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split('T')[0]);
  const [bulkRecords, setBulkRecords] = useState<(BulkAttendanceRecord & { student_name: string })[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const [attendanceData, studentsData, coursesData] = await Promise.all([list_attendance_records(params), list_students({ status: 'active', page_size: 200 }), list_courses({ status: 'active', page_size: 200 })]);
      setRecords(attendanceData.items);
      setTotal(attendanceData.total);
      setPage(attendanceData.page);
      setTotalPages(attendanceData.total_pages);
      setStudents(studentsData.items);
      setCourses(coursesData.items);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setEditRecord(null);
    setForm({ student_id: '', course_id: '', attendance_date: new Date().toISOString().split('T')[0], status: 'present' });
    setModalOpen(true);
  };
  const openEditModal = (record: AttendanceResponse) => {
    setEditRecord(record);
    setForm({ student_id: record.student_id, course_id: record.course_id, attendance_date: record.attendance_date, status: record.status, notes: record.notes });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.student_id || !form.course_id || !form.attendance_date) return;
    setSubmitting(true);
    try {
      if (editRecord) {
        const updateData: AttendanceUpdate = { status: form.status, notes: form.notes };
        await update_attendance_record(editRecord.id, updateData);
        showToast('success', 'Record updated');
      } else {
        await create_attendance_record(form);
        showToast('success', 'Record created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (record: AttendanceResponse) => {
    if (!window.confirm(`Delete attendance record for ${record.student_name}?`)) return;
    try {
      await delete_attendance_record(record.id);
      showToast('success', 'Record deleted');
      loadData(filters);
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const openBulkModal = () => {
    setBulkCourse('');
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkRecords([]);
    setBulkModal(true);
  };
  const handleBulkCourseChange = async (courseId: string) => {
    setBulkCourse(courseId);
    if (!courseId) { setBulkRecords([]); return; }
    try {
      const { list_enrollments } = await import('../api-client');
      const enrollments = await list_enrollments({ course_id: courseId, status: 'enrolled', page_size: 200 });
      const records = enrollments.items.map(e => ({ student_id: e.student_id, student_name: e.student_name, status: 'present' as AttendanceStatus, notes: null }));
      setBulkRecords(records);
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const updateBulkStatus = (studentId: string, status: AttendanceStatus) => {
    setBulkRecords(prev => prev.map(r => r.student_id === studentId ? { ...r, status } : r));
  };
  const handleBulkSubmit = async () => {
    if (!bulkCourse || bulkRecords.length === 0) return;
    setSubmitting(true);
    try {
      await create_bulk_attendance({ course_id: bulkCourse, attendance_date: bulkDate, records: bulkRecords.map(r => ({ student_id: r.student_id, status: r.status, notes: r.notes })) });
      showToast('success', 'Bulk attendance recorded');
      setBulkModal(false);
      loadData(filters);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const getStatusPill = (status: AttendanceStatus) => {
    const cls = status === 'present' ? 'pill-success' : status === 'absent' ? 'pill-danger' : status === 'late' ? 'pill-warning' : status === 'excused' ? 'pill-info' : 'pill-purple';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Student Name' },
    { key: 'course_code', header: 'Course' },
    { key: 'status', header: 'Status', render: (_, r) => getStatusPill(r.status) },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEditModal(r)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="btn-icon danger" onClick={() => handleDelete(r)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">{total} total records</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openBulkModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
            Bulk Entry
          </button>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Record Attendance
          </button>
        </div>
      </div>
      <div className="filters-bar">
        <select className="filter-input" value={filters.course_id || ''} onChange={e => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Courses</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}
        </select>
        <select className="filter-input" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} placeholder="From Date" />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} placeholder="To Date" />
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AttendanceStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : (
          <DataTable data={records} columns={columns} keyExtractor={r => r.id} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editRecord ? 'Edit Record' : 'Record Attendance'}</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Student</label>
                <select className="form-input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} disabled={!!editRecord}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.student_id})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Course</label>
                <select className="form-input" value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })} disabled={!!editRecord}>
                  <option value="">Select course...</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input type="date" className="form-input" value={form.attendance_date} onChange={e => setForm({ ...form, attendance_date: e.target.value })} disabled={!!editRecord} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AttendanceStatus })}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.student_id || !form.course_id || !form.attendance_date}>
                {submitting ? 'Saving...' : editRecord ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {bulkModal && (
        <div className="modal-overlay" onClick={() => setBulkModal(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Bulk Attendance Entry</h3>
              <button className="btn-icon" onClick={() => setBulkModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Course</label>
                  <select className="form-input" value={bulkCourse} onChange={e => handleBulkCourseChange(e.target.value)}>
                    <option value="">Select course...</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input type="date" className="form-input" value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
                </div>
              </div>
              {bulkRecords.length === 0 ? <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: '20px' }}>{bulkCourse ? 'No enrolled students found.' : 'Select a course to load enrolled students.'}</p> : (
                <table className="bulk-table">
                  <thead><tr><th>Student</th><th>Status</th></tr></thead>
                  <tbody>
                    {bulkRecords.map(r => (
                      <tr key={r.student_id}>
                        <td>{r.student_name}</td>
                        <td>
                          <select value={r.status} onChange={e => updateBulkStatus(r.student_id, e.target.value as AttendanceStatus)}>
                            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit} disabled={submitting || !bulkCourse || bulkRecords.length === 0}>{submitting ? 'Recording...' : 'Record Attendance'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}