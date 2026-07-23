import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2, Users } from 'lucide-react';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Modal, ConfirmDialog } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { getClasses, getStudents, deleteClass } from '../../api-client';
import { ClassOut, Student } from '../../types';
import { useNotification } from '../../context/NotificationContext';

const PAGE_SIZE = 20;

export function ClassListPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [classToDelete, setClassToDelete] = useState<ClassOut | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [studentsModalOpen, setStudentsModalOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassOut | null>(null);
  const [classStudents, setClassStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const data = await getClasses();
      setClasses(data);
    } catch (error) {
      showNotification('Failed to load classes', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const filteredClasses = classes.filter((cls) =>
    !searchTerm || cls.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredClasses.length / PAGE_SIZE);
  const paginatedClasses = filteredClasses.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleDelete = async () => {
    if (!classToDelete) return;
    setIsDeleting(true);
    try {
      await deleteClass(classToDelete.id);
      showNotification('Class deleted successfully', 'success');
      setClasses((prev) => prev.filter((c) => c.id !== classToDelete.id));
      setDeleteModalOpen(false);
      setClassToDelete(null);
    } catch (error) {
      showNotification('Failed to delete class', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleViewStudents = async (cls: ClassOut) => {
    setSelectedClass(cls);
    setStudentsModalOpen(true);
    setLoadingStudents(true);
    try {
      const students = await getStudents({ class_id: cls.id });
      setClassStudents(students);
    } catch (error) {
      showNotification('Failed to load students', 'error');
    } finally {
      setLoadingStudents(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Class Name',
      sortable: true,
    },
    {
      key: 'sections',
      label: 'Sections',
      render: (cls: ClassOut) => (
        <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
          {cls.sections.map((section) => (
            <Badge key={section} variant="gray">
              {section}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'class_teacher_name',
      label: 'Class Teacher',
      render: (cls: ClassOut) =>
        cls.class_teacher_name || (
          <span style={{ color: 'var(--color-text-muted)' }}>Not Assigned</span>
        ),
    },
    {
      key: 'student_count',
      label: 'Students',
      sortable: true,
      render: (cls: ClassOut) => (
        <button
          className="btn btn-ghost btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            handleViewStudents(cls);
          }}
        >
          <Users size={14} />
          {cls.student_count}
        </button>
      ),
    },
    {
      key: 'academic_year',
      label: 'Academic Year',
      sortable: true,
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '100px',
      render: (cls: ClassOut) => (
        <div className="flex gap-2">
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/classes/${cls.id}/edit`);
            }}
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              setClassToDelete(cls);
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
          <h1 className="page-title">Classes</h1>
          <p className="page-subtitle">Manage classes and sections</p>
        </div>
        <Link to="/classes/new" className="btn btn-primary">
          <Plus size={16} />
          Add Class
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
                placeholder="Search by class name..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            data={paginatedClasses}
            keyField="id"
            isLoading={isLoading}
            emptyMessage="No classes found"
          />

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredClasses.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Delete Class"
        message={`Are you sure you want to delete ${classToDelete?.name}? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />

      <Modal
        isOpen={studentsModalOpen}
        onClose={() => setStudentsModalOpen(false)}
        title={`Students in ${selectedClass?.name || ''}`}
        size="lg"
      >
        {loadingStudents ? (
          <div className="loading-container">
            <div className="spinner" />
          </div>
        ) : classStudents.length === 0 ? (
          <div className="empty-state">
            <p>No students in this class</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Section</th>
                <th>Attendance</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((student) => (
                <tr key={student.id}>
                  <td>{student.admission_number}</td>
                  <td>
                    <Link to={`/students/${student.id}`}>{student.name}</Link>
                  </td>
                  <td>{student.section}</td>
                  <td
                    style={{
                      color:
                        student.attendance_percentage < 75
                          ? 'var(--color-error-600)'
                          : 'var(--color-success-600)',
                    }}
                  >
                    {student.attendance_percentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Modal>
    </div>
  );
}
