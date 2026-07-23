import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Users, Eye, Edit, Trash2 } from 'lucide-react';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { StatusBadge } from '../../components/Badge';
import { ConfirmDialog } from '../../components/Modal';
import { getStudents, getClasses, deleteStudent } from '../../api-client';
import { Student, ClassOut } from '../../types';
import { useNotification } from '../../context/NotificationContext';

const PAGE_SIZE = 20;

export function StudentListPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const [studentsData, classesData] = await Promise.all([
        getStudents(),
        getClasses(),
      ]);
      setStudents(studentsData);
      setClasses(classesData);
    } catch (error) {
      showNotification('Failed to load students', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      !searchTerm ||
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.admission_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = !classFilter || student.class_id === classFilter;
    const matchesStatus = !statusFilter || student.status === statusFilter;
    return matchesSearch && matchesClass && matchesStatus;
  });

  const totalPages = Math.ceil(filteredStudents.length / PAGE_SIZE);
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleDelete = async () => {
    if (!studentToDelete) return;
    setIsDeleting(true);
    try {
      await deleteStudent(studentToDelete.id);
      showNotification('Student deleted successfully', 'success');
      setStudents((prev) => prev.filter((s) => s.id !== studentToDelete.id));
      setDeleteModalOpen(false);
      setStudentToDelete(null);
    } catch (error) {
      showNotification('Failed to delete student', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: 'admission_number',
      label: 'ID',
      sortable: true,
      width: '100px',
    },
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (student: Student) => (
        <Link to={`/students/${student.id}`} className="table-link">
          {student.name}
        </Link>
      ),
    },
    {
      key: 'class_name',
      label: 'Class',
      sortable: true,
      render: (student: Student) => `${student.class_name} - ${student.section}`,
    },
    {
      key: 'gender',
      label: 'Gender',
      sortable: true,
      render: (student: Student) => (
        <span style={{ textTransform: 'capitalize' }}>{student.gender}</span>
      ),
    },
    {
      key: 'attendance_percentage',
      label: 'Attendance',
      sortable: true,
      render: (student: Student) => (
        <span
          style={{
            color:
              student.attendance_percentage < 75
                ? 'var(--color-error-600)'
                : 'var(--color-success-600)',
            fontWeight: 'var(--font-weight-semibold)',
          }}
        >
          {student.attendance_percentage}%
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (student: Student) => <StatusBadge status={student.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '120px',
      render: (student: Student) => (
        <div className="flex gap-2">
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/students/${student.id}`);
            }}
            title="View"
          >
            <Eye size={16} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/students/${student.id}/edit`);
            }}
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              setStudentToDelete(student);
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
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage student records and information</p>
        </div>
        <div className="flex gap-2">
          <Link to="/students/import" className="btn btn-secondary">
            <Users size={16} />
            Bulk Import
          </Link>
          <Link to="/students/new" className="btn btn-primary">
            <Plus size={16} />
            Add Student
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters-row">
            <div className="search-input-wrapper">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="form-input search-input"
                placeholder="Search by name or ID..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <select
              className="form-select"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <DataTable
            columns={columns}
            data={paginatedStudents}
            keyField="id"
            isLoading={isLoading}
            emptyMessage="No students found"
            onRowClick={(student) => navigate(`/students/${student.id}`)}
          />

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredStudents.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Delete Student"
        message={`Are you sure you want to delete ${studentToDelete?.name}? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
