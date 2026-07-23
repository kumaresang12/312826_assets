import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Calendar } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import type { AttendanceRecord, Class, Subject } from '../../types';

export default function AttendanceHistoryPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  const [classFilter, setClassFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesData, subjectsData] = await Promise.all([
          apiClient.getClasses(),
          apiClient.getSubjects(),
        ]);
        setClasses(classesData);
        setSubjects(subjectsData);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      try {
        const data = await apiClient.getAttendanceHistory({
          class_id: classFilter || undefined,
          start_date: dateFilter || undefined,
        });
        setRecords(data);
      } catch (err) {
        console.error('Failed to fetch attendance history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, [classFilter, subjectFilter, dateFilter]);

  const columns = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (record: AttendanceRecord) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Calendar size={16} style={{ color: 'var(--color-gray-400)' }} />
          {record.date}
        </div>
      ),
    },
    {
      key: 'class_name',
      label: 'Class',
      render: (record: AttendanceRecord) => `${record.class_name} - ${record.section}`,
    },
    { key: 'subject_name', label: 'Subject' },
    {
      key: 'summary',
      label: 'Summary',
      render: (record: AttendanceRecord) => {
        const present = record.entries.filter(e => e.status === 'present').length;
        const absent = record.entries.filter(e => e.status === 'absent').length;
        const total = record.entries.length;
        return (
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <Badge variant="success">{present}P</Badge>
            <Badge variant="danger">{absent}A</Badge>
            <Badge variant="default">{total}T</Badge>
          </div>
        );
      },
    },
    { key: 'submitted_by', label: 'Submitted By' },
    {
      key: 'is_locked',
      label: 'Status',
      render: (record: AttendanceRecord) => (
        <Badge variant={record.is_locked ? 'default' : 'success'}>
          {record.is_locked ? 'Locked' : 'Open'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (record: AttendanceRecord) => (
        <Link to={`/attendance/${record.id}`}>
          <Button variant="ghost" size="sm" icon={<Eye size={16} />} />
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Attendance History"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Attendance History' },
        ]}
        actions={
          <Link to="/attendance/take">
            <Button>Take Attendance</Button>
          </Link>
        }
      />

      <div className="table-container">
        <div className="table-toolbar">
          <div className="table-filters">
            <Select
              options={[
                { value: '', label: 'All Classes' },
                ...classes.map(c => ({ value: c.id, label: c.name })),
              ]}
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              style={{ width: 150 }}
            />
            <Select
              options={[
                { value: '', label: 'All Subjects' },
                ...subjects.map(s => ({ value: s.id, label: s.name })),
              ]}
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              style={{ width: 150 }}
            />
            <input
              type="date"
              className="input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={{ width: 150 }}
            />
          </div>
        </div>

        <Table
          columns={columns}
          data={records}
          keyExtractor={(r) => r.id}
          loading={loading}
          emptyMessage="No attendance records found"
        />
      </div>
    </>
  );
}
