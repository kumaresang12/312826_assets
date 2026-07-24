import React, { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { authApi } from '../api-client';
import type { ApiError } from '../types';

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { showError, showSuccess } = useNotifications();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authApi.updateProfile({
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone || undefined,
      });
      updateUser(updated);
      showSuccess('Profile updated successfully');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to update profile', error.detail);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Manage your account information"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Profile' }]}
      />

      <div className="grid-2">
        <Card>
          <CardHeader>Personal Information</CardHeader>
          <CardBody>
            <form onSubmit={handleSubmit}>
              <div className="grid-2">
                <Input
                  label="First Name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                />
                <Input
                  label="Last Name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                />
              </div>
              <div className="mt-4">
                <Input
                  label="Email"
                  value={user?.email || ''}
                  disabled
                />
              </div>
              <div className="mt-4">
                <Input
                  label="Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
              <div className="mt-4">
                <Input
                  label="Role"
                  value={user?.role || ''}
                  disabled
                />
              </div>
              <div className="mt-4" style={{ textAlign: 'right' }}>
                <Button type="submit" loading={saving}>
                  Save Changes
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Account Status</CardHeader>
          <CardBody>
            <div className="flex flex-col gap-4">
              <div>
                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Account Status</div>
                <div style={{ fontWeight: 500, color: user?.is_active ? 'var(--color-success-600)' : 'var(--color-danger-600)' }}>
                  {user?.is_active ? 'Active' : 'Inactive'}
                </div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Email Verified</div>
                <div style={{ fontWeight: 500, color: user?.is_verified ? 'var(--color-success-600)' : 'var(--color-warning-600)' }}>
                  {user?.is_verified ? 'Verified' : 'Pending Verification'}
                </div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Member Since</div>
                <div style={{ fontWeight: 500 }}>
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
