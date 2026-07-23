import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Download, Upload } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { DataTable, Column } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/ui/Badge';
import api from '../../api-client';
import { Student, Class, Section } from '../../types';

export function StudentsListPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const pageSize = 10;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesData, sectionsData] = await Promise.all([
          api.classes.list(),
          api.sections.list(),
        ]);
        setClasses(classesData);
        setSections(sectionsData);
      } catch (err) {
        console.error('Failed to fetch filter data:', err);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchStudents = async () => {
      setLoading(true);
      try {
        const response = await api.students.list({
          page,
          page_size: pageSize,
          search: search || undefined,
          class_id: classFilter || undefined,
          section_id: sectionFilter || undefined,
          status: statusFilter || undefined,
        });
        setStudents(response.items);
        setTotal(response.total);
      } catch (err) {
        console.error('Failed to fetch students:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [page, search, classFilter, sectionFilter, statusFilter]);

  const columns: Column<Student>[] = [
    {
      key: 'student_id',
      header: 'Student ID',
      render: (student) => (
        <span style={{ fontWeight: 500, color: 'var(--color-primary-600)' }}>{student.student_id}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      render: (student) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <div className="avatar sm">{student.first_name[0]}{student.last_name[0]}</div>
          <div>
            <div style={{ fontWeight: 500 }}>{student.first_name} {student.last_name}</div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
              Roll No: {student.roll_number}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'class',
      header: 'Class',
      render: (student) => `${student.class_name || '-'} - ${student.section_name || '-'}`,
    },
    {
      key: 'attendance_percentage',
      header: 'Attendance',
      render: (student) => (
        <span style={{
          color: student.attendance_percentage >= 75 ? 'var(--color-success-600)' :
                 student.attendance_percentage >= 50 ? 'var(--color-warning-600)' : 'var(--color-error-600)',
          fontWeight: 500,
        }}>
          {student.attendance_percentage.toFixed(1)}%
        </span>
      ),
    },
    {
      key: 'parent_contact',
      header: 'Parent Contact',
      render: (student) => student.parent_contact,
    },
    {
      key: 'status',
      header: 'Status',
      render: (student) => <StatusBadge status={student.status} />,
    },
  ];

  const filteredSections = classFilter
    ? sections.filter((s) => s.class_id === classFilter)
    : sections;

  return (
    <>
      <PageHeader
        title="Students"
        description="Manage student records and information"
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/students/import')}>
              <Upload size={18} /> Import
            </Button>
            <Button variant="outline" onClick={() => api.students.export()}>
              <Download size={18} /> Export
            </Button>
            <Button onClick={() => navigate('/students/new')}>
              <Plus size={18} /> Add Student
            </Button>
          </>
        }
      />

      <div className="filter-bar">
        <div style={{ flex: 1, maxWidth: '300px' }}>
          <div className="search-box" style={{ width: '100%' }}>
            <Search size={18} />
            <input
              type="text"
              placeholder="Search students..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>
        <Select
          options={[
            { value: '', label: 'All Classes' },
            ...classes.map((c) => ({ value: c.id, label: c.name })),
          ]}
          value={classFilter}
          onChange={(e) => { setClassFilter(e.target.value); setSectionFilter(''); setPage(1); }}
        />
        <Select
          options={[
            { value: '', label: 'All Sections' },
            ...filteredSections.map((s) => ({ value: s.id, label: s.name })),
          ]}
          value={sectionFilter}
          onChange={(e) => { setSectionFilter(e.target.value); setPage(1); }}
          disabled={!classFilter}
        />
        <Select
          options={[
            { value: '', label: 'All Status' },
            { value: 'ACTIVE', label: 'Active' },
            { value: 'INACTIVE', label: 'Inactive' },
            { value: 'TRANSFERRED', label: 'Transferred' },
          ]}
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        />
      </div>

      <DataTable<Student>
        columns={columns}
        data={students}
        keyField="id"
        loading={loading}
        emptyMessage="No students found"
        onRowClick={(student) => navigate(`/students/${student.id}`)}
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: setPage,
        }}
      />
    </>
  );
}
