import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, Users } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { classesApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Class, Section, ApiError } from '../../types';

export function ClassListPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Class | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { showError, showSuccess } = useNotifications();

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await classesApi.list();
        setClasses(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load classes', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchClasses();
  }, [showError]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await classesApi.delete(deleteTarget.id);
      setClasses(classes.filter(c => c.id !== deleteTarget.id));
      showSuccess('Class deleted successfully');
      setDeleteTarget(null);
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to delete class', error.detail);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Classes"
        description="Manage classes and sections"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Classes' }]}
        actions={
          <Link to="/classes/new">
            <Button>
              <Plus size={16} />
              Add Class
            </Button>
          </Link>
        }
      />

      <Card>
        <CardBody>
          {loading ? (
            <Loading />
          ) : classes.length === 0 ? (
            <EmptyState
              icon={<Users size={64} />}
              title="No classes yet"
              description="Create your first class to get started"
              action={{ label: 'Add Class', onClick: () => window.location.href = '/classes/new' }}
            />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Class Name</th>
                    <th>Grade Level</th>
                    <th>Sections</th>
                    <th>Total Students</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map(cls => (
                    <tr key={cls.id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{cls.name}</div>
                      </td>
                      <td>{cls.grade_level}</td>
                      <td>
                        <div className="flex gap-1 flex-wrap">
                          {cls.sections.map((section: Section) => (
                            <Badge key={section.id} variant="primary">
                              {section.name}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td>
                        {cls.sections.reduce((sum: number, s: Section) => sum + (s.student_count || 0), 0)}
                      </td>
                      <td>
                        <Badge variant={cls.is_active ? 'success' : 'danger'}>
                          {cls.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/classes/${cls.id}`}>
                            <Button variant="ghost" size="sm" className="btn-icon">
                              <Eye size={16} />
                            </Button>
                          </Link>
                          <Link to={`/classes/${cls.id}/edit`}>
                            <Button variant="ghost" size="sm" className="btn-icon">
                              <Edit size={16} />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="btn-icon"
                            onClick={() => setDeleteTarget(cls)}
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
        title="Delete Class"
        message={`Are you sure you want to delete ${deleteTarget?.name}? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  );
}
