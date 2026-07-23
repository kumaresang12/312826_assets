import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2, Upload } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Table from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { Student, Class } from '../../types';

export default function StudentListPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await apiClient.getClasses();
        setClasses(data);
      } catch (error) {
        console.error('Failed to fetch classes:', error);
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    const fetchStudents = async () => {
      setLoading(true);
      try {
        const response = await apiClient.getStudents({
          search: search || undefined,
          class_id: classFilter || undefined,
          status: statusFilter || undefined,
          page,
          page_size: 20,
        });
        setStudents(response.items);
        setTotalPages(response.total_pages);
        setTotal(response.total);
      } catch (error) {
        console.error('Failed to fetch students:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [search, classFilter, statusFilter, page]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiClient.deleteStudent(deleteId);
      setStudents(students.filter(s => s.id !== deleteId));
      setDeleteId(null);
    } catch (error) {
      console.error('Failed to delete student:', error);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Student',
      sortable: true,
      render: (student: Student) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{student.name}</div>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
            {student.admission_number}
          </div>
        </div>
      ),
    },
    {
      key: 'class_name',
      label: 'Class',
      render: (student: Student) => `${student.class_name} - ${student.section}`,
    },
    {
      key: 'attendance_percentage',
      label: 'Attendance',
      sortable: true,
      render: (student: Student) => (
        <Badge variant={student.attendance_percentage >= 75 ? 'success' : 'danger'}>
          {student.attendance_percentage}%
        </Badge>
      ),
    },
    {
      key: 'parent_name',
      label: 'Parent',
    },
    {
      key: 'status',
      label: 'Status',
      render: (student: Student) => (
        <Badge variant={student.status === 'active' ? 'success' : 'default'}>
          {student.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (student: Student) => (
        <div className="table-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Eye size={16} />}
            onClick={() => navigate(`/students/${student.id}`)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Edit size={16} />}
            onClick={() => navigate(`/students/${student.id}/edit`)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={16} />}
            onClick={() => setDeleteId(student.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Students"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Students' },
        ]}
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Link to="/students/import">
              <Button variant="secondary" icon={<Upload size={16} />}>
                Import
              </Button>
            </Link>
            <Link to="/students/new">
              <Button icon={<Plus size={16} />}>Add Student</Button>
            </Link>
          </div>
        }
      />

      <div className="table-container">
        <div className="table-toolbar">
          <div className="table-filters">
            <div className="table-search">
              <Search className="table-search-icon" />
              <input
                type="text"
                placeholder="Search students..."
                className="table-search-input"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Select
              options={[
                { value: '', label: 'All Classes' },
                ...classes.map(c => ({ value: c.id, label: c.name })),
              ]}
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setPage(1);
              }}
              style={{ width: 150 }}
            />
            <Select
              options={[
                { value: '', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              style={{ width: 130 }}
            />
          </div>
        </div>

        <Table
          columns={columns}
          data={students}
          keyExtractor={(s) => s.id}
          loading={loading}
          emptyMessage="No students found"
        />

        <div className="table-footer">
          <div className="table-info">
            Showing {students.length} of {total} students
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Archive Student"
        message="Are you sure you want to archive this student? They will be marked as inactive."
        confirmLabel="Archive"
        loading={deleting}
      />
    </>
  );
}
