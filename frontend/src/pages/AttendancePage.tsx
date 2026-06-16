import { useState, useEffect } from 'react';
import { list_attendance_records, record_attendance, update_attendance, delete_attendance, record_bulk_attendance, list_courses, list_students, list_course_enrollments } from '../api-client';
import type { AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams, AttendanceStatus, CourseResponse, StudentResponse, EnrollmentResponse, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreateRequest>({ student_id: '', course_id: '', date: new Date().toISOString().split('T')[0], status: 'present' });
  const [bulkCourse, setBulkCourse] = useState('');
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split('T')[0]);
  const [bulkEnrollments, setBulkEnrollments] = useState<EnrollmentResponse[]>([]);
  const [bulkRecords, setBulkRecords] = useState<BulkAttendanceRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const data = await list_attendance_records(params);
      setRecords(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadRefs = async () => {
    try {
      const [c, s] = await Promise.all([
        list_courses({ status: 'active', page_size: 100 }),
        list_students({ status: 'active', page_size: 100 })
      ]);
      setCourses(c.items);
      setStudents(s.items);
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { loadRefs(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ student_id: '', course_id: '', date: new Date().toISOString().split('T')[0], status: 'present' });
    setModalOpen(true);
  };
  const openEdit = (item: AttendanceResponse) => {
    setEditItem(item);
    setForm({ student_id: item.student_id, course_id: item.course_id, date: item.date, status: item.status, notes: item.notes });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: AttendanceUpdateRequest = { status: form.status, notes: form.notes };
        await update_attendance(editItem.id, updateData);
        setToast('Attendance updated successfully');
      } else {
        await record_attendance(form);
        setToast('Attendance recorded successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await delete_attendance(id);
      setToast('Attendance deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openBulk = () => {
    setBulkCourse('');
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkEnrollments([]);
    setBulkRecords([]);
    setBulkModalOpen(true);
  };
  const loadBulkEnrollments = async (courseId: string) => {
    if (!courseId) { setBulkEnrollments([]); setBulkRecords([]); return; }
    try {
      const data = await list_course_enrollments(courseId, 1, 100);
      setBulkEnrollments(data.items);
      setBulkRecords(data.items.map(e => ({ student_id: e.student_id, status: 'present' as AttendanceStatus })));
    } catch (e) { setToast((e as Error).message); }
  };
  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkCourse || bulkRecords.length === 0) return;
    setSaving(true);
    try {
      await record_bulk_attendance({ course_id: bulkCourse, date: bulkDate, records: bulkRecords });
      setToast('Bulk attendance recorded');
      setBulkModalOpen(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const getStatusPill = (status: AttendanceStatus) => {
    const cls = status === 'present' ? 'pill-present' : status === 'absent' ? 'pill-absent' : status === 'late' ? 'pill-late' : status === 'excused' ? 'pill-excused' : 'pill-sick';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_number', header: 'Student ID', render: v => v || '-' },
    { key: 'student_name', header: 'Student', render: v => v || '-' },
    { key: 'course_code', header: 'Course', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as AttendanceStatus) },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openBulk}>Bulk Entry</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Record Attendance</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select className="filter-select" value={filters.course_id || ''} onChange={e => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AttendanceStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <DataTable<AttendanceResponse> data={records} columns={columns} loading={loading} emptyMessage="No attendance records found" />
      <div className="pagination">
        <span className="pagination-info">Showing {records.length} of {total} records</span>
        <div className="pagination-btns">
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Attendance' : 'Record Attendance'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem && (
                  <>
                    <div className="form-group">
                      <label className="form-label required">Student</label>
                      <select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))} required>
                        <option value="">-- Select --</option>
                        {students.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Course</label>
                      <select className="form-select" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))} required>
                        <option value="">-- Select --</option>
                        {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Date</label>
                      <input type="date" className="form-input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as AttendanceStatus }))} required>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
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
              <button className="modal-close" onClick={() => setBulkModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleBulkSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Course</label>
                    <select className="form-select" value={bulkCourse} onChange={e => { setBulkCourse(e.target.value); loadBulkEnrollments(e.target.value); }} required>
                      <option value="">-- Select --</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date</label>
                    <input type="date" className="form-input" value={bulkDate} onChange={e => setBulkDate(e.target.value)} required />
                  </div>
                </div>
                {bulkEnrollments.length > 0 && (
                  <table className="bulk-table">
                    <thead>
                      <tr><th>Student</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {bulkEnrollments.map((e, i) => (
                        <tr key={e.id}>
                          <td>{e.student_name || e.student_number}</td>
                          <td>
                            <select value={bulkRecords[i]?.status || 'present'} onChange={ev => {
                              const newRecs = [...bulkRecords];
                              newRecs[i] = { ...newRecs[i], status: ev.target.value as AttendanceStatus };
                              setBulkRecords(newRecs);
                            }}>
                              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {bulkCourse && bulkEnrollments.length === 0 && <p style={{ color: 'var(--gray-500)' }}>No students enrolled in this course.</p>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setBulkModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || bulkRecords.length === 0}>{saving ? 'Saving...' : 'Save All'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}