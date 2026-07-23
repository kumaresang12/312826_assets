import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { api } from '../../api-client';
import type { Subject } from '../../types';
import type { Column } from '../../components/common/DataTable';
import DataTable from '../../components/common/DataTable';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

export default function SubjectsListPage() {
  const { showToast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    setIsLoading(true);
    try {
      const response = await api.getSubjects();
      setSubjects(response.items || []);
    } catch (error) {
      console.error('Failed to fetch subjects:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await api.deleteSubject(deleteId);
      showToast('success', 'Success', 'Subject deleted');
      fetchSubjects();
    } catch (error) {
      showToast('error', 'Error', 'Failed to delete subject');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const columns: Column<Subject>[] = [
    { key: 'name', header: 'Subject Name', sortable: true },
    { key: 'code', header: 'Code', sortable: true },
    {
      key: 'weekly_periods',
      header: 'Weekly Periods',
      render: (s) => <span>{s.weekly_periods || '-'}</span>,
    },
    {
      key: 'assigned_classes',
      header: 'Classes',
      render: (s) => <span>{s.assigned_classes?.length || 0}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex gap-2">
          <Link to={`/subjects/${s.id}/edit`} className="btn btn-ghost btn-sm">
            <Edit size={14} />
          </Link>
          <button className="btn btn-ghost btn-sm" onClick={() => setDeleteId(s.id)}>
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subjects</h1>
          <p className="page-subtitle">Manage subjects</p>
        </div>
        <Link to="/subjects/new" className="btn btn-primary">
          <Plus size={16} />
          Add Subject
        </Link>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <DataTable<Subject>
            columns={columns}
            data={subjects}
            keyField="id"
            emptyMessage="No subjects found"
          />
        </div>
      </div>
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Subject"
        message="Are you sure?"
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
