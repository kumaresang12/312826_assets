import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { parentsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { ParentCreate, ParentUpdate, Relationship, ApiError } from '../../types';

export function ParentFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const { showError, showSuccess } = useNotifications();

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<ParentCreate>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    relationship: 'father' as Relationship,
    phone: '',
    occupation: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      const fetchParent = async () => {
        try {
          const parent = await parentsApi.get(id);
          setFormData({
            email: parent.email,
            password: '',
            first_name: parent.first_name,
            last_name: parent.last_name,
            relationship: parent.relationship,
            phone: parent.phone || '',
            occupation: parent.occupation || '',
          });
        } catch (err) {
          const error = err as ApiError;
          showError('Failed to load parent', error.detail);
          navigate('/parents');
        } finally {
          setLoading(false);
        }
      };
      fetchParent();
    }
  }, [id, navigate, showError]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!isEditing && !formData.password) newErrors.password = 'Password is required';
    if (!formData.first_name) newErrors.first_name = 'First name is required';
    if (!formData.last_name) newErrors.last_name = 'Last name is required';
    if (!formData.relationship) newErrors.relationship = 'Relationship is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEditing && id) {
        const updateData: ParentUpdate = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          relationship: formData.relationship,
          phone: formData.phone || undefined,
          occupation: formData.occupation || undefined,
        };
        await parentsApi.update(id, updateData);
        showSuccess('Parent updated successfully');
      } else {
        await parentsApi.create(formData);
        showSuccess('Parent created successfully');
      }
      navigate('/parents');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save parent', error.detail);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      <PageHeader
        title={isEditing ? 'Edit Parent' : 'Add Parent'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Parents', path: '/parents' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      />

      <div style={{ maxWidth: 600 }}>
        <Card>
          <CardBody>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <Input
                  label="First Name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  error={errors.first_name}
                  required
                />
                <Input
                  label="Last Name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  error={errors.last_name}
                  required
                />
              </div>
              <div className="form-grid mt-4">
                <Input
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  error={errors.email}
                  required
                  disabled={isEditing}
                />
                {!isEditing && (
                  <Input
                    label="Password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    error={errors.password}
                    required
                  />
                )}
              </div>
              <div className="form-grid mt-4">
                <Select
                  label="Relationship"
                  name="relationship"
                  value={formData.relationship}
                  onChange={handleChange}
                  error={errors.relationship}
                  required
                  options={[
                    { value: 'father', label: 'Father' },
                    { value: 'mother', label: 'Mother' },
                    { value: 'guardian', label: 'Guardian' },
                  ]}
                />
                <Input
                  label="Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
              <div className="mt-4">
                <Input
                  label="Occupation"
                  name="occupation"
                  value={formData.occupation}
                  onChange={handleChange}
                />
              </div>

              <div className="flex gap-4 mt-6">
                <Button type="submit" loading={saving}>
                  {isEditing ? 'Update Parent' : 'Create Parent'}
                </Button>
                <Button type="button" variant="secondary" onClick={() => navigate('/parents')}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
