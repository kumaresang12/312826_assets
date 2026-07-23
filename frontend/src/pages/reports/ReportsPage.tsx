import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Users, AlertTriangle } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import { Card, CardHeader } from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import type { Class, Student, ConsecutiveAbsenceReport } from '../../types';

export default function ReportsPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [reportType, setReportType] = useState('');
  const [consecutiveAbsences, setConsecutiveAbsences] = useState<ConsecutiveAbsenceReport[]>([]);
  const [lowAttendanceStudents, setLowAttendanceStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await apiClient.getClasses();
        setClasses(data);
      } catch (err) {
        console.error('Failed to fetch classes:', err);
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    if (reportType === 'consecutive') {
      const fetchData = async () => {
        setLoading(true);
        try {
          const data = await apiClient.getConsecutiveAbsences();
          setConsecutiveAbsences(data);
        } catch (err) {
          console.error('Failed to fetch consecutive absences:', err);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    } else if (reportType === 'low-attendance') {
      const fetchData = async () => {
        setLoading(true);
        try {
          const response = await apiClient.getStudents({ page_size: 100 });
          setLowAttendanceStudents(response.items.filter(s => s.attendance_percentage < 75));
        } catch (err) {
          console.error('Failed to fetch students:', err);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [reportType]);

  const consecutiveColumns = [
    { key: 'student_name', label: 'Student Name' },
    { key: 'class_name', label: 'Class' },
    { key: 'section', label: 'Section' },
    {
      key: 'consecutive_days',
      label: 'Consecutive Days',
      render: (item: ConsecutiveAbsenceReport) => (
        <Badge variant={item.consecutive_days >= 5 ? 'danger' : 'warning'}>
          {item.consecutive_days} days
        </Badge>
      ),
    },
    { key: 'start_date', label: 'Start Date' },
  ];

  const lowAttendanceColumns = [
    { key: 'name', label: 'Student Name' },
    {
      key: 'class_name',
      label: 'Class',
      render: (item: Student) => `${item.class_name} - ${item.section}`,
    },
    {
      key: 'attendance_percentage',
      label: 'Attendance %',
      render: (item: Student) => (
        <Badge variant={item.attendance_percentage < 50 ? 'danger' : 'warning'}>
          {item.attendance_percentage}%
        </Badge>
      ),
    },
    { key: 'parent_name', label: 'Parent' },
  ];

  return (
    <>
      <PageHeader
        title="Reports"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Reports' },
        ]}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
        <Card
          style={{ cursor: 'pointer', border: reportType === 'class' ? '2px solid var(--color-primary-500)' : undefined }}
          onClick={() => setReportType('class')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-lg)',
              background: 'var(--color-primary-100)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Users size={24} style={{ color: 'var(--color-primary-600)' }} />
            </div>
            <div>
              <h3 style={{ fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-1)' }}>
                Class Report
              </h3>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                View attendance by class
              </p>
            </div>
          </div>
        </Card>

        <Card
          style={{ cursor: 'pointer', border: reportType === 'consecutive' ? '2px solid var(--color-primary-500)' : undefined }}
          onClick={() => setReportType('consecutive')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-lg)',
              background: 'var(--color-warning-100)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <AlertTriangle size={24} style={{ color: 'var(--color-warning-600)' }} />
            </div>
            <div>
              <h3 style={{ fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-1)' }}>
                Consecutive Absences
              </h3>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                Students with 3+ days absent
              </p>
            </div>
          </div>
        </Card>

        <Card
          style={{ cursor: 'pointer', border: reportType === 'low-attendance' ? '2px solid var(--color-primary-500)' : undefined }}
          onClick={() => setReportType('low-attendance')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-lg)',
              background: 'var(--color-error-100)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <FileText size={24} style={{ color: 'var(--color-error-600)' }} />
            </div>
            <div>
              <h3 style={{ fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-1)' }}>
                Low Attendance
              </h3>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                Students below 75%
              </p>
            </div>
          </div>
        </Card>
      </div>

      {reportType === 'class' && (
        <Card>
          <CardHeader title="Class Attendance Report" />
          <div className="form-row" style={{ margin: 0, marginBottom: 'var(--space-4)' }}>
            <Select
              label="Select Class"
              options={classes.map(c => ({ value: c.id, label: c.name }))}
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              placeholder="Choose a class"
            />
          </div>
          {selectedClass ? (
            <Link to={`/reports/class/${selectedClass}`}>
              <Button>View Report</Button>
            </Link>
          ) : (
            <p style={{ color: 'var(--color-text-secondary)' }}>
              Select a class to generate the report
            </p>
          )}
        </Card>
      )}

      {reportType === 'consecutive' && (
        <Card>
          <CardHeader
            title="Consecutive Absences Report"
            subtitle="Students with 3 or more consecutive absent days"
          />
          <Table
            columns={consecutiveColumns}
            data={consecutiveAbsences}
            keyExtractor={(item) => item.student_id}
            loading={loading}
            emptyMessage="No students with consecutive absences"
          />
        </Card>
      )}

      {reportType === 'low-attendance' && (
        <Card>
          <CardHeader
            title="Low Attendance Report"
            subtitle="Students with attendance below 75%"
          />
          <Table
            columns={lowAttendanceColumns}
            data={lowAttendanceStudents}
            keyExtractor={(item) => item.id}
            loading={loading}
            emptyMessage="No students with low attendance"
          />
        </Card>
      )}
    </>
  );
}
