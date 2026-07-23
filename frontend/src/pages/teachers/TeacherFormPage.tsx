import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Card } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { TeacherCreate } from '../../types';

export default function TeacherFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [fetchingTeacher, setFetchingTeacher] = useState(isEditing);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState<TeacherCreate>({
    name: '',
    email: '',
    phone: '',
    department: '',
    assigned_classes: [],
    assigned_subjects: [],
  });

  useEffect(() => {
    if (isEditing && id) {
      const fetchTeacher = async () => {
        try {
          const teacher = await apiClient.getTeacher(id);
          setFormData({
            name: teacher.name,
            email: teacher.email,
            phone: teacher.phone,
            department: teacher.department,
            assigned_classes: teacher.assigned_classes,
            assigned_subjects: teacher.assigned_subjects,
          });
        } catch (err) {
          setError('Failed to load teacher data');
        } finally {
          setFetchingTeacher(false);
        }
      };
      fetchTeacher();
    }
  }, [id, isEditing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isEditing && id) {
        await apiClient.updateTeacher(id, formData);
        setSuccess('Teacher updated successfully');
        setTimeout(() => navigate('/teachers'), 1500);
      } else {
        await apiClient.createTeacher(formData);
        setSuccess('Teacher created successfully');
        setTimeout(() => navigate('/teachers'), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingTeacher) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading teacher...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isEditing ? 'Edit Teacher' : 'Add Teacher'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Teachers', path: '/teachers' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      />

      <Card style={{ maxWidth: 600 }}>
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <form onSubmit={handleSubmit} style={{ marginTop: error || success ? 'var(--space-4)' : 0 }}>
          <Input
            label="Full Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          <div className="form-row">
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <Input
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>
          <Input
            label="Department"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            required
          />

          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {isEditing ? 'Update Teacher' : 'Create Teacher'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
