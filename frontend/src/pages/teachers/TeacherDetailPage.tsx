import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Edit, ArrowLeft } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Spinner';
import { teachersApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Teacher, TeacherAssignment, ApiError } from '../../types';

export function TeacherDetailPage() {
  const { id } = useParams();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    if (!id) return;
    
    const fetchTeacher = async () => {
      try {
        const data = await teachersApi.get(id);
        setTeacher(data);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load teacher', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchTeacher();
  }, [id, showError]);

  if (loading) return <Loading />;
  if (!teacher) return <div>Teacher not found</div>;

  return (
    <div>
      <PageHeader
        title={`${teacher.first_name} ${teacher.last_name}`}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Teachers', path: '/teachers' },
          { label: teacher.first_name },
        ]}
        actions={
          <div className="flex gap-2">
            <Link to="/teachers">
              <Button variant="secondary">
                <ArrowLeft size={16} />
                Back
              </Button>
            </Link>
            <Link to={`/teachers/${id}/edit`}>
              <Button>
                <Edit size={16} />
                Edit
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid-2 gap-4">
        <Card>
          <CardHeader>Personal Information</CardHeader>
          <CardBody>
            <div className="info-grid">
              <div className="info-item">
                <div className="info-label">Full Name</div>
                <div className="info-value">{teacher.first_name} {teacher.last_name}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Email</div>
                <div className="info-value">{teacher.email}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Employee ID</div>
                <div className="info-value">{teacher.employee_id}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Phone</div>
                <div className="info-value">{teacher.phone || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Qualification</div>
                <div className="info-value">{teacher.qualification || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Specialization</div>
                <div className="info-value">{teacher.specialization || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Joining Date</div>
                <div className="info-value">{teacher.joining_date}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Status</div>
                <div className="info-value">
                  <Badge variant={teacher.is_active ? 'success' : 'danger'}>
                    {teacher.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Class Assignments</CardHeader>
          <CardBody>
            {teacher.assignments && teacher.assignments.length > 0 ? (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Section</th>
                      <th>Subject</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacher.assignments.map((assignment: TeacherAssignment, index: number) => (
                      <tr key={index}>
                        <td>{assignment.class_id}</td>
                        <td>{assignment.section_id}</td>
                        <td>{assignment.subject_id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-muted">No class assignments yet</div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
