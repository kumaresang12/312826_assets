import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2 } from 'lucide-react';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { ConfirmDialog } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { getTeachers, deleteTeacher } from '../../api-client';
import { Teacher } from '../../types';
import { useNotification } from '../../context/NotificationContext';

const PAGE_SIZE = 20;

export function TeacherListPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [teacherToDelete, setTeacherToDelete] = useState<Teacher | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const data = await getTeachers();
      setTeachers(data);
    } catch (error) {
      showNotification('Failed to load teachers', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const departments = [...new Set(teachers.map((t) => t.department))];

  const filteredTeachers = teachers.filter((teacher) => {
    const matchesSearch =
      !searchTerm ||
      teacher.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = !departmentFilter || teacher.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const totalPages = Math.ceil(filteredTeachers.length / PAGE_SIZE);
  const paginatedTeachers = filteredTeachers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleDelete = async () => {
    if (!teacherToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTeacher(teacherToDelete.id);
      showNotification('Teacher deleted successfully', 'success');
      setTeachers((prev) => prev.filter((t) => t.id !== teacherToDelete.id));
      setDeleteModalOpen(false);
      setTeacherToDelete(null);
    } catch (error) {
      showNotification('Failed to delete teacher', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (teacher: Teacher) => (
        <Link to={`/teachers/${teacher.id}`} className="table-link">
          {teacher.name}
        </Link>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
    },
    {
      key: 'department',
      label: 'Department',
      sortable: true,
    },
    {
      key: 'assigned_classes',
      label: 'Classes',
      render: (teacher: Teacher) => (
        <span>{teacher.assigned_classes.length} classes</span>
      ),
    },
    {
      key: 'submission_percentage',
      label: 'Submission Rate',
      sortable: true,
      render: (teacher: Teacher) => (
        <span
          style={{
            color:
              teacher.submission_percentage < 80
                ? 'var(--color-warning-600)'
                : 'var(--color-success-600)',
            fontWeight: 'var(--font-weight-semibold)',
          }}
        >
          {teacher.submission_percentage}%
        </span>
      ),
    },
    {
      key: 'is_class_teacher',
      label: 'Class Teacher',
      render: (teacher: Teacher) =>
        teacher.is_class_teacher ? (
          <Badge variant="primary">{teacher.class_teacher_of}</Badge>
        ) : (
          <span style={{ color: 'var(--color-text-muted)' }}>-</span>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '120px',
      render: (teacher: Teacher) => (
        <div className="flex gap-2">
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/teachers/${teacher.id}`);
            }}
            title="View"
          >
            <Eye size={16} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/teachers/${teacher.id}/edit`);
            }}
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              setTeacherToDelete(teacher);
              setDeleteModalOpen(true);
            }}
            title="Delete"
            style={{ color: 'var(--color-error-600)' }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Teachers</h1>
          <p className="page-subtitle">Manage teacher records and assignments</p>
        </div>
        <Link to="/teachers/new" className="btn btn-primary">
          <Plus size={16} />
          Add Teacher
        </Link>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters-row">
            <div className="search-input-wrapper">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="form-input search-input"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <select
              className="form-select"
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <DataTable
            columns={columns}
            data={paginatedTeachers}
            keyField="id"
            isLoading={isLoading}
            emptyMessage="No teachers found"
            onRowClick={(teacher) => navigate(`/teachers/${teacher.id}`)}
          />

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredTeachers.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Delete Teacher"
        message={`Are you sure you want to delete ${teacherToDelete?.name}? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
