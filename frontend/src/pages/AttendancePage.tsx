import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_classes, get_class_roster, bulk_record_attendance } from '../api-client';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import type { ClassResponse, RosterStudentResponse, AttendanceBulkCreateRequest, AttendanceStatus } from '../types';
export default function AttendancePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [selectedClassId, setSelectedClassId] = useState(searchParams.get('class_id') || '');
  const [date, setDate] = useState(searchParams.get('date') || new Date().toISOString().split('T')[0]);
  const [roster, setRoster] = useState<RosterStudentResponse[]>([]);
  const [attendanceData, setAttendanceData] = useState<{ [student_id: string]: { status: AttendanceStatus; notes: string } }>({});
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const response = await get_classes({ page_size: 100 });
        setClasses(response.items);
      } catch (e) {
        setToast((e as Error).message);
        setTimeout(() => setToast(null), 5000);
      }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    if (!selectedClassId) {
      setRoster([]);
      return;
    }
    const loadRoster = async () => {
      setLoading(true);
      try {
        const response = await get_class_roster(selectedClassId);
        setRoster(response.students);
        const initial: { [key: string]: { status: AttendanceStatus; notes: string } } = {};
        response.students.forEach(s => {
          initial[s.student_id] = { status: 'present', notes: '' };
        });
        setAttendanceData(initial);
      } catch (e) {
        setToast((e as Error).message);
        setTimeout(() => setToast(null), 5000);
      } finally {
        setLoading(false);
      }
    };
    loadRoster();
  }, [selectedClassId]);
  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const classId = e.target.value;
    setSelectedClassId(classId);
    setSearchParams({ class_id: classId, date });
  };
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    setDate(newDate);
    if (selectedClassId) {
      setSearchParams({ class_id: selectedClassId, date: newDate });
    }
  };
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceData({ ...attendanceData, [studentId]: { ...attendanceData[studentId], status } });
  };
  const handleNotesChange = (studentId: string, notes: string) => {
    setAttendanceData({ ...attendanceData, [studentId]: { ...attendanceData[studentId], notes } });
  };
  const handleMarkAllPresent = () => {
    const updated = { ...attendanceData };
    Object.keys(updated).forEach(id => {
      updated[id] = { ...updated[id], status: 'present' };
    });
    setAttendanceData(updated);
  };
  const handleBulkRecord = async () => {
    if (!selectedClassId) {
      setToast('Please select a class');
      setTimeout(() => setToast(null), 3000);
      return;
    }
    if (!date) {
      setToast('Please select a date');
      setTimeout(() => setToast(null), 3000);
      return;
    }
    setRecording(true);
    try {
      const records = Object.entries(attendanceData).map(([student_id, data]) => ({
        student_id,
        status: data.status,
        notes: data.notes || null
      }));
      const request: AttendanceBulkCreateRequest = {
        class_id: selectedClassId,
        date,
        records
      };
      const response = await bulk_record_attendance(request);
      setToast(`${response.recorded_count} attendance records saved`);
      setTimeout(() => setToast(null), 3000);
      const resetData: { [key: string]: { status: AttendanceStatus; notes: string } } = {};
      roster.forEach(s => {
        resetData[s.student_id] = { status: 'present', notes: '' };
      });
      setAttendanceData(resetData);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    } finally {
      setRecording(false);
    }
  };
  return (
    <div>
      <h1 className="page-title">Record Attendance</h1>
      <div className="filters" style={{ marginBottom: 'var(--spacing-xl)' }}>
        <div className="filter-group">
          <label>Class *</label>
          <select value={selectedClassId} onChange={handleClassChange} required>
            <option value="">Select a class</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>
                {cls.class_code} - {cls.class_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Date *</label>
          <input type="date" value={date} onChange={handleDateChange} required />
        </div>
      </div>
      {selectedClassId && roster.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Attendance Roster</h2>
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
              <button onClick={handleMarkAllPresent} className="secondary">Mark All Present</button>
              <button onClick={handleBulkRecord} disabled={recording}>
                {recording ? 'Recording...' : 'Bulk Record'}
              </button>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Student ID</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((student) => (
                <tr key={student.student_id}>
                  <td>{student.student_name}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{student.student_id}</td>
                  <td>
                    <select
                      value={attendanceData[student.student_id]?.status || 'present'}
                      onChange={(e) => handleStatusChange(student.student_id, e.target.value as AttendanceStatus)}
                      style={{ width: '150px' }}
                    >
                      {ATTENDANCE_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="text"
                      value={attendanceData[student.student_id]?.notes || ''}
                      onChange={(e) => handleNotesChange(student.student_id, e.target.value)}
                      placeholder="Optional notes"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedClassId && roster.length === 0 && !loading && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">No students enrolled</div>
            <p>This class has no enrolled students yet.</p>
          </div>
        </div>
      )}
      {!selectedClassId && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">Select a class to begin</div>
            <p>Choose a class from the dropdown above to record attendance.</p>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}