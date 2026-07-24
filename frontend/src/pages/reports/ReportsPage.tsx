import { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { Download, FileText, Calendar, Users, BarChart2 } from 'lucide-react';
import { reportsApi, classesApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Class, DailyReport, MonthlyReport, ApiError } from '../../types';

type ReportType = 'daily' | 'monthly' | 'consecutive' | 'compliance';

export function ReportsPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState<ReportType>('daily');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await classesApi.list();
        setClasses(response.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load classes', error.detail);
      }
    };
    fetchClasses();
  }, [showError]);

  const currentClass = classes.find(c => c.id === selectedClass);
  const sections = currentClass?.sections || [];

  const handleGenerateReport = async () => {
    setLoading(true);
    setDailyReport(null);
    setMonthlyReport(null);

    try {
      const filters = {
        class_id: selectedClass || undefined,
        section_id: selectedSection || undefined,
      };

      if (reportType === 'daily') {
        const report = await reportsApi.getDaily({ ...filters, start_date: selectedDate, end_date: selectedDate });
        setDailyReport(report);
      } else if (reportType === 'monthly') {
        const [year, month] = selectedMonth.split('-');
        const startDate = `${selectedMonth}-01`;
        const endDate = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];
        const report = await reportsApi.getMonthly({ ...filters, start_date: startDate, end_date: endDate });
        setMonthlyReport(report);
      }
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to generate report', error.detail);
    } finally {
      setLoading(false);
    }
  };

  const reportCards = [
    { type: 'daily' as ReportType, title: 'Daily Report', icon: <Calendar size={24} />, description: 'View attendance for a specific date' },
    { type: 'monthly' as ReportType, title: 'Monthly Report', icon: <BarChart2 size={24} />, description: 'Monthly attendance summary and trends' },
    { type: 'consecutive' as ReportType, title: 'Consecutive Absences', icon: <Users size={24} />, description: 'Students with consecutive absences' },
    { type: 'compliance' as ReportType, title: 'Teacher Compliance', icon: <FileText size={24} />, description: 'Attendance submission compliance' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Reports' },
        ]}
      />

      <div className="report-type-grid mb-6">
        {reportCards.map(card => (
          <Card
            key={card.type}
            className={`report-type-card ${reportType === card.type ? 'active' : ''}`}
            onClick={() => setReportType(card.type)}
            style={{ cursor: 'pointer' }}
          >
            <CardBody className="text-center">
              <div className="report-icon">{card.icon}</div>
              <h3 className="report-title">{card.title}</h3>
              <p className="report-desc">{card.description}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card className="mb-4">
        <CardHeader>Report Filters</CardHeader>
        <CardBody>
          <div className="flex gap-4 flex-wrap">
            <Select
              label="Class"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSection('');
              }}
              options={[
                { value: '', label: 'All Classes' },
                ...classes.map(c => ({ value: c.id, label: c.name })),
              ]}
              style={{ minWidth: 200 }}
            />
            {selectedClass && (
              <Select
                label="Section"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                options={[
                  { value: '', label: 'All Sections' },
                  ...sections.map(s => ({ value: s.id, label: s.name })),
                ]}
                style={{ minWidth: 150 }}
              />
            )}
            {reportType === 'daily' && (
              <Input
                label="Date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={{ minWidth: 180 }}
              />
            )}
            {reportType === 'monthly' && (
              <Input
                label="Month"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                style={{ minWidth: 180 }}
              />
            )}
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <Button onClick={handleGenerateReport} loading={loading}>
                Generate Report
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {loading && <Loading />}

      {dailyReport && (
        <Card>
          <CardHeader className="flex justify-between align-center">
            <span>Daily Report - {dailyReport.date}</span>
            <Button variant="secondary" size="sm">
              <Download size={16} /> Export
            </Button>
          </CardHeader>
          <CardBody>
            <div className="stats-grid mb-4">
              <div className="stat-item">
                <div className="stat-value">{dailyReport.total_students}</div>
                <div className="stat-label">Total Students</div>
              </div>
              <div className="stat-item success">
                <div className="stat-value">{dailyReport.present}</div>
                <div className="stat-label">Present</div>
              </div>
              <div className="stat-item danger">
                <div className="stat-value">{dailyReport.absent}</div>
                <div className="stat-label">Absent</div>
              </div>
              <div className="stat-item warning">
                <div className="stat-value">{dailyReport.late}</div>
                <div className="stat-label">Late</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{dailyReport.attendance_percentage.toFixed(1)}%</div>
                <div className="stat-label">Attendance %</div>
              </div>
            </div>

            {dailyReport.class_breakdown.length > 0 && (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Section</th>
                      <th>Total</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                      <th>Leave</th>
                      <th>Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyReport.class_breakdown.map((item, index) => (
                      <tr key={index}>
                        <td>{item.class_name}</td>
                        <td>{item.section_name}</td>
                        <td>{item.total_students}</td>
                        <td className="text-success">{item.present}</td>
                        <td className="text-danger">{item.absent}</td>
                        <td className="text-warning">{item.late}</td>
                        <td>{item.leave}</td>
                        <td>{item.attendance_percentage.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {monthlyReport && (
        <Card>
          <CardHeader className="flex justify-between align-center">
            <span>Monthly Report - {monthlyReport.month} {monthlyReport.year}</span>
            <Button variant="secondary" size="sm">
              <Download size={16} /> Export
            </Button>
          </CardHeader>
          <CardBody>
            <div className="stats-grid mb-4">
              <div className="stat-item">
                <div className="stat-value">{monthlyReport.total_working_days}</div>
                <div className="stat-label">Working Days</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{monthlyReport.monthly_average.toFixed(1)}%</div>
                <div className="stat-label">Monthly Average</div>
              </div>
            </div>

            {monthlyReport.student_wise.length > 0 && (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Student Name</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                      <th>Leave</th>
                      <th>Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyReport.student_wise.map((student, index) => (
                      <tr key={index}>
                        <td>{student.roll_number}</td>
                        <td>{student.student_name}</td>
                        <td className="text-success">{student.present_days}</td>
                        <td className="text-danger">{student.absent_days}</td>
                        <td className="text-warning">{student.late_days}</td>
                        <td>{student.leave_days}</td>
                        <td className={student.attendance_percentage < 75 ? 'text-danger' : ''}>
                          {student.attendance_percentage.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
