import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { Subject } from '../../types';

export default function SubjectListPage() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const data = await apiClient.getSubjects();
        setSubjects(data);
      } catch (error) {
        console.error('Failed to fetch subjects:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSubjects();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiClient.deleteSubject(deleteId);
      setSubjects(subjects.filter(s => s.id !== deleteId));
      setDeleteId(null);
    } catch (error) {
      console.error('Failed to delete subject:', error);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Subject Name', sortable: true },
    {
      key: 'code',
      label: 'Code',
      render: (subject: Subject) => (
        <Badge variant="default">{subject.code}</Badge>
      ),
    },
    {
      key: 'weekly_periods',
      label: 'Weekly Periods',
      render: (subject: Subject) => (
        <Badge variant="primary">{subject.weekly_periods}</Badge>
      ),
    },
    {
      key: 'assigned_teachers',
      label: 'Teachers',
      render: (subject: Subject) => subject.assigned_teachers.join(', ') || 'None',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (subject: Subject) => (
        <div className="table-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Edit size={16} />}
            onClick={() => navigate(`/subjects/${subject.id}/edit`)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={16} />}
            onClick={() => setDeleteId(subject.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Subjects"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Subjects' },
        ]}
        actions={
          <Link to="/subjects/new">
            <Button icon={<Plus size={16} />}>Add Subject</Button>
          </Link>
        }
      />

      <div className="table-container">
        <Table
          columns={columns}
          data={subjects}
          keyExtractor={(s) => s.id}
          loading={loading}
          emptyMessage="No subjects found"
        />
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Subject"
        message="Are you sure you want to delete this subject?"
        confirmLabel="Delete"
        loading={deleting}
      />
    </>
  );
}
