import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, FileText } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { AttendanceBadge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { attendanceApi, classesApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { AttendanceRecord, Class, Section, ApiError } from '../../types';

export function AttendanceListPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    class_id: '',
    section_id: '',
    date: new Date().toISOString().split('T')[0],
  });
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await classesApi.list();
        setClasses(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load classes', error.detail);
      }
    };
    fetchClasses();
  }, [showError]);

  useEffect(() => {
    if (filters.class_id) {
      const selectedClass = classes.find(c => c.id === filters.class_id);
      setSections(selectedClass?.sections || []);
      setFilters(prev => ({ ...prev, section_id: '' }));
    } else {
      setSections([]);
    }
  }, [filters.class_id, classes]);

  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      try {
        const data = await attendanceApi.list({
          class_id: filters.class_id || undefined,
          section_id: filters.section_id || undefined,
          date: filters.date || undefined,
        });
        setRecords(data);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load attendance records', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, [filters, showError]);

  const classOptions = [
    { value: '', label: 'All Classes' },
    ...classes.map(c => ({ value: c.id, label: c.name }))
  ];

  const sectionOptions = [
    { value: '', label: 'All Sections' },
    ...sections.map((s: Section) => ({ value: s.id, label: s.name }))
  ];

  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, class_id: e.target.value }));
  };

  const handleSectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, section_id: e.target.value }));
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters(prev => ({ ...prev, date: e.target.value }));
  };

  return (
    <div>
      <PageHeader
        title="Attendance Records"
        description="View and manage attendance records"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Attendance' }]}
        actions={
          <Link to="/attendance/mark">
            <Button>
              <Plus size={16} />
              Mark Attendance
            </Button>
          </Link>
        }
      />

      <Card>
        <div className="filters-bar">
          <div className="filter-group">
            <Select
              options={classOptions}
              value={filters.class_id}
              onChange={handleClassChange}
              placeholder="Select Class"
            />
            <Select
              options={sectionOptions}
              value={filters.section_id}
              onChange={handleSectionChange}
              placeholder="Select Section"
              disabled={!filters.class_id}
            />
            <Input
              type="date"
              value={filters.date}
              onChange={handleDateChange}
            />
          </div>
        </div>

        <CardBody>
          {loading ? (
            <Loading />
          ) : records.length === 0 ? (
            <EmptyState
              icon={<FileText size={64} />}
              title="No attendance records"
              description="No attendance records found for the selected filters"
              action={{ label: 'Mark Attendance', onClick: () => window.location.href = '/attendance/mark' }}
            />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Arrival Time</th>
                    <th>Marked By</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(record => (
                    <tr key={record.id}>
                      <td>{record.student_name}</td>
                      <td>{record.roll_number}</td>
                      <td>{record.date}</td>
                      <td>
                        <AttendanceBadge status={record.status}>
                          {record.status}
                        </AttendanceBadge>
                      </td>
                      <td>{record.arrival_time || '-'}</td>
                      <td>{record.marked_by_name}</td>
                      <td>
                        <Link to={`/students/${record.student_id}`}>
                          <Button variant="ghost" size="sm" className="btn-icon">
                            <Eye size={16} />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
