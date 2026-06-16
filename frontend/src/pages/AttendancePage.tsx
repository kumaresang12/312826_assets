import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_classes, list_enrollments, list_attendance, create_bulk_attendance, update_attendance, delete_attendance } from '../api-client';
import type { Class, Enrollment, Attendance, AttendanceUpdate, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState<Class[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>(searchParams.get('class_id') || '');
  const [selectedDate, setSelectedDate] = useState<string>(searchParams.get('date') || new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || '');
  const [tab, setTab] = useState<'take' | 'history'>('take');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [bulkStatuses, setBulkStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [bulkNotes, setBulkNotes] = useState<Record<string, string>>({});
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<Attendance | null>(null);
  const [editForm, setEditForm] = useState<AttendanceUpdate>({});
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await list_classes({ is_active: true, page_size: 100 });
        setClasses(res.items);
      } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
      finally { setLoading(false); }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    if (!selectedClass) { setEnrollments([]); return; }
    const loadEnrollments = async () => {
      try {
        const res = await list_enrollments({ class_id: selectedClass, status: 'Active', page_size: 100 });
        setEnrollments(res.items);
        const defaults: Record<string, AttendanceStatus> = {};
        res.items.forEach(e => { defaults[e.student_id] = 'Present'; });
        setBulkStatuses(defaults);
        setBulkNotes({});
      } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    };
    loadEnrollments();
  }, [selectedClass]);
  useEffect(() => {
    if (!selectedClass || !selectedDate) return;
    const loadExisting = async () => {
      try {
        const res = await list_attendance({ class_id: selectedClass, date: selectedDate, page_size: 100 });
        if (res.items.length > 0) {
          const statuses: Record<string, AttendanceStatus> = {};
          const notes: Record<string, string> = {};
          res.items.forEach(a => { statuses[a.student_id] = a.status; notes[a.student_id] = a.notes || ''; });
          setBulkStatuses(s => ({ ...s, ...statuses }));
          setBulkNotes(notes);
        }
      } catch (e) { console.error(e); }
    };
    loadExisting();
  }, [selectedClass, selectedDate]);
  const loadHistory = async () => {
    try {
      const params: { class_id?: string; status?: AttendanceStatus; page_size: number } = { page_size: 100 };
      if (selectedClass) params.class_id = selectedClass;
      if (statusFilter) params.status = statusFilter as AttendanceStatus;
      const res = await list_attendance(params);
      setAttendanceRecords(res.items);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  useEffect(() => { if (tab === 'history') loadHistory(); }, [tab, selectedClass, statusFilter]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const markAllPresent = () => {
    const s: Record<string, AttendanceStatus> = {};
    enrollments.forEach(e => { s[e.student_id] = 'Present'; });
    setBulkStatuses(s);
  };
  const handleSaveAttendance = async () => {
    if (!selectedClass || !selectedDate) return;
    setSubmitting(true);
    try {
      const records: BulkAttendanceRecord[] = enrollments.map(e => ({
        student_id: e.student_id,
        status: bulkStatuses[e.student_id] || 'Present',
        notes: bulkNotes[e.student_id] || null
      }));
      await create_bulk_attendance({ class_id: selectedClass, date: selectedDate, records });
      setToast({ message: 'Attendance saved successfully', type: 'success' });
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const openEditAttendance = (a: Attendance) => {
    setEditingAttendance(a);
    setEditForm({ status: a.status, notes: a.notes });
    setShowEditModal(true);
  };
  const handleUpdateAttendance = async () => {
    if (!editingAttendance) return;
    setSubmitting(true);
    try {
      await update_attendance(editingAttendance.id, editForm);
      setToast({ message: 'Attendance updated', type: 'success' });
      setShowEditModal(false);
      loadHistory();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const handleDeleteAttendance = async (aid: string) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await delete_attendance(aid);
      setToast({ message: 'Attendance deleted', type: 'success' });
      loadHistory();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const getStatusBadgeClass = (status: AttendanceStatus): string => {
    switch (status) {
      case 'Present': return 'badge-green';
      case 'Absent': return 'badge-red';
      case 'Late': return 'badge-yellow';
      case 'Leave': return 'badge-blue';
      default: return 'badge-gray';
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">Take and manage daily attendance</p>
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab === 'take' ? 'active' : ''}`} onClick={() => setTab('take')}>Take Attendance</button>
        <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>History</button>
      </div>
      {tab === 'take' && (
        <>
          <div className="filters-bar">
            <div className="filter-group">
              <label className="filter-label">Class</label>
              <select className="select" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
                <option value="">Select a class...</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.grade_level})</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date</label>
              <input type="date" className="input" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
            </div>
            {selectedClass && enrollments.length > 0 && (
              <>
                <button className="btn btn-secondary" onClick={markAllPresent} style={{ alignSelf: 'flex-end' }}>Mark All Present</button>
                <button className="btn btn-primary" onClick={handleSaveAttendance} disabled={submitting} style={{ alignSelf: 'flex-end' }}>
                  {submitting ? 'Saving...' : 'Save Attendance'}
                </button>
              </>
            )}
          </div>
          {!selectedClass ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <div className="empty-state-title">Select a class</div>
                <p className="empty-state-text">Choose a class to take attendance</p>
              </div>
            </div>
          ) : enrollments.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon">👥</div>
                <div className="empty-state-title">No active students</div>
                <p className="empty-state-text">This class has no active enrolled students</p>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="attendance-grid">
                {enrollments.map(e => (
                  <div key={e.student_id} className="attendance-row">
                    <div className="student-info">
                      <div className="student-avatar">{e.student_name.charAt(0)}</div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{e.student_name}</div>
                      </div>
                    </div>
                    <select className="status-select" value={bulkStatuses[e.student_id] || 'Present'} onChange={ev => setBulkStatuses(s => ({ ...s, [e.student_id]: ev.target.value as AttendanceStatus }))}>
                      {ATTENDANCE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                    <input type="text" className="input" placeholder="Notes (optional)" value={bulkNotes[e.student_id] || ''} onChange={ev => setBulkNotes(n => ({ ...n, [e.student_id]: ev.target.value }))} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {tab === 'history' && (
        <>
          <div className="filters-bar">
            <div className="filter-group">
              <label className="filter-label">Class</label>
              <select className="select" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
                <option value="">All Classes</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.grade_level})</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                {ATTENDANCE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
          {attendanceRecords.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <div className="empty-state-title">No attendance records</div>
                <p className="empty-state-text">Take attendance to see records here</p>
              </div>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceRecords.map(a => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 500 }}>{a.student_name}</td>
                      <td>{a.class_name}</td>
                      <td>{a.date}</td>
                      <td><span className={`badge ${getStatusBadgeClass(a.status)}`}>{a.status}</span></td>
                      <td>{a.notes || '—'}</td>
                      <td>
                        <div className="actions">
                          <button className="action-btn" onClick={() => openEditAttendance(a)}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button className="action-btn danger" onClick={() => handleDeleteAttendance(a.id)}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {showEditModal && editingAttendance && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-field" style={{ marginBottom: '16px' }}>
                <div className="detail-label">Student</div>
                <div className="detail-value">{editingAttendance.student_name}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as AttendanceStatus }))}>
                  {ATTENDANCE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={3} value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateAttendance} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}