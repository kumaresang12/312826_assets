import { useState, useEffect } from 'react';
import { FileText, Download, BarChart2, Users, Clock, AlertTriangle } from 'lucide-react';
import { api } from '../../api-client';
import type { Class } from '../../types';
import { useToast } from '../../context/ToastContext';

export default function ReportsPage() {
  const { showToast } = useToast();
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportData, setReportData] = useState<{
    student_attendance?: { total_days: number; present_days: number; absent_days: number; average_attendance: number };
    class_attendance?: { average_attendance: number; total_students: number };
    consecutive_absence?: { students: { name: string; days: number; dates: string[] }[] };
  } | null>(null);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const response = await api.getClasses();
      setClasses(response.items || []);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    }
  };

  const generateReport = async (type: string) => {
    try {
      let data: typeof reportData = null;
      switch (type) {
        case 'class-attendance':
          if (!selectedClass) {
            showToast('warning', 'Warning', 'Please select a class');
            return;
          }
          const classReport = await api.getClassAttendanceReport({
            class_id: selectedClass,
            start_date: startDate,
            end_date: endDate,
            section_id: selectedSection || undefined,
          });
          data = {
            class_attendance: {
              average_attendance: classReport.average_attendance,
              total_students: classReport.student_rankings?.length || 0,
            },
          };
          break;
        case 'consecutive-absence':
          const absenceReport = await api.getConsecutiveAbsenceReport({
            class_id: selectedClass || undefined,
          });
          data = {
            consecutive_absence: {
              students: absenceReport.students.map((s) => ({
                name: s.student_name,
                days: s.consecutive_days,
                dates: [s.start_date, s.end_date],
              })),
            },
          };
          break;
        default:
          showToast('info', 'Info', 'Please select a specific report type');
          return;
      }
      setReportData(data);
      showToast('success', 'Success', 'Report generated');
    } catch (error) {
      showToast('error', 'Error', 'Failed to generate report');
    }
  };

  const selectedClassObj = classes.find((c) => c.id === selectedClass);

  const reportTypes = [
    {
      id: 'student-attendance',
      title: 'Student Attendance',
      icon: Users,
      description: 'Individual student attendance summary',
    },
    {
      id: 'class-attendance',
      title: 'Class Attendance',
      icon: BarChart2,
      description: 'Class-wide attendance analysis',
    },
    {
      id: 'consecutive-absence',
      title: 'Consecutive Absence',
      icon: AlertTriangle,
      description: 'Students with consecutive absences',
    },
    {
      id: 'teacher-submission',
      title: 'Teacher Submission',
      icon: Clock,
      description: 'Teacher attendance submission rates',
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate attendance reports</p>
        </div>
      </div>
      <div className="card mb-6">
        <div className="card-header">
          <h3 className="card-title">Report Filters</h3>
        </div>
        <div className="card-body">
          <div className="filters-row">
            <div className="filter-group">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setSelectedSection('');
                }}
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="form-label">Section</label>
              <select
                className="form-select"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                disabled={!selectedClass}
              >
                <option value="">All Sections</option>
                {selectedClassObj?.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-6">
        {reportTypes.map((report) => (
          <div key={report.id} className="card">
            <div className="card-body">
              <div className="flex items-start gap-4">
                <div className="stat-icon primary">
                  <report.icon size={24} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold">{report.title}</h3>
                  <p className="text-sm text-muted mb-4">{report.description}</p>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => generateReport(report.id)}
                  >
                    <FileText size={14} />
                    Generate
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {reportData && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Report Results</h3>
            <button className="btn btn-secondary btn-sm">
              <Download size={14} />
              Export
            </button>
          </div>
          <div className="card-body">
            {reportData.student_attendance && (
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-label">Total Days</div>
                  <div className="stat-value">
                    {reportData.student_attendance.total_days}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Present Days</div>
                  <div className="stat-value text-success">
                    {reportData.student_attendance.present_days}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Absent Days</div>
                  <div className="stat-value text-danger">
                    {reportData.student_attendance.absent_days}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Average Attendance</div>
                  <div className="stat-value">
                    {reportData.student_attendance.average_attendance}%
                  </div>
                </div>
              </div>
            )}
            {reportData.class_attendance && (
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-label">Average Attendance</div>
                  <div className="stat-value">
                    {reportData.class_attendance.average_attendance?.toFixed(1)}%
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total Students</div>
                  <div className="stat-value">
                    {reportData.class_attendance.total_students}
                  </div>
                </div>
              </div>
            )}
            {reportData.consecutive_absence && (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Consecutive Days</th>
                      <th>Dates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.consecutive_absence.students.map((s, i) => (
                      <tr key={i}>
                        <td>{s.name}</td>
                        <td>{s.days}</td>
                        <td>{s.dates.join(' - ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
