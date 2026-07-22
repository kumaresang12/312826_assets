import React, { useEffect, useState } from 'react';
import { FileDown, BarChart3 } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { Input } from '../components/common/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { PageLoading } from '../components/common/LoadingSpinner';
import { DataTable, Column } from '../components/common/DataTable';
import { AttendanceStats } from '../components/attendance/AttendanceStats';
import { classesApi, studentsApi, reportsApi } from '../api-client';
import type { Class, Student, DailyReport, StudentReport, ClassReport } from '../types';
import { getTodayISO, formatDate } from '../utils';

type ReportType = 'daily' | 'student' | 'class';

export function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Report type and params
  const [reportType, setReportType] = useState<ReportType>('daily');
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Report data
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentReport | null>(null);
  const [classReport, setClassReport] = useState<ClassReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesData, studentsData] = await Promise.all([
          classesApi.list(),
          studentsApi.list(),
        ]);
        setClasses(classesData);
        setStudents(studentsData);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setError('');
    setDailyReport(null);
    setStudentReport(null);
    setClassReport(null);

    try {
      switch (reportType) {
        case 'daily':
          if (!selectedDate) {
            setError('Please select a date');
            break;
          }
          const daily = await reportsApi.daily(selectedDate);
          setDailyReport(daily);
          break;

        case 'student':
          if (!selectedStudent) {
            setError('Please select a student');
            break;
          }
          const student = await reportsApi.student(
            selectedStudent,
            dateFrom || undefined,
            dateTo || undefined
          );
          setStudentReport(student);
          break;

        case 'class':
          if (!selectedClass) {
            setError('Please select a class');
            break;
          }
          const classRep = await reportsApi.class(
            selectedClass,
            dateFrom || undefined,
            dateTo || undefined
          );
          setClassReport(classRep);
          break;
      }
    } catch (err) {
      console.error('Failed to generate report:', err);
      setError('Failed to generate report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const studentReportColumns: Column<StudentReport>[] = [
    { key: 'student_name', header: 'Student', sortable: true },
    { key: 'total_days', header: 'Total Days', sortable: true },
    { key: 'present', header: 'Present', sortable: true },
    { key: 'absent', header: 'Absent', sortable: true },
    { key: 'late', header: 'Late', sortable: true },
    {
      key: 'attendance_percentage',
      header: 'Attendance %',
      sortable: true,
      render: (report) => `${report.attendance_percentage}%`,
    },
  ];

  if (loading) {
    return <PageLoading message="Loading..." />;
  }

  return (
    <div className="reports-page">
      <Card className="report-config-card">
        <CardHeader>
          <CardTitle>Generate Report</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="report-config">
            <Select
              label="Report Type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              options={[
                { value: 'daily', label: 'Daily Attendance Report' },
                { value: 'student', label: 'Student Attendance Report' },
                { value: 'class', label: 'Class Attendance Report' },
              ]}
            />

            {reportType === 'daily' && (
              <Input
                label="Date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            )}

            {reportType === 'student' && (
              <>
                <Select
                  label="Student"
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  options={students.map((s) => ({
                    value: s.id,
                    label: `${s.first_name} ${s.last_name} (${s.admission_number})`,
                  }))}
                  placeholder="Select student"
                />
                <Input
                  label="From Date (Optional)"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
                <Input
                  label="To Date (Optional)"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </>
            )}

            {reportType === 'class' && (
              <>
                <Select
                  label="Class"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  options={classes.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                  placeholder="Select class"
                />
                <Input
                  label="From Date (Optional)"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
                <Input
                  label="To Date (Optional)"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </>
            )}

            <div className="report-config__actions">
              <Button onClick={handleGenerateReport} disabled={isGenerating}>
                <BarChart3 size={18} />
                {isGenerating ? 'Generating...' : 'Generate Report'}
              </Button>
            </div>
          </div>

          {error && <p className="report-error">{error}</p>}
        </CardContent>
      </Card>

      {/* Daily Report */}
      {dailyReport && (
        <Card className="report-card">
          <CardHeader>
            <CardTitle>Daily Attendance Report - {formatDate(dailyReport.date)}</CardTitle>
          </CardHeader>
          <CardContent>
            <AttendanceStats
              percentage={dailyReport.attendance_percentage}
              totalDays={1}
              present={dailyReport.present}
              absent={dailyReport.absent}
              late={dailyReport.late}
            />
            <div className="report-summary">
              <div className="summary-item">
                <span className="summary-item__label">Total Records</span>
                <span className="summary-item__value">{dailyReport.total_students}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student Report */}
      {studentReport && (
        <Card className="report-card">
          <CardHeader>
            <CardTitle>Student Report - {studentReport.student_name}</CardTitle>
          </CardHeader>
          <CardContent>
            <AttendanceStats
              percentage={studentReport.attendance_percentage}
              totalDays={studentReport.total_days}
              present={studentReport.present}
              absent={studentReport.absent}
              late={studentReport.late}
            />

            {studentReport.subject_breakdown.length > 0 && (
              <div className="subject-breakdown">
                <h4>Subject Breakdown</h4>
                <table className="breakdown-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Total</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentReport.subject_breakdown.map((sub) => (
                      <tr key={sub.subject_id}>
                        <td>{sub.subject_name}</td>
                        <td>{sub.total_days}</td>
                        <td>{sub.present}</td>
                        <td>{sub.absent}</td>
                        <td>{sub.late}</td>
                        <td>{sub.attendance_percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Class Report */}
      {classReport && (
        <Card className="report-card">
          <CardHeader>
            <CardTitle>Class Report - {classReport.class_name}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="class-report-summary">
              <div className="summary-stat">
                <span className="summary-stat__value">{classReport.total_students}</span>
                <span className="summary-stat__label">Total Students</span>
              </div>
              <div className="summary-stat">
                <span className="summary-stat__value">
                  {classReport.average_attendance_percentage}%
                </span>
                <span className="summary-stat__label">Average Attendance</span>
              </div>
            </div>

            {classReport.student_reports.length > 0 && (
              <DataTable
                data={classReport.student_reports}
                columns={studentReportColumns}
                keyExtractor={(report) => report.student_id}
                pageSize={15}
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
