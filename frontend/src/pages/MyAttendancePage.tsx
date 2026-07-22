import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, CheckCircle, XCircle, Clock } from 'lucide-react';
import { getAttendanceHistory } from '../api-client';
import { Attendance, StudentReport } from '../types';

export default function MyAttendancePage() {
  const { user } = useAuth();
  const [report, setReport] = useState<StudentReport | null>(null);
  const [, setAttendanceHistory] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // For students, load their own report
      // For parents, would load child's report
      const historyData = await getAttendanceHistory({});
      setAttendanceHistory(historyData);

      // Mock report data
      setReport({
        student_id: user?.id || '',
        student_name: user?.name || '',
        class_name: 'Class 10 - A',
        total_days: 48,
        present_days: 45,
        absent_days: 2,
        late_days: 1,
        leave_days: 0,
        attendance_percentage: 93.75,
        subject_wise: [
          { subject: 'Mathematics', percentage: 95.0 },
          { subject: 'Science', percentage: 92.0 },
          { subject: 'English', percentage: 94.0 },
          { subject: 'History', percentage: 91.0 },
        ],
      });
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay();
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear);
    const days = [];
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Empty cells for days before the first day
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      // Mock status - in real app, would check attendance records
      const isWeekend = new Date(selectedYear, selectedMonth, day).getDay() === 0 || new Date(selectedYear, selectedMonth, day).getDay() === 6;
      let status = 'present';
      if (isWeekend) status = 'weekend';
      else if (day === 5 || day === 15) status = 'absent';
      else if (day === 8) status = 'late';

      days.push(
        <div
          key={day}
          className={`calendar-day ${status}`}
          title={status === 'weekend' ? 'Weekend' : status.charAt(0).toUpperCase() + status.slice(1)}
        >
          <span className="calendar-day-number">{day}</span>
        </div>
      );
    }

    return (
      <div className="calendar-grid">
        {weekDays.map((day) => (
          <div key={day} className="calendar-header-day">
            {day}
          </div>
        ))}
        {days}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Attendance</h1>
        <p className="page-subtitle">View your attendance records and statistics</p>
      </div>

      {/* Stats Cards */}
      {report && (
        <div className="metrics-grid" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="metric-card">
            <div className="metric-icon metric-icon-success">
              <CheckCircle size={24} />
            </div>
            <div className="metric-content">
              <div className="metric-value">{report.attendance_percentage}%</div>
              <div className="metric-label">Overall Attendance</div>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon metric-icon-primary">
              <Calendar size={24} />
            </div>
            <div className="metric-content">
              <div className="metric-value">{report.present_days}</div>
              <div className="metric-label">Days Present</div>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon metric-icon-danger">
              <XCircle size={24} />
            </div>
            <div className="metric-content">
              <div className="metric-value">{report.absent_days}</div>
              <div className="metric-label">Days Absent</div>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon metric-icon-warning">
              <Clock size={24} />
            </div>
            <div className="metric-content">
              <div className="metric-value">{report.late_days}</div>
              <div className="metric-label">Days Late</div>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: 'var(--space-6)' }}>
        {/* Calendar */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Calendar</h3>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <select
                className="form-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                style={{ width: 'auto' }}
              >
                {months.map((month, index) => (
                  <option key={month} value={index}>
                    {month}
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                style={{ width: 'auto' }}
              >
                <option value={2024}>2024</option>
                <option value={2023}>2023</option>
              </select>
            </div>
          </div>
          <div className="card-body">
            {renderCalendar()}

            <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-4)', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--color-success-100)', borderRadius: 'var(--radius-sm)' }}></div>
                <span style={{ fontSize: 'var(--font-size-xs)' }}>Present</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--color-error-100)', borderRadius: 'var(--radius-sm)' }}></div>
                <span style={{ fontSize: 'var(--font-size-xs)' }}>Absent</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--color-warning-100)', borderRadius: 'var(--radius-sm)' }}></div>
                <span style={{ fontSize: 'var(--font-size-xs)' }}>Late</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--color-gray-100)', borderRadius: 'var(--radius-sm)' }}></div>
                <span style={{ fontSize: 'var(--font-size-xs)' }}>Weekend</span>
              </div>
            </div>
          </div>
        </div>

        {/* Subject-wise Stats */}
        {report && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Subject-wise Attendance</h3>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {report.subject_wise && report.subject_wise.map((subject, index) => (
                  <div key={index}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>{subject.subject}</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)', color: subject.percentage >= 75 ? 'var(--color-success-600)' : 'var(--color-error-600)' }}>
                        {subject.percentage}%
                      </span>
                    </div>
                    <div style={{ height: '8px', backgroundColor: 'var(--color-gray-200)', borderRadius: 'var(--radius-full)' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${subject.percentage}%`,
                          backgroundColor: subject.percentage >= 75 ? 'var(--color-success-500)' : 'var(--color-error-500)',
                          borderRadius: 'var(--radius-full)',
                          transition: 'width 0.3s ease',
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 'var(--space-6)', padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-2)' }}>
                  Total Working Days
                </div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)' }}>
                  {report.total_days}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
