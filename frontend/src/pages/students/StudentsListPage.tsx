import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Eye, Users } from 'lucide-react';
import { api } from '../../api-client';
import type { Student, Class } from '../../types';
import type { Column } from '../../components/common/DataTable';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Pagination from '../../components/common/Pagination';
import Badge, { getStatusBadgeVariant } from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

export default function StudentsListPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [page, search, selectedClass, selectedSection]);

  const fetchClasses = async () => {
    try {
      const response = await api.getClasses();
      setClasses(response.items || []);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    }
  };

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const response = await api.getStudents({
        search: search || undefined,
        class_id: selectedClass || undefined,
        section_id: selectedSection || undefined,
        page,
        page_size: 20,
      });
      setStudents(response.items || []);
      setTotalPages(response.total_pages || 1);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await api.deleteStudent(deleteId);
      showToast('success', 'Success', 'Student deleted successfully');
      fetchStudents();
    } catch (error) {
      showToast('error', 'Error', 'Failed to delete student');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const selectedClassObj = classes.find((c) => c.id === selectedClass);

  const columns: Column<Student>[] = [
    {
      key: 'name',
      header: 'Student',
      sortable: true,
      render: (student) => (
        <div className="flex items-center gap-3">
          <Avatar name={student.name} size="sm" />
          <div>
            <div className="font-medium">{student.name}</div>
            <div className="text-xs text-muted">{student.admission_number}</div>
          </div>
        </div>
      ),
    },
    { key: 'roll_number', header: 'Roll No', sortable: true },
    {
      key: 'class_name',
      header: 'Class',
      render: (student) => (
        <span>{student.class_name || '-'} {student.section_name || ''}</span>
      ),
    },
    {
      key: 'parent_name',
      header: 'Parent',
      render: (student) => student.parent_name || '-',
    },
    {
      key: 'attendance_percentage',
      header: 'Attendance',
      render: (student) => (
        <div className="flex items-center gap-2">
          <div className="progress" style={{ width: 60 }}>
            <div
              className={`progress-bar ${
                (student.attendance_percentage || 0) >= 75
                  ? 'success'
                  : (student.attendance_percentage || 0) >= 50
                  ? 'warning'
                  : 'danger'
              }`}
              style={{ width: `${student.attendance_percentage || 0}%` }}
            />
          </div>
          <span className="text-sm">{student.attendance_percentage?.toFixed(0) || 0}%</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (student) => (
        <Badge variant={getStatusBadgeVariant(student.status)}>
          {student.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (student) => (
        <div className="flex gap-2">
          <Link
            to={`/students/${student.id}`}
            className="btn btn-ghost btn-sm"
            title="View"
          >
            <Eye size={14} />
          </Link>
          <Link
            to={`/students/${student.id}/edit`}
            className="btn btn-ghost btn-sm"
            title="Edit"
          >
            <Edit size={14} />
          </Link>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setDeleteId(student.id)}
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">
            <Users size={16} style={{ display: 'inline', marginRight: 4 }} />
            Manage student records and information
          </p>
        </div>
        <div className="page-actions">
          <Link to="/students/import" className="btn btn-secondary">
            Import Students
          </Link>
          <Link to="/students/new" className="btn btn-primary">
            <Plus size={16} />
            Add Student
          </Link>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <div className="filters-row">
            <div className="filter-group" style={{ flex: 1, maxWidth: 320 }}>
              <SearchInput
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
                placeholder="Search students..."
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
                  setPage(1);
                }}
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="form-label">Section</label>
              <select
                className="form-select"
                value={selectedSection}
                onChange={(e) => {
                  setSelectedSection(e.target.value);
                  setPage(1);
                }}
                disabled={!selectedClass}
              >
                <option value="">All Sections</option>
                {selectedClassObj?.sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <DataTable<Student>
            columns={columns}
            data={students}
            keyField="id"
            isLoading={isLoading}
            onRowClick={(student) => navigate(`/students/${student.id}`)}
            emptyMessage="No students found"
          />
        </div>
        {totalPages > 1 && (
          <div className="card-footer">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Student"
        message="Are you sure you want to delete this student? This action cannot be undone."
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
