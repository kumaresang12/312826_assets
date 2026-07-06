import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_session_attendance, mark_attendance, bulk_mark_attendance, get_classes, get_users } from '../api-client';
import type { AttendanceResponse, MarkAttendanceRequest, BulkAttendanceRequest, AttendanceListParams, ClassResponse, UserResponse, SessionResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';

export default function AttendancePage() {
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [students, setStudents] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<UserResponse | null>(null);
  const [markForm, setMarkForm] = useState<MarkAttendanceRequest>({
    session_id: '',
    student_id: '',
    status: 'present'
  });
  const [bulkSelections, setBulkSelections] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadAttendance = async () => {
    if (!selectedSessionId) {
      setAttendanceRecords([]);
      return;
    }

    try {
      setLoading(true);
      const params: AttendanceListParams = {};
      if (statusFilters.length === 1) {
        params.status = statusFilters[0] as any;
      }
      const response = await get_session_attendance(selectedSessionId, params);
      setAttendanceRecords(response.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.items);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get_users({ role: 'student' });
      setStudents(response.items);
    } catch (err) {
      console.error('Failed to load students:', err);
    }
  };

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [selectedSessionId, statusFilters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRecord = await mark_attendance(markForm);
      setAttendanceRecords(prev => [...prev, newRecord]);
      setShowMarkModal(false);
      setSelectedStudent(null);
      setMarkForm({
        session_id: '',
        student_id: '',
        status: 'present'
      });
      setToast('Attendance marked successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleBulkAttendance = async () => {
    if (Object.keys(bulkSelections).length === 0) {
      setToast('Please select at least one student');
      return;
    }

    try {
      const request: BulkAttendanceRequest = {
        session_id: selectedSessionId,
        attendance_records: Object.entries(bulkSelections).map(([student_id, status]) => ({
          student_id,
          status: status as any
        }))
      };
      
      await bulk_mark_attendance(request);
      loadAttendance();
      setShowBulkModal(false);
      setBulkSelections({});
      setToast('Bulk attendance marked successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openMarkModal = (student: UserResponse) => {
    setSelectedStudent(student);
    setMarkForm({
      session_id: selectedSessionId,
      student_id: student.id,
      status: 'present'
    });
    setShowMarkModal(true);
  };

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    if (checked) {
      setStatusFilters(prev => [...prev, status]);
    } else {
      setStatusFilters(prev => prev.filter(s => s !== status));
    }
  };

  const getStatusBadge = (status: string) => (
    <span className={`status-badge status-${status}`}>
      {status}
    </span>
  );

  const filteredRecords = statusFilters.length === 0 
    ? attendanceRecords 
    : attendanceRecords.filter(record => statusFilters.includes(record.status));

  const columns: Column<AttendanceResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { key: 'method', header: 'Method' },
    { 
      key: 'marked_at', 
      header: 'Marked At',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            className="action-btn edit" 
            onClick={() => {
              const student = students.find(s => s.id === row.student_id);
              if (student) openMarkModal(student);
            }}
            title="Edit"
          >
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1>Attendance Management</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary" 
            onClick={() => setShowBulkModal(true)}
            disabled={!selectedSessionId}
          >
            Bulk Mark
          </button>
        </div>
      </div>

      <div className="card filters-card">
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Class</label>
              <select 
                className="form-select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                <option value="">Select Class</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Session</label>
              <select 
                className="form-select"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                disabled={!selectedClassId}
              >
                <option value="">Select Session</option>
                {sessions.map(session => (
                  <option key={session.id} value={session.id}>
                    {session.title} - {session.scheduled_date}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Status Filter</label>
              <div className="checkbox-group">
                {ATTENDANCE_STATUS_OPTIONS.map(status => (
                  <div key={status} className="checkbox-item">
                    <input
                      type="checkbox"
                      id={`status-${status}`}
                      checked={statusFilters.includes(status)}
                      onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                    />
                    <label htmlFor={`status-${status}`}>{status}</label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={filteredRecords}
          columns={columns}
          loading={loading}
          emptyMessage={selectedSessionId ? "No attendance records found" : "Please select a session to view attendance"}
        />
      </div>

      {showMarkModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowMarkModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button className="modal-close" onClick={() => setShowMarkModal(false)}>×</button>
            </div>
            <form onSubmit={handleMarkAttendance}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Student</label>
                  <input
                    className="form-input"
                    value={selectedStudent.full_name || `${selectedStudent.first_name} ${selectedStudent.last_name}`}
                    readOnly
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={markForm.status}
                    onChange={(e) => setMarkForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={markForm.notes || ''}
                    onChange={(e) => setMarkForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowMarkModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Mark Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Mark Attendance</h2>
              <button className="modal-close" onClick={() => setShowBulkModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {students.map(student => (
                  <div key={student.id} style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid var(--gray-200)'
                  }}>
                    <span>{student.full_name || `${student.first_name} ${student.last_name}`}</span>
                    <select
                      className="form-select"
                      style={{ width: '120px' }}
                      value={bulkSelections[student.id] || ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          setBulkSelections(prev => ({ ...prev, [student.id]: e.target.value }));
                        } else {
                          setBulkSelections(prev => {
                            const newSelections = { ...prev };
                            delete newSelections[student.id];
                            return newSelections;
                          });
                        }
                      }}
                    >
                      <option value="">-</option>
                      {ATTENDANCE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowBulkModal(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleBulkAttendance}>
                Mark Selected
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}