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
import { teachersApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Teacher, ApiError } from '../../types';

export function TeacherListPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { showError, showSuccess } = useNotifications();

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const data = await teachersApi.list();
        setTeachers(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load teachers', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchTeachers();
  }, [showError]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teachersApi.delete(deleteTarget.id);
      setTeachers(teachers.filter(t => t.id !== deleteTarget.id));
      showSuccess('Teacher deleted successfully');
      setDeleteTarget(null);
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to delete teacher', error.detail);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Teachers"
        description="Manage teacher records"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Teachers' }]}
        actions={
          <Link to="/teachers/new">
            <Button>
              <Plus size={16} />
              Add Teacher
            </Button>
          </Link>
        }
      />

      <Card>
        <CardBody>
          {loading ? (
            <Loading />
          ) : teachers.length === 0 ? (
            <EmptyState
              icon={<Users size={64} />}
              title="No teachers yet"
              description="Add your first teacher to get started"
              action={{ label: 'Add Teacher', onClick: () => window.location.href = '/teachers/new' }}
            />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Qualification</th>
                    <th>Assignments</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map(teacher => (
                    <tr key={teacher.id}>
                      <td>{teacher.employee_id}</td>
                      <td style={{ fontWeight: 500 }}>{teacher.first_name} {teacher.last_name}</td>
                      <td>{teacher.email}</td>
                      <td>{teacher.qualification || '-'}</td>
                      <td>{teacher.assignments?.length || 0}</td>
                      <td>
                        <Badge variant={teacher.is_active ? 'success' : 'danger'}>
                          {teacher.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/teachers/${teacher.id}`}>
                            <Button variant="ghost" size="sm" className="btn-icon">
                              <Eye size={16} />
                            </Button>
                          </Link>
                          <Link to={`/teachers/${teacher.id}/edit`}>
                            <Button variant="ghost" size="sm" className="btn-icon">
                              <Edit size={16} />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="btn-icon"
                            onClick={() => setDeleteTarget(teacher)}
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
        title="Delete Teacher"
        message={`Are you sure you want to delete ${deleteTarget?.first_name} ${deleteTarget?.last_name}? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  );
}
