import React, { useState, useEffect } from 'react';
import { FileText, Users, BookOpen, AlertTriangle, Download } from 'lucide-react';
import {
  getStudentReport,
  getClassReport,
  getConsecutiveAbsenceReport,
  getClasses,
  getStudents,
} from '../../api-client';
import { ClassOut, Student, StudentReport, ClassReport, ConsecutiveAbsenceReport } from '../../types';
import { useNotification } from '../../context/NotificationContext';

type ReportType = 'student' | 'class' | 'absences';

type ReportData = 
  | { type: 'student'; data: StudentReport }
  | { type: 'class'; data: ClassReport }
  | { type: 'absences'; data: ConsecutiveAbsenceReport[] };

export function ReportsPage() {
  const { showNotification } = useNotification();
  const [reportType, setReportType] = useState<ReportType>('student');
  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [threshold, setThreshold] = useState(3);
  const [isLoading, setIsLoading] = useState(false);
  const [report, setReport] = useState<ReportData | null>(null);

  useEffect(() => {
    loadOptions();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      loadStudents();
    }
  }, [selectedClass]);

  async function loadOptions() {
    try {
      const classesData = await getClasses();
      setClasses(classesData);
    } catch (error) {
      showNotification('Failed to load options', 'error');
    }
  }

  async function loadStudents() {
    try {
      const data = await getStudents({ class_id: selectedClass });
      setStudents(data);
    } catch (error) {
      showNotification('Failed to load students', 'error');
    }
  }

  const generateReport = async () => {
    setIsLoading(true);
    setReport(null);

    try {
      switch (reportType) {
        case 'student':
          if (!selectedStudent) {
            showNotification('Please select a student', 'error');
            setIsLoading(false);
            return;
          }
          const studentData = await getStudentReport(selectedStudent);
          setReport({ type: 'student', data: studentData });
          break;
        case 'class':
          if (!selectedClass) {
            showNotification('Please select a class', 'error');
            setIsLoading(false);
            return;
          }
          const classData = await getClassReport(selectedClass);
          setReport({ type: 'class', data: classData });
          break;
        case 'absences':
          const absenceData = await getConsecutiveAbsenceReport(threshold);
          setReport({ type: 'absences', data: absenceData });
          break;
      }
    } catch (error) {
      showNotification('Failed to generate report', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const exportReport = () => {
    if (!report) return;

    const jsonStr = JSON.stringify(report.data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportType}_report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate and export attendance reports</p>
        </div>
      </div>

      <div className="report-types-grid">
        <button
          className={`report-type-card ${reportType === 'student' ? 'active' : ''}`}
          onClick={() => setReportType('student')}
        >
          <Users size={24} />
          <div className="report-type-name">Student Report</div>
          <div className="report-type-desc">Individual student attendance</div>
        </button>
        <button
          className={`report-type-card ${reportType === 'class' ? 'active' : ''}`}
          onClick={() => setReportType('class')}
        >
          <BookOpen size={24} />
          <div className="report-type-name">Class Report</div>
          <div className="report-type-desc">Class-wise attendance summary</div>
        </button>
        <button
          className={`report-type-card ${reportType === 'absences' ? 'active' : ''}`}
          onClick={() => setReportType('absences')}
        >
          <AlertTriangle size={24} />
          <div className="report-type-name">Consecutive Absences</div>
          <div className="report-type-desc">Students with multiple absences</div>
        </button>
      </div>

      <div className="card mt-6">
        <div className="card-header">
          <h3 className="card-title">Report Parameters</h3>
        </div>
        <div className="card-body">
          {reportType === 'student' && (
            <div className="filters-row">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Class</label>
                <select
                  className="form-select"
                  value={selectedClass}
                  onChange={(e) => {
                    setSelectedClass(e.target.value);
                    setSelectedStudent('');
                  }}
                >
                  <option value="">Select Class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Student</label>
                <select
                  className="form-select"
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  disabled={!selectedClass}
                >
                  <option value="">Select Student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {reportType === 'class' && (
            <div className="filters-row">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Class</label>
                <select
                  className="form-select"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                >
                  <option value="">Select Class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {reportType === 'absences' && (
            <div className="filters-row">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Consecutive Days Threshold</label>
                <input
                  type="number"
                  className="form-input"
                  min={2}
                  max={30}
                  value={threshold}
                  onChange={(e) => setThreshold(parseInt(e.target.value) || 3)}
                  style={{ width: 120 }}
                />
              </div>
            </div>
          )}

          <div className="mt-4">
            <button
              className="btn btn-primary"
              onClick={generateReport}
              disabled={isLoading}
            >
              <FileText size={16} />
              {isLoading ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>

      {report && (
        <div className="card mt-6">
          <div className="card-header">
            <h3 className="card-title">Report Results</h3>
            <button className="btn btn-secondary btn-sm" onClick={exportReport}>
              <Download size={16} />
              Export
            </button>
          </div>
          <div className="card-body">
            {report.type === 'student' && (
              <div className="report-content">
                <div className="profile-info-grid">
                  <div className="profile-info-item">
                    <div className="profile-info-label">Student Name</div>
                    <div className="profile-info-value">{report.data.student_name}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Class</div>
                    <div className="profile-info-value">{report.data.class_name} - {report.data.section}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Attendance %</div>
                    <div className="profile-info-value">{report.data.attendance_percentage.toFixed(1)}%</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Total Days</div>
                    <div className="profile-info-value">{report.data.total_days}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Present Days</div>
                    <div className="profile-info-value">{report.data.present_days}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Absent Days</div>
                    <div className="profile-info-value">{report.data.absent_days}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Late Days</div>
                    <div className="profile-info-value">{report.data.late_days}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Leave Days</div>
                    <div className="profile-info-value">{report.data.leave_days}</div>
                  </div>
                </div>
                
                {report.data.monthly_breakdown && report.data.monthly_breakdown.length > 0 && (
                  <div className="mt-6">
                    <h4 style={{ marginBottom: 'var(--space-4)' }}>Monthly Breakdown</h4>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th>Attendance %</th>
                          <th>Present</th>
                          <th>Absent</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.data.monthly_breakdown.map((month, index) => (
                          <tr key={index}>
                            <td>{month.month}</td>
                            <td>{month.percentage.toFixed(1)}%</td>
                            <td>{month.present}</td>
                            <td>{month.absent}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {report.type === 'class' && (
              <div className="report-content">
                <div className="profile-info-grid">
                  <div className="profile-info-item">
                    <div className="profile-info-label">Class Name</div>
                    <div className="profile-info-value">{report.data.class_name} - {report.data.section}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Total Students</div>
                    <div className="profile-info-value">{report.data.total_students}</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Average Attendance</div>
                    <div className="profile-info-value">{report.data.average_attendance.toFixed(1)}%</div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Highest Attendance</div>
                    <div className="profile-info-value">
                      {report.data.highest_attendance?.student_name || 'N/A'} 
                      {report.data.highest_attendance ? ` (${report.data.highest_attendance.percentage.toFixed(1)}%)` : ''}
                    </div>
                  </div>
                  <div className="profile-info-item">
                    <div className="profile-info-label">Lowest Attendance</div>
                    <div className="profile-info-value">
                      {report.data.lowest_attendance?.student_name || 'N/A'}
                      {report.data.lowest_attendance ? ` (${report.data.lowest_attendance.percentage.toFixed(1)}%)` : ''}
                    </div>
                  </div>
                </div>
                
                {report.data.student_breakdown && report.data.student_breakdown.length > 0 && (
                  <div className="mt-6">
                    <h4 style={{ marginBottom: 'var(--space-4)' }}>Student Breakdown</h4>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Attendance %</th>
                          <th>Present</th>
                          <th>Absent</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.data.student_breakdown.map((student, index) => (
                          <tr key={index}>
                            <td>{student.student_name}</td>
                            <td>{student.percentage.toFixed(1)}%</td>
                            <td>{student.present || 0}</td>
                            <td>{student.absent || 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {report.type === 'absences' && (
              <div className="report-content">
                <p className="mb-4">
                  Students with {threshold}+ consecutive absences: {report.data.length}
                </p>
                {report.data.length > 0 ? (
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Class</th>
                        <th>Consecutive Days</th>
                        <th>Period</th>
                        <th>Parent Contact</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.data.map((student, index) => (
                        <tr key={index}>
                          <td>{student.student_name}</td>
                          <td>{student.class_name} - {student.section}</td>
                          <td>{student.consecutive_days}</td>
                          <td>{student.start_date} to {student.end_date}</td>
                          <td>{student.parent_email}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ color: 'var(--color-text-muted)' }}>No students found with {threshold}+ consecutive absences</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
