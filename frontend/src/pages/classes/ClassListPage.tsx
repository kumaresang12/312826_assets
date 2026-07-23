import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { Class } from '../../types';

export default function ClassListPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await apiClient.getClasses();
        setClasses(data);
      } catch (error) {
        console.error('Failed to fetch classes:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchClasses();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiClient.deleteClass(deleteId);
      setClasses(classes.filter(c => c.id !== deleteId));
      setDeleteId(null);
    } catch (error) {
      console.error('Failed to delete class:', error);
      alert('Cannot delete class with active students');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Class Name', sortable: true },
    {
      key: 'sections',
      label: 'Sections',
      render: (cls: Class) => cls.sections.join(', '),
    },
    { key: 'class_teacher_name', label: 'Class Teacher' },
    {
      key: 'student_count',
      label: 'Students',
      render: (cls: Class) => (
        <Badge variant="primary">{cls.student_count}</Badge>
      ),
    },
    { key: 'academic_year', label: 'Academic Year' },
    {
      key: 'actions',
      label: 'Actions',
      render: (cls: Class) => (
        <div className="table-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Edit size={16} />}
            onClick={() => navigate(`/classes/${cls.id}/edit`)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={16} />}
            onClick={() => setDeleteId(cls.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Classes"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Classes' },
        ]}
        actions={
          <Link to="/classes/new">
            <Button icon={<Plus size={16} />}>Add Class</Button>
          </Link>
        }
      />

      <div className="table-container">
        <Table
          columns={columns}
          data={classes}
          keyExtractor={(c) => c.id}
          loading={loading}
          emptyMessage="No classes found"
        />
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Class"
        message="Are you sure you want to delete this class? This action cannot be undone."
        confirmLabel="Delete"
        loading={deleting}
      />
    </>
  );
}
