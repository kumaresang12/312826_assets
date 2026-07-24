import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, Book } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { subjectsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Subject, ApiError } from '../../types';

export function SubjectListPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { showError, showSuccess } = useNotifications();

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const data = await subjectsApi.list();
        setSubjects(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load subjects', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchSubjects();
  }, [showError]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await subjectsApi.delete(deleteTarget.id);
      setSubjects(subjects.filter(s => s.id !== deleteTarget.id));
      showSuccess('Subject deleted successfully');
      setDeleteTarget(null);
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to delete subject', error.detail);
    } finally {
      setDeleting(false);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'core': return 'primary';
      case 'elective': return 'warning';
      case 'extra_curricular': return 'secondary';
      default: return 'secondary';
    }
  };

  return (
    <div>
      <PageHeader
        title="Subjects"
        description="Manage academic subjects"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Subjects' }]}
        actions={
          <Link to="/subjects/new">
            <Button>
              <Plus size={16} />
              Add Subject
            </Button>
          </Link>
        }
      />

      <Card>
        <CardBody>
          {loading ? (
            <Loading />
          ) : subjects.length === 0 ? (
            <EmptyState
              icon={<Book size={64} />}
              title="No subjects yet"
              description="Create your first subject to get started"
              action={{ label: 'Add Subject', onClick: () => window.location.href = '/subjects/new' }}
            />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Subject Name</th>
                    <th>Code</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map(subject => (
                    <tr key={subject.id}>
                      <td style={{ fontWeight: 500 }}>{subject.name}</td>
                      <td>{subject.code}</td>
                      <td>
                        <Badge variant={getTypeColor(subject.type) as 'primary' | 'warning' | 'secondary'}>
                          {subject.type.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td>
                        <Badge variant={subject.is_active ? 'success' : 'danger'}>
                          {subject.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/subjects/${subject.id}`}>
                            <Button variant="ghost" size="sm" className="btn-icon">
                              <Eye size={16} />
                            </Button>
                          </Link>
                          <Link to={`/subjects/${subject.id}/edit`}>
                            <Button variant="ghost" size="sm" className="btn-icon">
                              <Edit size={16} />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="btn-icon"
                            onClick={() => setDeleteTarget(subject)}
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
          )}
        </CardBody>
      </Card>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Subject"
        message={`Are you sure you want to delete ${deleteTarget?.name}? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  );
}
