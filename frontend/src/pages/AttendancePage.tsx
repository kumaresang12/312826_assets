import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { list_classes, get_class_roster, list_attendance, bulk_create_attendance, update_attendance, delete_attendance } from '../api-client';
import type { Class, EnrollmentWithStudent, Attendance, AttendanceUpdate, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState(searchParams.get('class_id') || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [roster, setRoster] = useState<EnrollmentWithStudent[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceStatus>>({});
  const [historyRecords, setHistoryRecords] = useState<Attendance[]>([]);
  const [tab, setTab] = useState<'mark' | 'history'>('mark');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modal, setModal] = useState<'edit' | null>(null);
  const [editRecord, setEditRecord] = useState<Attendance | null>(null);
  const [editForm, setEditForm] = useState<AttendanceUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const loadClasses = async () => {
      try { const res = await list_classes({ page_size: 100 }); setClasses(res.items); }
      catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    if (!selectedClassId) { setRoster([]); return; }
    const loadRoster = async () => {
      setLoading(true);
      try {
        const [r, a] = await Promise.all([get_class_roster(selectedClassId), list_attendance({ class_id: selectedClassId, date, page_size: 100 })]);
        setRoster(r);
        const existing: Record<string, AttendanceStatus> = {};
        a.items.forEach(rec => { existing[rec.student_id] = rec.status; });
        const initial: Record<string, AttendanceStatus> = {};
        r.forEach(s => { initial[s.student_id] = existing[s.student_id] || 'Present'; });
        setAttendanceRecords(initial);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    loadRoster();
  }, [selectedClassId, date]);
  useEffect(() => {
    if (!selectedClassId || tab !== 'history') return;
    const loadHistory = async () => {
      setLoading(true);
      try { const res = await list_attendance({ class_id: selectedClassId, page_size: 100 }); setHistoryRecords(res.items); }
      catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    loadHistory();
  }, [selectedClassId, tab]);
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(prev => ({ ...prev, [studentId]: status }));
  };
  const handleMarkAllPresent = () => {
    const updated: Record<string, AttendanceStatus> = {};
    roster.forEach(s => { updated[s.student_id] = 'Present'; });
    setAttendanceRecords(updated);
  };
  const handleSubmit = async () => {
    if (!selectedClassId) return;
    setSubmitting(true);
    try {
      const records: BulkAttendanceRecord[] = roster.map(s => ({ student_id: s.student_id, status: attendanceRecords[s.student_id] || 'Present' }));
      await bulk_create_attendance({ class_id: selectedClassId, date, records });
      showToast('Attendance submitted successfully', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const openEditModal = (rec: Attendance) => { setEditRecord(rec); setEditForm({ status: rec.status, notes: rec.notes }); setModal('edit'); };
  const handleUpdateAttendance = async () => {
    if (!editRecord) return;
    setSubmitting(true);
    try { await update_attendance(editRecord.id, editForm); showToast('Attendance updated', 'success'); setModal(null); setTab('history'); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDeleteAttendance = async (rec: Attendance) => {
    if (!window.confirm(`Delete attendance record for ${rec.student_name}?`)) return;
    try { await delete_attendance(rec.id); showToast('Record deleted', 'success'); setHistoryRecords(h => h.filter(r => r.id !== rec.id)); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const statusPill = (status: AttendanceStatus) => {
    const map: Record<string, string> = { Present: 'pill-green', Absent: 'pill-red', Late: 'pill-yellow', Leave: 'pill-blue' };
    return <span className={`pill ${map[status]}`}>{status}</span>;
  };
  const historyColumns: Column<Attendance>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'date', header: 'Date' },
    { key: 'status', header: 'Status', render: (v) => statusPill(v as AttendanceStatus) },
    { key: 'notes', header: 'Notes', render: (v) => v || '-' },
    { key: 'marked_by', header: 'Marked By', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn-icon" onClick={() => handleDeleteAttendance(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Attendance</h1><p className="page-subtitle">Mark and manage student attendance</p></div>
      </div>
      <div className="filter-bar">
        <div className="filter-group"><label className="filter-label">Class</label><select className="input" value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}><option value="">Select class...</option>{classes.filter(c => c.is_active).map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}</select></div>
        {tab === 'mark' && <div className="filter-group"><label className="filter-label">Date</label><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>}
      </div>
      {selectedClassId && (
        <div className="tabs">
          <button className={`tab ${tab === 'mark' ? 'active' : ''}`} onClick={() => setTab('mark')}>Mark Attendance</button>
          <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>History</button>
        </div>
      )}
      {!selectedClassId ? (
        <div className="card"><div className="empty-state"><div className="empty-state-icon">📋</div><div className="empty-state-text">Select a class to mark attendance</div></div></div>
      ) : loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : tab === 'mark' ? (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Mark Attendance for {date}</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary btn-sm" onClick={handleMarkAllPresent}>✓ Mark All Present</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || roster.length === 0}>{submitting ? 'Submitting...' : 'Submit Attendance'}</button>
            </div>
          </div>
          {roster.length === 0 ? <div className="empty-state"><div className="empty-state-text">No students enrolled in this class</div></div> : (
            <div className="card-body">
              <div className="attendance-grid">
                {roster.map(s => (
                  <div key={s.student_id} className="attendance-row">
                    <div><div className="attendance-student">{s.student_name}</div><div className="attendance-student-id">{s.student_code}</div></div>
                    <select className="input" value={attendanceRecords[s.student_id] || 'Present'} onChange={(e) => handleStatusChange(s.student_id, e.target.value as AttendanceStatus)}>{ATTENDANCE_STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}</select>
                    <div style={{ textAlign: 'right' }}>{statusPill(attendanceRecords[s.student_id] || 'Present')}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card">
          {historyRecords.length === 0 ? <div className="empty-state"><div className="empty-state-text">No attendance records found</div></div> : <DataTable data={historyRecords} columns={historyColumns} keyField="id" />}
        </div>
      )}
      {modal === 'edit' && editRecord && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Attendance</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Student</label><input className="form-input" value={editRecord.student_name} disabled /></div>
              <div className="form-group"><label className="form-label">Date</label><input className="form-input" value={editRecord.date} disabled /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status || ''} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value as AttendanceStatus }))}>{ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={editForm.notes || ''} onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateAttendance} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}