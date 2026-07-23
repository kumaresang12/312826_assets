import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import { Card } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { ClassCreate, Teacher } from '../../types';

export default function ClassFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingClass, setFetchingClass] = useState(isEditing);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState<ClassCreate>({
    name: '',
    sections: ['A'],
    academic_year: '2024-25',
    class_teacher_id: '',
  });
  const [sectionsInput, setSectionsInput] = useState('A');

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const response = await apiClient.getTeachers({ page_size: 100 });
        setTeachers(response.items);
      } catch (err) {
        console.error('Failed to fetch teachers:', err);
      }
    };
    fetchTeachers();
  }, []);

  useEffect(() => {
    if (isEditing && id) {
      const fetchClass = async () => {
        try {
          const cls = await apiClient.getClass(id);
          setFormData({
            name: cls.name,
            sections: cls.sections,
            academic_year: cls.academic_year,
            class_teacher_id: cls.class_teacher_id || '',
          });
          setSectionsInput(cls.sections.join(', '));
        } catch (err) {
          setError('Failed to load class data');
        } finally {
          setFetchingClass(false);
        }
      };
      fetchClass();
    }
  }, [id, isEditing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const sections = sectionsInput.split(',').map(s => s.trim()).filter(Boolean);
    const dataToSubmit = { ...formData, sections };

    try {
      if (isEditing && id) {
        await apiClient.updateClass(id, dataToSubmit);
        setSuccess('Class updated successfully');
      } else {
        await apiClient.createClass(dataToSubmit);
        setSuccess('Class created successfully');
      }
      setTimeout(() => navigate('/classes'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingClass) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading class...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isEditing ? 'Edit Class' : 'Add Class'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Classes', path: '/classes' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      />

      <Card style={{ maxWidth: 500 }}>
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <form onSubmit={handleSubmit} style={{ marginTop: error || success ? 'var(--space-4)' : 0 }}>
          <Input
            label="Class Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Class 10"
            required
          />
          <Input
            label="Sections"
            value={sectionsInput}
            onChange={(e) => setSectionsInput(e.target.value)}
            placeholder="e.g., A, B, C"
            hint="Separate multiple sections with commas"
            required
          />
          <Input
            label="Academic Year"
            value={formData.academic_year}
            onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
            placeholder="e.g., 2024-25"
            required
          />
          <Select
            label="Class Teacher"
            options={[
              { value: '', label: 'Select teacher (optional)' },
              ...teachers.map(t => ({ value: t.id, label: t.name })),
            ]}
            value={formData.class_teacher_id || ''}
            onChange={(e) => setFormData({ ...formData, class_teacher_id: e.target.value })}
          />

          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {isEditing ? 'Update Class' : 'Create Class'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
