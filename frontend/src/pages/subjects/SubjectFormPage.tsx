import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Card } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { SubjectCreate } from '../../types';

export default function SubjectFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [fetchingSubject, setFetchingSubject] = useState(isEditing);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState<SubjectCreate>({
    name: '',
    code: '',
    weekly_periods: 1,
    assigned_classes: [],
  });

  useEffect(() => {
    if (isEditing && id) {
      const fetchSubject = async () => {
        try {
          const subject = await apiClient.getSubject(id);
          setFormData({
            name: subject.name,
            code: subject.code,
            weekly_periods: subject.weekly_periods,
            assigned_classes: subject.assigned_classes,
          });
        } catch (err) {
          setError('Failed to load subject data');
        } finally {
          setFetchingSubject(false);
        }
      };
      fetchSubject();
    }
  }, [id, isEditing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isEditing && id) {
        await apiClient.updateSubject(id, formData);
        setSuccess('Subject updated successfully');
      } else {
        await apiClient.createSubject(formData);
        setSuccess('Subject created successfully');
      }
      setTimeout(() => navigate('/subjects'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingSubject) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading subject...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isEditing ? 'Edit Subject' : 'Add Subject'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Subjects', path: '/subjects' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      />

      <Card style={{ maxWidth: 500 }}>
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <form onSubmit={handleSubmit} style={{ marginTop: error || success ? 'var(--space-4)' : 0 }}>
          <Input
            label="Subject Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Mathematics"
            required
          />
          <Input
            label="Subject Code"
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
            placeholder="e.g., MATH101"
            required
            disabled={isEditing}
          />
          <Input
            label="Weekly Periods"
            type="number"
            min="1"
            max="10"
            value={formData.weekly_periods}
            onChange={(e) => setFormData({ ...formData, weekly_periods: parseInt(e.target.value) || 1 })}
            required
          />

          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {isEditing ? 'Update Subject' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
