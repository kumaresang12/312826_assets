import { useState, useEffect } from 'react';
import { list_attendance_records, update_attendance_record, delete_attendance_record, list_classes, list_class_students, create_bulk_attendance } from '../api-client';
import type { AttendanceResponse, AttendanceListParams, AttendanceUpdateRequest, ClassResponse, StudentResponse, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS, REASON_CODE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceResponse | null>(null);
  const [editForm, setEditForm] = useState<AttendanceUpdateRequest>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [classStudents, setClassStudents] = useState<StudentResponse[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadClasses();
  }, []);
  useEffect(() => {
    loadAttendance();
  }, [filters, page]);
  const loadAttendance = async () => {
    setLoading(true);
    try {
      const res = await list_attendance_records({ ...filters, page });
      setAttendance(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadClasses = async () => {
    try {
      const res = await list_classes({ page_size: 100 });
      setClasses(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadClassStudents = async (classId: string) => {
    try {
      const res = await list_class_students(classId);
      setClassStudents(res.items);
      const initial: Record<string, AttendanceStatus> = {};
      res.items.forEach(s => { initial[s.id] = 'present'; });
      setAttendanceRecords(initial);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingRecord) return;
    try {
      await update_attendance_record(editingRecord.id, editForm);
      setEditingRecord(null);
      setModalOpen(false);
      setToast('Record updated');
      loadAttendance();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (record: AttendanceResponse) => {
    if (!window.confirm(`Delete attendance record for ${record.student_name}?`)) return;
    try {
      await delete_attendance_record(record.id);
      setToast('Record deleted');
      loadAttendance();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (record: AttendanceResponse) => {
    setEditingRecord(record);
    setEditForm({ status: record.status, reason_code: record.reason_code, notes: record.notes });
    setModalOpen(true);
  };
  const openMarkAttendance = () => {
    setSelectedClassId('');
    setSelectedDate(new Date().toISOString().split('T')[0]);
    setClassStudents([]);
    setAttendanceRecords({});
    setMarkModalOpen(true);
  };
  const handleClassChange = (classId: string) => {
    setSelectedClassId(classId);
    if (classId) {
      loadClassStudents(classId);
    } else {
      setClassStudents([]);
      setAttendanceRecords({});
    }
  };
  const toggleStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(prev => ({ ...prev, [studentId]: status }));
  };
  const handleSaveBulkAttendance = async () => {
    if (!selectedClassId || !selectedDate) return;
    setSaving(true);
    try {
      const records: BulkAttendanceRecord[] = Object.entries(attendanceRecords).map(([student_id, status]) => ({
        student_id,
        status,
      }));
      await create_bulk_attendance({ class_id: selectedClassId, date: selectedDate, records });
      setMarkModalOpen(false);
      setToast('Attendance marked successfully');
      loadAttendance();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_number', header: 'Student #' },
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: (v) => {
      const statusColors: Record<string, string> = { present: 'pill-green', absent: 'pill-red', late: 'pill-yellow', excused: 'pill-blue' };
      return <span className={`pill ${statusColors[v as string] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'reason_code', header: 'Reason', render: (v) => v || '-' },
    { key: 'notes', header: 'Notes', render: (v) => v || '-' },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <button className="btn btn-primary" onClick={openMarkAttendance}>+ Mark Attendance</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select value={filters.class_id || ''} onChange={e => { setFilters(f => ({ ...f, class_id: e.target.value || undefined })); setPage(1); }}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" value={filters.date || ''} onChange={e => { setFilters(f => ({ ...f, date: e.target.value || undefined })); setPage(1); }} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as AttendanceListParams['status'] || undefined })); setPage(1); }}>
            <option value="">All Statuses</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable<AttendanceResponse> data={attendance} columns={columns} actions={(record) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(record)} title="Edit">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                </button>
                <button className="icon-btn danger" onClick={() => handleDelete(record)} title="Delete">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && editingRecord && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Attendance</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>{editingRecord.student_name} - {editingRecord.date}</p>
            <div className="form-group">
              <label>Status</label>
              <select value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as AttendanceStatus }))}>
                {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Reason Code</label>
              <select value={editForm.reason_code || ''} onChange={e => setEditForm(f => ({ ...f, reason_code: e.target.value as AttendanceUpdateRequest['reason_code'] || null }))}>
                <option value="">None</option>
                {REASON_CODE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea rows={2} value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {markModalOpen && (
        <div className="modal-overlay" onClick={() => setMarkModalOpen(false)}>
          <div className="modal" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button className="modal-close" onClick={() => setMarkModalOpen(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Class *</label>
                <select value={selectedClassId} onChange={e => handleClassChange(e.target.value)}>
                  <option value="">Select Class</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Date *</label>
                <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
              </div>
            </div>
            {classStudents.length > 0 && (
              <div className="attendance-grid">
                {classStudents.map(student => (
                  <div key={student.id} className="attendance-row">
                    <span className="attendance-student">{student.first_name} {student.last_name}</span>
                    <div className="status-toggles">
                      {(['present', 'absent', 'late', 'excused'] as AttendanceStatus[]).map(status => (
                        <button key={status} className={`status-toggle ${attendanceRecords[student.id] === status ? `active-${status}` : ''}`} onClick={() => toggleStatus(student.id, status)}>
                          {status[0].toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {classStudents.length === 0 && selectedClassId && (
              <div className="empty-state">No students in this class</div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setMarkModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveBulkAttendance} disabled={saving || !selectedClassId || classStudents.length === 0}>
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}