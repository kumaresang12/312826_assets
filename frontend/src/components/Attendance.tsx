import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  CheckCircle, 
  AlertTriangle,
  ChevronDown,
  Check,
  Clock,
  UserX,
  FileText,
  X
} from 'lucide-react';
import { 
  getClasses, 
  getAttendance, 
  markAttendance, 
  markAllAttendance 
} from '../api-client';
import type { 
  ClassWithStats, 
  AttendanceForDate, 
  AttendanceStatus,
  StudentWithAttendance
} from '../types';
import { AttendanceStatusLabels } from '../types';

const statusIcons: Record<AttendanceStatus, React.ReactNode> = {
  P: <Check size={16} />,
  A: <X size={16} />,
  L: <Clock size={16} />,
  E: <FileText size={16} />,
};

export default function Attendance() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  
  const [classes, setClasses] = useState<ClassWithStats[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassWithStats | null>(null);
  const [attendance, setAttendance] = useState<AttendanceForDate | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [noteModal, setNoteModal] = useState<{
    student: StudentWithAttendance;
    status: AttendanceStatus;
  } | null>(null);
  const [note, setNote] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (classId && classes.length > 0) {
      const cls = classes.find(c => c.id === classId);
      if (cls) {
        setSelectedClass(cls);
        loadAttendance(cls.id);
      }
    } else if (!classId && classes.length > 0) {
      // Auto-select first class
      const firstClass = classes[0];
      setSelectedClass(firstClass);
      navigate(`/attendance/${firstClass.id}`, { replace: true });
    }
  }, [classId, classes, navigate]);

  const loadClasses = async () => {
    try {
      const data = await getClasses();
      setClasses(data);
      if (data.length === 0) {
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
      setLoading(false);
    }
  };

  const loadAttendance = async (id: string) => {
    try {
      setLoading(true);
      const data = await getAttendance(id, today);
      setAttendance(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectClass = (cls: ClassWithStats) => {
    setSelectedClass(cls);
    setDropdownOpen(false);
    navigate(`/attendance/${cls.id}`);
  };

  const handleStatusClick = useCallback(async (
    student: StudentWithAttendance, 
    status: AttendanceStatus
  ) => {
    if (!selectedClass) return;

    // If clicking Late or Excused, show note modal
    if ((status === 'L' || status === 'E') && student.attendance_status !== status) {
      setNoteModal({ student, status });
      setNote(student.attendance_notes || '');
      return;
    }

    try {
      setSaving(student.id);
      await markAttendance(selectedClass.id, {
        student_id: student.id,
        status,
      }, today);

      // Update local state
      setAttendance(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          students: prev.students.map(s => 
            s.id === student.id 
              ? { ...s, attendance_status: status, attendance_notes: null }
              : s
          ),
          summary: {
            ...prev.summary,
            // Recalculate would be complex, just refresh
          }
        };
      });

      // Refresh to get accurate summary
      setTimeout(() => loadAttendance(selectedClass.id), 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSaving(null);
    }
  }, [selectedClass, today]);

  const handleSaveWithNote = async () => {
    if (!noteModal || !selectedClass) return;

    try {
      setSaving(noteModal.student.id);
      await markAttendance(selectedClass.id, {
        student_id: noteModal.student.id,
        status: noteModal.status,
        notes: note || null,
      }, today);

      // Update local state
      setAttendance(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          students: prev.students.map(s => 
            s.id === noteModal.student.id 
              ? { ...s, attendance_status: noteModal.status, attendance_notes: note || null }
              : s
          ),
        };
      });

      setNoteModal(null);
      setNote('');
      
      // Refresh to get accurate summary
      setTimeout(() => loadAttendance(selectedClass.id), 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSaving(null);
    }
  };

  const handleMarkAllPresent = async () => {
    if (!selectedClass) return;

    try {
      setLoading(true);
      await markAllAttendance(selectedClass.id, {
        date: today,
        status: 'P',
      });
      await loadAttendance(selectedClass.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all present');
      setLoading(false);
    }
  };

  const formatDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (classes.length === 0 && !loading) {
    return (
      <>
        <header className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Take Attendance</h1>
            <p className="page-subtitle">{formatDate()}</p>
          </div>
        </header>
        <div className="page-content">
          <div className="card">
            <div className="empty-state">
              <UserX className="empty-state-icon" />
              <h3 className="empty-state-title">No classes found</h3>
              <p className="empty-state-description">
                Create a class first to start taking attendance.
              </p>
              <Link to="/classes" className="btn btn-primary">
                Create Class
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Take Attendance</h1>
          <p className="page-subtitle">{formatDate()}</p>
        </div>
        <div className="page-header-right">
          {/* Class Selector */}
          <div className="class-selector">
            <button 
              className="class-selector-btn"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <span className="class-selector-text">
                {selectedClass?.name || 'Select Class'}
              </span>
              <ChevronDown size={16} />
            </button>
            {dropdownOpen && (
              <div className="dropdown-menu">
                {classes.map(cls => (
                  <button
                    key={cls.id}
                    className="dropdown-item"
                    onClick={() => handleSelectClass(cls)}
                  >
                    <span>{cls.name}</span>
                    {cls.id === selectedClass?.id && <Check size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {attendance && attendance.students.length > 0 && (
            <button 
              className="btn btn-success"
              onClick={handleMarkAllPresent}
              disabled={loading}
            >
              <CheckCircle size={16} />
              Mark All Present
            </button>
          )}
        </div>
      </header>

      <div className="page-content">
        {error && (
          <div className="alert alert-danger">
            <AlertTriangle size={20} />
            <div>{error}</div>
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <span className="loading-text">Loading attendance...</span>
          </div>
        ) : attendance ? (
          <div className="card">
            {/* Summary Header */}
            <div className="card-header">
              <div>
                <h2 className="card-title">{selectedClass?.name}</h2>
                {selectedClass?.subject && (
                  <p style={{ 
                    fontSize: 'var(--font-size-sm)', 
                    color: 'var(--text-secondary)',
                    marginTop: 'var(--spacing-1)'
                  }}>
                    {selectedClass.subject} • {selectedClass.schedule}
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: 'var(--spacing-4)', alignItems: 'center' }}>
                <span className="status-badge status-badge-P">
                  {attendance.summary.present} Present
                </span>
                <span className="status-badge status-badge-L">
                  {attendance.summary.late} Late
                </span>
                <span className="status-badge status-badge-E">
                  {attendance.summary.excused} Excused
                </span>
                <span className="status-badge status-badge-A">
                  {attendance.summary.absent} Absent
                </span>
                {attendance.summary.unmarked > 0 && (
                  <span className="status-badge status-badge-unmarked">
                    {attendance.summary.unmarked} Unmarked
                  </span>
                )}
              </div>
            </div>

            {/* Student List */}
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '40%' }}>Student</th>
                    <th style={{ width: '15%' }}>ID</th>
                    <th style={{ width: '30%' }}>Status</th>
                    <th style={{ width: '15%' }}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.students.map(student => (
                    <tr key={student.id}>
                      <td>
                        <Link 
                          to={`/students/${student.id}`}
                          style={{ 
                            fontWeight: 'var(--font-weight-medium)',
                            color: 'var(--color-primary-600)'
                          }}
                        >
                          {student.last_name}, {student.first_name}
                        </Link>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {student.student_id || '—'}
                      </td>
                      <td>
                        <div className="status-btn-group">
                          {(['P', 'A', 'L', 'E'] as AttendanceStatus[]).map(status => (
                            <button
                              key={status}
                              className={`status-btn status-btn-${status} ${
                                student.attendance_status === status ? 'active' : ''
                              }`}
                              onClick={() => handleStatusClick(student, status)}
                              disabled={saving === student.id}
                              title={AttendanceStatusLabels[status]}
                            >
                              {saving === student.id ? '...' : statusIcons[status]}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td>
                        {student.attendance_notes ? (
                          <span 
                            style={{ 
                              fontSize: 'var(--font-size-sm)',
                              color: 'var(--text-secondary)'
                            }}
                            title={student.attendance_notes}
                          >
                            {student.attendance_notes.length > 20 
                              ? `${student.attendance_notes.substring(0, 20)}...`
                              : student.attendance_notes
                            }
                          </span>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {attendance.students.length === 0 && (
              <div className="empty-state">
                <UserX className="empty-state-icon" />
                <h3 className="empty-state-title">No students in this class</h3>
                <p className="empty-state-description">
                  Add students to start taking attendance.
                </p>
                <Link to={`/classes/${selectedClass?.id}`} className="btn btn-primary">
                  Manage Students
                </Link>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Note Modal */}
      {noteModal && (
        <div className="modal-overlay" onClick={() => setNoteModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                Add Note - {AttendanceStatusLabels[noteModal.status]}
              </h3>
              <button className="modal-close" onClick={() => setNoteModal(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ 
                marginBottom: 'var(--spacing-4)',
                color: 'var(--text-secondary)'
              }}>
                Marking <strong>{noteModal.student.first_name} {noteModal.student.last_name}</strong> as {AttendanceStatusLabels[noteModal.status].toLowerCase()}
              </p>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Note (optional)</label>
                <textarea
                  className="form-textarea"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="e.g., Doctor appointment, Bus delay..."
                  maxLength={200}
                  rows={3}
                />
                <span className="form-hint">{note.length}/200 characters</span>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => setNoteModal(null)}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleSaveWithNote}
                disabled={saving === noteModal.student.id}
              >
                {saving === noteModal.student.id ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
