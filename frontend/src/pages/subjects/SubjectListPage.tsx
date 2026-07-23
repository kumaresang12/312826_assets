import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { ConfirmDialog } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { getSubjects, deleteSubject } from '../../api-client';
import { Subject } from '../../types';
import { useNotification } from '../../context/NotificationContext';

const PAGE_SIZE = 20;

export function SubjectListPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const data = await getSubjects();
      setSubjects(data);
    } catch (error) {
      showNotification('Failed to load subjects', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const filteredSubjects = subjects.filter(
    (subject) =>
      !searchTerm ||
      subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subject.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredSubjects.length / PAGE_SIZE);
  const paginatedSubjects = filteredSubjects.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleDelete = async () => {
    if (!subjectToDelete) return;
    setIsDeleting(true);
    try {
      await deleteSubject(subjectToDelete.id);
      showNotification('Subject deleted successfully', 'success');
      setSubjects((prev) => prev.filter((s) => s.id !== subjectToDelete.id));
      setDeleteModalOpen(false);
      setSubjectToDelete(null);
    } catch (error) {
      showNotification('Failed to delete subject', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: 'code',
      label: 'Code',
      sortable: true,
      width: '100px',
    },
    {
      key: 'name',
      label: 'Subject Name',
      sortable: true,
    },
    {
      key: 'assigned_classes',
      label: 'Assigned Classes',
      render: (subject: Subject) => (
        <span>{subject.assigned_classes.length} classes</span>
      ),
    },
    {
      key: 'assigned_teachers',
      label: 'Teachers',
      render: (subject: Subject) => (
        <span>{subject.assigned_teachers.length} teachers</span>
      ),
    },
    {
      key: 'weekly_periods',
      label: 'Periods/Week',
      sortable: true,
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '100px',
      render: (subject: Subject) => (
        <div className="flex gap-2">
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/subjects/${subject.id}/edit`);
            }}
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              setSubjectToDelete(subject);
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
          <h1 className="page-title">Subjects</h1>
          <p className="page-subtitle">Manage subjects and curriculum</p>
        </div>
        <Link to="/subjects/new" className="btn btn-primary">
          <Plus size={16} />
          Add Subject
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
                placeholder="Search by name or code..."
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
            data={paginatedSubjects}
            keyField="id"
            isLoading={isLoading}
            emptyMessage="No subjects found"
          />

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredSubjects.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Delete Subject"
        message={`Are you sure you want to delete ${subjectToDelete?.name}? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
