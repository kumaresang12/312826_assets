import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Edit, Mail, Phone, Briefcase, Users } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { Badge } from '../../components/ui/Badge';
import { parentsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Parent, ApiError } from '../../types';

export function ParentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [parent, setParent] = useState<Parent | null>(null);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchParent = async () => {
      if (!id) return;
      try {
        const data = await parentsApi.get(id);
        setParent(data);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load parent', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchParent();
  }, [id, showError]);

  if (loading) return <Loading />;
  if (!parent) return <div>Parent not found</div>;

  return (
    <div>
      <PageHeader
        title={`${parent.first_name} ${parent.last_name}`}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Parents', path: '/parents' },
          { label: `${parent.first_name} ${parent.last_name}` },
        ]}
        actions={
          <Link to={`/parents/${parent.id}/edit`}>
            <Button><Edit size={16} /> Edit</Button>
          </Link>
        }
      />

      <div className="dashboard-grid">
        <Card>
          <CardHeader>Parent Information</CardHeader>
          <CardBody>
            <div className="info-list">
              <div className="info-item">
                <Mail size={16} />
                <span>{parent.email}</span>
              </div>
              {parent.phone && (
                <div className="info-item">
                  <Phone size={16} />
                  <span>{parent.phone}</span>
                </div>
              )}
              <div className="info-item">
                <Users size={16} />
                <span style={{ textTransform: 'capitalize' }}>{parent.relationship}</span>
              </div>
              {parent.occupation && (
                <div className="info-item">
                  <Briefcase size={16} />
                  <span>{parent.occupation}</span>
                </div>
              )}
            </div>

            <div className="mt-4">
              <Badge variant={parent.is_active ? 'success' : 'danger'}>
                {parent.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Linked Students</CardHeader>
          <CardBody>
            {parent.linked_students.length === 0 ? (
              <p className="text-muted">No students linked</p>
            ) : (
              <ul className="linked-list">
                {parent.linked_students.map((student, index) => (
                  <li key={index} className="linked-item">
                    <Link to={`/students/${student.student_id}`} className="link">
                      {student.student_name}
                    </Link>
                    {student.is_primary && (
                      <Badge variant="primary" size="sm">Primary</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
