import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { teachersApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { TeacherCreate, TeacherUpdate, ApiError } from '../../types';

export function TeacherFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<TeacherCreate>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    employee_id: '',
    joining_date: new Date().toISOString().split('T')[0],
    phone: '',
    qualification: '',
    specialization: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      const fetchTeacher = async () => {
        try {
          const data = await teachersApi.get(id);
          setFormData({
            email: data.email,
            password: '',
            first_name: data.first_name,
            last_name: data.last_name,
            employee_id: data.employee_id,
            joining_date: data.joining_date,
            phone: data.phone || '',
            qualification: data.qualification || '',
            specialization: data.specialization || '',
          });
        } catch (err) {
          const error = err as ApiError;
          showError('Failed to load teacher', error.detail);
          navigate('/teachers');
        } finally {
          setLoading(false);
        }
      };
      fetchTeacher();
    }
  }, [id, navigate, showError]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev: TeacherCreate) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!isEdit && !formData.password) newErrors.password = 'Password is required';
    if (!isEdit && formData.password && formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (!formData.first_name) newErrors.first_name = 'First name is required';
    if (!formData.last_name) newErrors.last_name = 'Last name is required';
    if (!formData.employee_id) newErrors.employee_id = 'Employee ID is required';
    if (!formData.joining_date) newErrors.joining_date = 'Joining date is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        const updateData: TeacherUpdate = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          employee_id: formData.employee_id,
          phone: formData.phone || undefined,
          qualification: formData.qualification || undefined,
          specialization: formData.specialization || undefined,
        };
        await teachersApi.update(id, updateData);
        showSuccess('Teacher updated successfully');
      } else {
        await teachersApi.create(formData);
        showSuccess('Teacher created successfully');
      }
      navigate('/teachers');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save teacher', error.detail);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit Teacher' : 'Create Teacher'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Teachers', path: '/teachers' },
          { label: isEdit ? 'Edit' : 'Create' },
        ]}
      />

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit}>
            <h3 style={{ marginBottom: 'var(--space-4)', fontWeight: 600 }}>Account Information</h3>
            <div className="grid-2">
              <Input
                label="Email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
                disabled={isEdit}
              />
              {!isEdit && (
                <Input
                  label="Password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                />
              )}
            </div>

            <h3 style={{ marginTop: 'var(--space-6)', marginBottom: 'var(--space-4)', fontWeight: 600 }}>Personal Information</h3>
            <div className="grid-2">
              <Input
                label="First Name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                error={errors.first_name}
              />
              <Input
                label="Last Name"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                error={errors.last_name}
              />
            </div>
            <div className="grid-2 mt-4">
              <Input
                label="Phone"
                name="phone"
                value={formData.phone || ''}
                onChange={handleChange}
              />
              <Input
                label="Qualification"
                name="qualification"
                value={formData.qualification || ''}
                onChange={handleChange}
              />
            </div>
            <div className="mt-4">
              <Input
                label="Specialization"
                name="specialization"
                value={formData.specialization || ''}
                onChange={handleChange}
              />
            </div>

            <h3 style={{ marginTop: 'var(--space-6)', marginBottom: 'var(--space-4)', fontWeight: 600 }}>Employment Information</h3>
            <div className="grid-2">
              <Input
                label="Employee ID"
                name="employee_id"
                value={formData.employee_id}
                onChange={handleChange}
                error={errors.employee_id}
              />
              <Input
                label="Joining Date"
                type="date"
                name="joining_date"
                value={formData.joining_date}
                onChange={handleChange}
                error={errors.joining_date}
              />
            </div>

            <div className="flex gap-4 mt-6" style={{ justifyContent: 'flex-end' }}>
              <Link to="/teachers">
                <Button variant="secondary">Cancel</Button>
              </Link>
              <Button type="submit" loading={saving}>
                {isEdit ? 'Update Teacher' : 'Create Teacher'}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
