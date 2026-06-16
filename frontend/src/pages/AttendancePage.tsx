import { useState, useEffect, useCallback } from 'react';
import { list_attendance_records, create_attendance_record, update_attendance_record, delete_attendance_record, bulk_create_attendance, list_courses, list_students, list_course_enrollments } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams, AttendanceStatus, CourseResponse, StudentResponse, EnrollmentResponse, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';

function getStatusPill(status: AttendanceStatus) {
  const colors: Record<AttendanceStatus, string> = { present: 'green', absent: 'red', late: 'yellow', excused: 'blue', sick: 'orange' };
  return <span className={`pill pill-${colors[status]}`}>{status}</span>;
}

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editRecord, setEditRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreateRequest>({ student_id: '', course_id: '', attendance_date: '', status: 'present' });
  const [bulkCourseId, setBulkCourseId] = useState('');
  const [bulkDate, setBulkDate] = useState('');
  const [bulkEnrollments, setBulkEnrollments] = useState<EnrollmentResponse[]>([]);
  const [bulkStatuses, setBulkStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);

  const loadData = useCallback(async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const res = await list_attendance_records(params);
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  }, []);

  const loadOptions = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([list_courses({ status: 'active', page_size: 100 }), list_students({ status: 'active', page_size: 100 })]);
      setCourses(c.items);
      setStudents(s.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
  }, []);

  useEffect(() => { loadData(filters); loadOptions(); }, [filters, loadData, loadOptions]);

  const showToast = (msg: string, type: string) => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_attendance_record(form);
      showToast('Attendance recorded', 'success');
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!editRecord) return;
    setSaving(true);
    try {
      const updateData: AttendanceUpdateRequest = { status: form.status, notes: form.notes };
      await update_attendance_record(editRecord.id, updateData);
      showToast('Attendance updated', 'success');
      setShowModal(false);
      setEditRecord(null);
      resetForm();
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await delete_attendance_record(id);
      showToast('Record deleted', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };

  const openEdit = (r: AttendanceResponse) => {
    setEditRecord(r);
    setForm({ student_id: r.student_id, course_id: r.course_id, attendance_date: r.attendance_date, status: r.status, notes: r.notes });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({ student_id: '', course_id: '', attendance_date: '', status: 'present' });
  };

  const openBulk = () => {
    setBulkCourseId('');
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkEnrollments([]);
    setBulkStatuses({});
    setShowBulkModal(true);
  };

  const loadBulkEnrollments = async (courseId: string) => {
    if (!courseId) { setBulkEnrollments([]); return; }
    try {
      const res = await list_course_enrollments(courseId, { page_size: 100 });
      setBulkEnrollments(res.items);
      const statuses: Record<string, AttendanceStatus> = {};
      res.items.forEach(e => { statuses[e.student_id] = 'present'; });
      setBulkStatuses(statuses);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };

  const handleBulkCreate = async () => {
    if (!bulkCourseId || !bulkDate || bulkEnrollments.length === 0) return;
    setSaving(true);
    try {
      const recs: BulkAttendanceRecord[] = bulkEnrollments.map(e => ({ student_id: e.student_id, status: bulkStatuses[e.student_id] || 'present' }));
      await bulk_create_attendance({ course_id: bulkCourseId, attendance_date: bulkDate, records: recs });
      showToast('Bulk attendance recorded', 'success');
      setShowBulkModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'student_id_number', header: 'Student ID' },
    { key: 'student_name', header: 'Student' },
    { key: 'course_code', header: 'Course' },
    { key: 'status', header: 'Status', render: (_, r) => getStatusPill(r.status) },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell">
        <button className="btn btn-secondary btn-icon" onClick={e => { e.stopPropagation(); openEdit(r); }}>✏️</button>
        <button className="btn btn-danger btn-icon" onClick={e => { e.stopPropagation(); handleDelete(r.id); }}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Attendance</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={openBulk}>Bulk Entry</button>
          <button className="btn btn-primary" onClick={() => { resetForm(); setEditRecord(null); setShowModal(true); }}>+ Record Attendance</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select className="select" value={filters.course_id || ''} onChange={e => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select className="select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.student_id_number} - {s.first_name} {s.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AttendanceStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input className="input" type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input className="input" type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable data={records} columns={columns} loading={loading} keyExtractor={r => r.id} />
        {!loading && records.length > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {records.length} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span style={{ padding: '0 12px', color: 'var(--text-muted)' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editRecord ? 'Edit Attendance' : 'Record Attendance'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editRecord && (
                <>
                  <div className="form-group">
                    <label className="form-label">Course <span className="required">*</span></label>
                    <select className="select" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}>
                      <option value="">-- Select course --</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student <span className="required">*</span></label>
                    <select className="select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}>
                      <option value="">-- Select student --</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.student_id_number} - {s.first_name} {s.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date <span className="required">*</span></label>
                    <input className="input" type="date" value={form.attendance_date} onChange={e => setForm(f => ({ ...f, attendance_date: e.target.value }))} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as AttendanceStatus }))}>
                  {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editRecord ? handleUpdate : handleCreate} disabled={saving || (!editRecord && (!form.course_id || !form.student_id || !form.attendance_date))}>
                {saving ? 'Saving...' : editRecord ? 'Update' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Bulk Attendance Entry</h3>
              <button className="modal-close" onClick={() => setShowBulkModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Course <span className="required">*</span></label>
                  <select className="select" value={bulkCourseId} onChange={e => { setBulkCourseId(e.target.value); loadBulkEnrollments(e.target.value); }}>
                    <option value="">-- Select course --</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input className="input" type="date" value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
                </div>
              </div>
              {bulkEnrollments.length > 0 && (
                <div className="bulk-table">
                  <table>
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
                          <td>{e.student_id_number}</td>
                          <td>{e.student_name}</td>
                          <td>
                            <select className="select" value={bulkStatuses[e.student_id] || 'present'} onChange={ev => setBulkStatuses(s => ({ ...s, [e.student_id]: ev.target.value as AttendanceStatus }))}>
                              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {bulkCourseId && bulkEnrollments.length === 0 && <p style={{ color: 'var(--text-muted)', marginTop: 16 }}>No students enrolled in this course.</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkCreate} disabled={saving || !bulkCourseId || !bulkDate || bulkEnrollments.length === 0}>
                {saving ? 'Saving...' : 'Record All'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}