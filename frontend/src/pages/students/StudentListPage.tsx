import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, Users, Search } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Loading } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { studentsApi, classesApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Student, Class, Section, ApiError } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';

export function StudentListPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { showError, showSuccess } = useNotifications();
  
  const debouncedSearch = useDebounce(search, 300);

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
    if (classFilter) {
      const selectedClass = classes.find(c => c.id === classFilter);
      setSections(selectedClass?.sections || []);
      setSectionFilter('');
    } else {
      setSections([]);
    }
  }, [classFilter, classes]);

  useEffect(() => {
    const fetchStudents = async () => {
      setLoading(true);
      try {
        const data = await studentsApi.list({
          page,
          page_size: pageSize,
          class_id: classFilter || undefined,
          section_id: sectionFilter || undefined,
          search: debouncedSearch || undefined,
        });
        setStudents(data.items);
        setTotal(data.total);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load students', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [page, pageSize, classFilter, sectionFilter, debouncedSearch, showError]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await studentsApi.delete(deleteTarget.id);
      setStudents(students.filter((s: Student) => s.id !== deleteTarget.id));
      showSuccess('Student deleted successfully');
      setDeleteTarget(null);
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to delete student', error.detail);
    } finally {
      setDeleting(false);
    }
  };

  const classOptions = [
    { value: '', label: 'All Classes' },
    ...classes.map(c => ({ value: c.id, label: c.name }))
  ];

  const sectionOptions = [
    { value: '', label: 'All Sections' },
    ...sections.map((s: Section) => ({ value: s.id, label: s.name }))
  ];

  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setClassFilter(e.target.value);
    setPage(1);
  };

  const handleSectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSectionFilter(e.target.value);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Students"
        description="Manage student records"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Students' }]}
        actions={
          <Link to="/students/new">
            <Button>
              <Plus size={16} />
              Add Student
            </Button>
          </Link>
        }
      />

      <Card>
        <div className="filters-bar">
          <div className="filter-group">
            <Select
              options={classOptions}
              value={classFilter}
              onChange={handleClassChange}
            />
            <Select
              options={sectionOptions}
              value={sectionFilter}
              onChange={handleSectionChange}
              disabled={!classFilter}
            />
          </div>
          <div className="search-box">
            <Search size={16} />
            <Input
              type="text"
              placeholder="Search students..."
              value={search}
              onChange={handleSearchChange}
            />
          </div>
        </div>

        <CardBody>
          {loading ? (
            <Loading />
          ) : students.length === 0 ? (
            <EmptyState
              icon={<Users size={64} />}
              title="No students found"
              description={search ? "No students match your search criteria" : "Add your first student to get started"}
              action={{ label: 'Add Student', onClick: () => window.location.href = '/students/new' }}
            />
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Name</th>
                      <th>Class</th>
                      <th>Section</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(student => (
                      <tr key={student.id}>
                        <td>{student.roll_number}</td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{student.first_name} {student.last_name}</div>
                        </td>
                        <td>{student.class_name}</td>
                        <td>{student.section_name}</td>
                        <td>{student.email}</td>
                        <td>
                          <Badge variant={student.is_active ? 'success' : 'danger'}>
                            {student.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td>
                          <div className="table-actions">
                            <Link to={`/students/${student.id}`}>
                              <Button variant="ghost" size="sm" className="btn-icon">
                                <Eye size={16} />
                              </Button>
                            </Link>
                            <Link to={`/students/${student.id}/edit`}>
                              <Button variant="ghost" size="sm" className="btn-icon">
                                <Edit size={16} />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="btn-icon"
                              onClick={() => setDeleteTarget(student)}
                            >
                              <Trash2 size={16} style={{ color: 'var(--color-danger-600)' }} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Student"
        message={`Are you sure you want to delete ${deleteTarget?.first_name} ${deleteTarget?.last_name}? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  );
}
