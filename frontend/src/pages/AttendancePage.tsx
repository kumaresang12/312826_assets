import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_attendance_records, create_attendance_record, update_attendance_record, delete_attendance_record, create_bulk_attendance, list_students, list_courses } from '../api-client';
import type { AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, StudentResponse, CourseResponse, BulkAttendanceRecord, AttendanceStatus, AttendanceMethod } from '../types';
import { ATTENDANCE_STATUS_OPTIONS, ATTENDANCE_METHOD_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { present: 'pill-green', absent: 'pill-red', late: 'pill-yellow', excused: 'pill-blue' };
const methodPillClass: Record<string, string> = { biometric: 'pill-purple', qr_code: 'pill-cyan', manual: 'pill-gray' };
function AttendancePage() {
  const [data, setData] = useState<AttendanceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreate>({ student_id: '', course_id: '', status: 'present', method: 'manual' });
  const [bulkCourse, setBulkCourse] = useState('');
  const [bulkMethod, setBulkMethod] = useState<AttendanceMethod>('manual');
  const [bulkRecords, setBulkRecords] = useState<{ student_id: string; student_name: string; checked: boolean; status: AttendanceStatus }[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [studentsRes, coursesRes] = await Promise.all([list_students({ page_size: 100 }), list_courses({ page_size: 100 })]);
        setStudents(studentsRes.items);
        setCourses(coursesRes.items);
      } catch (e) { showToast((e as Error).message, 'error'); }
    };
    load();
  }, []);
  useEffect(() => {
    setFilters(f => ({ ...f, student_id: studentId || undefined, course_id: courseId || undefined, status: (status as AttendanceListParams['status']) || undefined, method: (method as AttendanceListParams['method']) || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined, page: 1 }));
  }, [studentId, courseId, status, method, dateFrom, dateTo]);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_attendance_records(filters);
        setData(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ student_id: '', course_id: '', status: 'present', method: 'manual' });
    setModalOpen(true);
  };
  const openEdit = (item: AttendanceResponse) => {
    setEditItem(item);
    setForm({ student_id: item.student_id, course_id: item.course_id, status: item.status, method: item.method, notes: item.notes });
    setModalOpen(true);
  };
  const openBulk = () => {
    setBulkCourse('');
    setBulkMethod('manual');
    setBulkRecords(students.map(s => ({ student_id: s.id, student_name: `${s.first_name} ${s.last_name}`, checked: false, status: 'present' as AttendanceStatus })));
    setBulkModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_attendance_record(editItem.id, { status: form.status, notes: form.notes } as AttendanceUpdate);
        setData(d => d.map(x => x.id === updated.id ? updated : x));
        showToast('Record updated', 'success');
      } else {
        const created = await create_attendance_record(form);
        setData(d => [created, ...d]);
        showToast('Record created', 'success');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleBulkSubmit = async () => {
    const records: BulkAttendanceRecord[] = bulkRecords.filter(r => r.checked).map(r => ({ student_id: r.student_id, status: r.status }));
    if (!bulkCourse || records.length === 0) {
      showToast('Select a course and at least one student', 'error');
      return;
    }
    setSaving(true);
    try {
      await create_bulk_attendance({ course_id: bulkCourse, method: bulkMethod, records });
      showToast(`${records.length} records created`, 'success');
      setBulkModalOpen(false);
      setFilters(f => ({ ...f }));
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await delete_attendance_record(id);
      setData(d => d.filter(x => x.id !== id));
      showToast('Record deleted', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'recorded_at', header: 'Recorded At', render: v => new Date(v as string).toLocaleString() },
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Student' },
    { key: 'course_code', header: 'Course' },
    { key: 'course_name', header: 'Course Name' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass[v as string]}`}>{String(v)}</span> },
    { key: 'method', header: 'Method', render: v => <span className={`pill ${methodPillClass[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openBulk}>Bulk Record</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Record Attendance</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Student</label>
          <select className="form-select" value={studentId} onChange={e => setStudentId(e.target.value)}>
            <option value="">All</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Course</label>
          <select className="form-select" value={courseId} onChange={e => setCourseId(e.target.value)}>
            <option value="">All</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Method</label>
          <select className="form-select" value={method} onChange={e => setMethod(e.target.value)}>
            <option value="">All</option>
            {ATTENDANCE_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">From</label>
          <input className="form-input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">To</label>
          <input className="form-input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
      </div>
      <DataTable data={data} columns={columns} keyExtractor={r => r.id} loading={loading} emptyMessage="No attendance records found" emptyAction={<button className="btn btn-primary" onClick={openCreate}>Record your first attendance</button>} />
      <div className="pagination">
        <span className="pagination-info">Showing {data.length} of {total}</span>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span style={{ padding: '8px 12px' }}>Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Attendance' : 'Record Attendance'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Student *</label><select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} disabled={!!editItem}><option value="">Select...</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Course *</label><select className="form-select" value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })} disabled={!!editItem}><option value="">Select...</option>{courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Status *</label><select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AttendanceStatus })}>{ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Method *</label><select className="form-select" value={form.method} onChange={e => setForm({ ...form, method: e.target.value as AttendanceMethod })} disabled={!!editItem}>{ATTENDANCE_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-row-full"><div className="form-group"><label className="form-label">Notes</label><textarea className="form-input form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {bulkModalOpen && (
        <div className="modal-overlay" onClick={() => setBulkModalOpen(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Bulk Attendance</h3>
              <button className="modal-close" onClick={() => setBulkModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Course *</label><select className="form-select" value={bulkCourse} onChange={e => setBulkCourse(e.target.value)}><option value="">Select...</option>{courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Method</label><select className="form-select" value={bulkMethod} onChange={e => setBulkMethod(e.target.value as AttendanceMethod)}>{ATTENDANCE_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="bulk-grid">
                {bulkRecords.map((r, i) => (
                  <div key={r.student_id} className="bulk-item">
                    <input type="checkbox" className="bulk-checkbox" checked={r.checked} onChange={e => { const arr = [...bulkRecords]; arr[i].checked = e.target.checked; setBulkRecords(arr); }} />
                    <span className="bulk-name">{r.student_name}</span>
                    <select className="form-select bulk-select" value={r.status} onChange={e => { const arr = [...bulkRecords]; arr[i].status = e.target.value as AttendanceStatus; setBulkRecords(arr); }}>{ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBulkModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit} disabled={saving}>{saving ? 'Saving...' : `Save ${bulkRecords.filter(r => r.checked).length} Records`}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default AttendancePage;