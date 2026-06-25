import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_classes, get_class_roster, check_in_student, check_out_student, mark_absent } from '../api-client';
import type { ClassResponse, ClassRosterResponse, RosterStudentResponse, AbsentStatus } from '../types';
import { ABSENT_STATUS_OPTIONS } from '../types';
function RosterPage() {
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [roster, setRoster] = useState<ClassRosterResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [classId, setClassId] = useState(searchParams.get('class_id') || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showAbsentModal, setShowAbsentModal] = useState(false);
  const [absentStudent, setAbsentStudent] = useState<RosterStudentResponse | null>(null);
  const [absentForm, setAbsentForm] = useState<{ status: AbsentStatus; reason: string }>({ status: 'absent', reason: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await list_classes({ status: 'active', page_size: 100 });
        setClasses(res.items);
      } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    if (classId) loadRoster();
  }, [classId, date]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadRoster = async () => {
    if (!classId) return;
    setLoading(true);
    try {
      const res = await get_class_roster(classId, date);
      setRoster(res);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleCheckIn = async (student: RosterStudentResponse) => {
    setActionLoading(student.student_id);
    try {
      await check_in_student({ student_id: student.student_id, class_id: classId });
      setToast({ message: `${student.first_name} checked in`, type: 'success' });
      loadRoster();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const handleCheckOut = async (student: RosterStudentResponse) => {
    setActionLoading(student.student_id);
    try {
      await check_out_student({ student_id: student.student_id, class_id: classId });
      setToast({ message: `${student.first_name} checked out`, type: 'success' });
      loadRoster();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const openAbsentModal = (student: RosterStudentResponse) => {
    setAbsentStudent(student);
    setAbsentForm({ status: 'absent', reason: '' });
    setShowAbsentModal(true);
  };
  const handleMarkAbsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!absentStudent) return;
    setActionLoading(absentStudent.student_id);
    try {
      await mark_absent({
        student_id: absentStudent.student_id,
        class_id: classId,
        date: date,
        status: absentForm.status,
        reason: absentForm.reason || undefined
      });
      setToast({ message: `${absentStudent.first_name} marked as ${absentForm.status}`, type: 'success' });
      setShowAbsentModal(false);
      loadRoster();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const canCheckIn = (student: RosterStudentResponse) => student.attendance_status === 'not_marked';
  const canCheckOut = (student: RosterStudentResponse) => (student.attendance_status === 'present' || student.attendance_status === 'late') && !student.check_out_time;
  const canMarkAbsent = (student: RosterStudentResponse) => student.attendance_status === 'not_marked';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Class Roster</h1>
        <button className="btn btn-secondary" onClick={loadRoster} disabled={!classId || loading}>
          🔄 Refresh
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={classId}
            onChange={e => setClassId(e.target.value)}
          >
            <option value="">Select a class...</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.class_code})</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input
            type="date"
            className="input"
            value={date}
            onChange={e => setDate(e.target.value)}
          />
        </div>
      </div>
      {!classId ? (
        <div className="card"><div className="empty-state">Select a class to view roster</div></div>
      ) : loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : roster ? (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{roster.summary.total_students}</div>
              <div className="stat-label">Total</div>
            </div>
            <div className="stat-card success">
              <div className="stat-value">{roster.summary.present}</div>
              <div className="stat-label">Present</div>
            </div>
            <div className="stat-card danger">
              <div className="stat-value">{roster.summary.absent}</div>
              <div className="stat-label">Absent</div>
            </div>
            <div className="stat-card warning">
              <div className="stat-value">{roster.summary.late}</div>
              <div className="stat-label">Late</div>
            </div>
            <div className="stat-card info">
              <div className="stat-value">{roster.summary.excused}</div>
              <div className="stat-label">Excused</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{roster.summary.not_marked}</div>
              <div className="stat-label">Not Marked</div>
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{roster.class_name} - {new Date(roster.date).toLocaleDateString()}</h3>
            </div>
            {roster.students.length === 0 ? (
              <div className="empty-state">No students enrolled in this class</div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Student #</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roster.students.map(student => (
                      <tr key={student.student_id}>
                        <td>{student.student_number}</td>
                        <td>{student.first_name} {student.last_name}</td>
                        <td><span className={`pill pill-${student.attendance_status}`}>{student.attendance_status.replace('_', ' ')}</span></td>
                        <td>{formatTime(student.check_in_time)}</td>
                        <td>{formatTime(student.check_out_time)}</td>
                        <td>
                          <div className="roster-actions">
                            {canCheckIn(student) && (
                              <button
                                className="btn btn-sm btn-success"
                                onClick={() => handleCheckIn(student)}
                                disabled={actionLoading === student.student_id}
                              >
                                {actionLoading === student.student_id ? '...' : 'Check In'}
                              </button>
                            )}
                            {canCheckOut(student) && (
                              <button
                                className="btn btn-sm btn-secondary"
                                onClick={() => handleCheckOut(student)}
                                disabled={actionLoading === student.student_id}
                              >
                                {actionLoading === student.student_id ? '...' : 'Check Out'}
                              </button>
                            )}
                            {canMarkAbsent(student) && (
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => openAbsentModal(student)}
                                disabled={actionLoading === student.student_id}
                              >
                                Absent
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
      {showAbsentModal && absentStudent && (
        <div className="modal-overlay" onClick={() => setShowAbsentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Mark {absentStudent.first_name} {absentStudent.last_name} as Absent</h3>
              <button className="icon-btn" onClick={() => setShowAbsentModal(false)}>✕</button>
            </div>
            <form onSubmit={handleMarkAbsent}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={absentForm.status}
                    onChange={e => setAbsentForm({ ...absentForm, status: e.target.value as AbsentStatus })}
                  >
                    {ABSENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason (optional)</label>
                  <textarea
                    className="form-textarea"
                    value={absentForm.reason}
                    onChange={e => setAbsentForm({ ...absentForm, reason: e.target.value })}
                    placeholder="Enter reason..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAbsentModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={actionLoading !== null}>
                  {actionLoading ? 'Saving...' : 'Mark Absent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default RosterPage;