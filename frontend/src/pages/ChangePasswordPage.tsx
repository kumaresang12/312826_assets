import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { Card, CardBody } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useNotifications } from '../contexts/NotificationContext';
import { authApi } from '../api-client';
import type { ApiError } from '../types';

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.current_password) newErrors.current_password = 'Current password is required';
    if (!formData.new_password) newErrors.new_password = 'New password is required';
    if (formData.new_password.length < 8) newErrors.new_password = 'Password must be at least 8 characters';
    if (formData.new_password !== formData.confirm_password) newErrors.confirm_password = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await authApi.changePassword({
        current_password: formData.current_password,
        new_password: formData.new_password,
      });
      showSuccess('Password changed successfully');
      navigate('/profile');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to change password', error.detail);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Change Password"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Profile', path: '/profile' },
          { label: 'Change Password' },
        ]}
      />

      <div style={{ maxWidth: 500 }}>
        <Card>
          <CardBody>
            <form onSubmit={handleSubmit}>
              <Input
                label="Current Password"
                type="password"
                name="current_password"
                value={formData.current_password}
                onChange={handleChange}
                error={errors.current_password}
              />
              <div className="mt-4">
                <Input
                  label="New Password"
                  type="password"
                  name="new_password"
                  value={formData.new_password}
                  onChange={handleChange}
                  error={errors.new_password}
                />
              </div>
              <div className="mt-4">
                <Input
                  label="Confirm New Password"
                  type="password"
                  name="confirm_password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  error={errors.confirm_password}
                />
              </div>
              <div className="mt-4">
                <Button type="submit" fullWidth loading={saving}>
                  Change Password
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
