import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class_students, mark_attendance_bulk } from '../api-client';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import type { StudentResponse, BulkAttendanceRequest } from '../types';

export default function MarkPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<Record<string, { status: 'present' | 'absent' | 'late' | 'excused'; notes: string }>>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const loadStudents = async () => {
      try {
        setLoading(true);
        const data = await get_class_students(id, 'active');
        setStudents(data);
        
        // Initialize all students as present
        const initialRecords: typeof records = {};
        data.forEach(student => {
          initialRecords[student.id] = { status: 'present', notes: '' };
        });
        setRecords(initialRecords);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStudents();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateRecord = (studentId: string, field: 'status' | 'notes', value: string) => {
    setRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
  };

  const setAllPresent = () => {
    const updatedRecords = { ...records };
    Object.keys(updatedRecords).forEach(studentId => {
      updatedRecords[studentId].status = 'present';
    });
    setRecords(updatedRecords);
  };

  const handleSave = async () => {
    if (!id) return;
    try {
      setSaving(true);
      const bulkRequest: BulkAttendanceRequest = {
        class_id: id,
        attendance_date: attendanceDate,
        records: Object.entries(records).map(([studentId, record]) => ({
          student_id: studentId,
          status: record.status,
          notes: record.notes || undefined
        }))
      };
      
      await mark_attendance_bulk(bulkRequest);
      setToast('Attendance marked successfully');
      setTimeout(() => navigate('/attendance'), 1500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Error</h1>
        <p className="page-subtitle">{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Record student attendance for the selected class.</p>
      </div>

      <div className="card">
        <div className="card-header" style={{ alignItems: 'start' }}>
          <div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Attendance Date</label>
              <input
                type="date"
                className="form-input"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                style={{ width: 'auto' }}
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={setAllPresent} className="btn btn-secondary">
              Select All Present
            </button>
            <button 
              onClick={() => navigate('/attendance')} 
              className="btn btn-secondary"
            >
              Back to Classes
            </button>
          </div>
        </div>

        {students.length > 0 ? (
          <table className="table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td>{student.student_id}</td>
                  <td>{student.first_name} {student.last_name}</td>
                  <td>
                    <select
                      className="form-input"
                      value={records[student.id]?.status || 'present'}
                      onChange={(e) => updateRecord(student.id, 'status', e.target.value)}
                      style={{ minWidth: '120px' }}
                    >
                      {ATTENDANCE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="text"
                      className="form-input"
                      value={records[student.id]?.notes || ''}
                      onChange={(e) => updateRecord(student.id, 'notes', e.target.value)}
                      placeholder="Optional notes"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No active students found in this class.</p>
          </div>
        )}

        <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
          <button 
            onClick={handleSave} 
            className="btn btn-primary"
            disabled={saving || students.length === 0}
          >
            {saving ? 'Saving Attendance...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}