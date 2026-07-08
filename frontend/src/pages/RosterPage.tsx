import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_class_roster, update_attendance_record, create_attendance_record } from '../api-client';
import type { ClassRosterResponse, AttendanceStatus } from '../types';

export default function RosterPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [roster, setRoster] = useState<ClassRosterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingAttendance, setUpdatingAttendance] = useState<string | null>(null);

  const loadRoster = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const response = await get_class_roster(id, selectedDate);
      setRoster(response);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoster();
  }, [id, selectedDate]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleStatusChange = async (studentId: string, status: AttendanceStatus) => {
    if (!roster) return;
    
    setUpdatingAttendance(studentId);
    try {
      const attendanceData = {
        student_id: studentId,
        class_id: roster.class.id,
        date: selectedDate,
        status: status,
        check_in_time: status === 'present' || status === 'late' ? new Date().toISOString() : undefined
      };

      const existingStudent = roster.students.find(s => s.student.id === studentId);
      if (existingStudent?.attendance_status) {
        // Update existing record - we'd need the attendance record ID for this
        // For now, we'll create a new record
        await create_attendance_record(attendanceData);
      } else {
        await create_attendance_record(attendanceData);
      }
      
      setToast('Attendance updated successfully');
      loadRoster(); // Reload to get updated data
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUpdatingAttendance(null);
    }
  };

  const handleMarkAllPresent = async () => {
    if (!roster) return;
    
    try {
      const promises = roster.students.map(({ student }) => 
        create_attendance_record({
          student_id: student.id,
          class_id: roster.class.id,
          date: selectedDate,
          status: 'present',
          check_in_time: new Date().toISOString()
        })
      );
      
      await Promise.all(promises);
      setToast('All students marked present');
      loadRoster();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  if (!roster && !loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Class Not Found</h1>
          <button onClick={() => navigate('/classes')} className="btn btn-secondary">
            Back to Classes
          </button>
        </div>
      </div>
    );
  }

  const columns: Column<ClassRosterResponse['students'][0]>[] = [
    {
      key: 'student',
      header: 'Student ID',
      render: (student) => student && typeof student === 'object' ? student.student_id : ''
    },
    {
      key: 'student',
      header: 'Name',
      render: (student) => student && typeof student === 'object' ? `${student.first_name} ${student.last_name}` : ''
    },
    {
      key: 'student',
      header: 'Email',
      render: (student) => student && typeof student === 'object' ? student.email : ''
    },
    {
      key: 'attendance_status',
      header: 'Attendance',
      render: (status, row) => (
        <select
          className="select"
          value={(status || 'absent') as string}
          onChange={(e) => handleStatusChange(row.student.id, e.target.value as AttendanceStatus)}
          disabled={updatingAttendance === row.student.id}
        >
          <option value="present">Present</option>
          <option value="late">Late</option>
          <option value="absent">Absent</option>
          <option value="excused">Excused</option>
        </select>
      )
    },
    {
      key: 'check_in_time',
      header: 'Check-in Time',
      render: (time) => time && typeof time === 'string' ? new Date(time).toLocaleTimeString() : '-'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {roster?.class.name || 'Class Roster'}
          </h1>
          {roster && (
            <p style={{ color: 'var(--gray-600)', marginTop: '0.5rem' }}>
              Teacher: {roster.class.teacher_name} • Room: {roster.class.room}
            </p>
          )}
        </div>
        <button onClick={() => navigate('/classes')} className="btn btn-secondary">
          Back to Classes
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="label">Date</label>
              <input
                type="date"
                className="input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <button onClick={handleMarkAllPresent} className="btn btn-primary">
              Mark All Present
            </button>
          </div>
        </div>
        <div className="card-body">
          <DataTable
            data={roster?.students || []}
            columns={columns}
            loading={loading}
            emptyMessage="No students enrolled in this class"
          />
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}