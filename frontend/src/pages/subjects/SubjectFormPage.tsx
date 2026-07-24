import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { subjectsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { SubjectCreate, SubjectUpdate, SubjectType, ApiError } from '../../types';

export function SubjectFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<SubjectCreate>({
    name: '',
    code: '',
    type: 'core',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      const fetchSubject = async () => {
        try {
          const data = await subjectsApi.get(id);
          setFormData({
            name: data.name,
            code: data.code,
            type: data.type,
          });
        } catch (err) {
          const error = err as ApiError;
          showError('Failed to load subject', error.detail);
          navigate('/subjects');
        } finally {
          setLoading(false);
        }
      };
      fetchSubject();
    }
  }, [id, navigate, showError]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: SubjectCreate) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name) newErrors.name = 'Subject name is required';
    if (!formData.code) newErrors.code = 'Subject code is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        const updateData: SubjectUpdate = {
          name: formData.name,
          code: formData.code,
          type: formData.type as SubjectType,
        };
        await subjectsApi.update(id, updateData);
        showSuccess('Subject updated successfully');
      } else {
        await subjectsApi.create(formData);
        showSuccess('Subject created successfully');
      }
      navigate('/subjects');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save subject', error.detail);
    } finally {
      setSaving(false);
    }
  };

  const typeOptions = [
    { value: 'core', label: 'Core' },
    { value: 'elective', label: 'Elective' },
    { value: 'extra_curricular', label: 'Extra Curricular' },
  ];

  if (loading) return <Loading />;

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit Subject' : 'Create Subject'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Subjects', path: '/subjects' },
          { label: isEdit ? 'Edit' : 'Create' },
        ]}
      />

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <Input
                label="Subject Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="e.g., Mathematics"
              />
              <Input
                label="Subject Code"
                name="code"
                value={formData.code}
                onChange={handleChange}
                error={errors.code}
                placeholder="e.g., MATH101"
              />
            </div>

            <div className="mt-4">
              <Select
                label="Type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                options={typeOptions}
              />
            </div>

            <div className="flex gap-4 mt-6" style={{ justifyContent: 'flex-end' }}>
              <Link to="/subjects">
                <Button variant="secondary">Cancel</Button>
              </Link>
              <Button type="submit" loading={saving}>
                {isEdit ? 'Update Subject' : 'Create Subject'}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
