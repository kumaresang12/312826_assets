import { useState, useEffect } from 'react';
import { User, Mail, Save } from 'lucide-react';
import { apiClient } from '../../api-client';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Card, CardHeader } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import Badge from '../../components/common/Badge';
import type { User as UserType } from '../../types';

export default function ProfilePage() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await apiClient.getCurrentUser();
        setProfile(data);
        setFormData({
          name: data.name,
          email: data.email,
        });
      } catch (err) {
        setError('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      await apiClient.updateProfile(formData);
      setSuccess('Profile updated successfully');
      if (refreshUser) {
        refreshUser();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading profile...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="My Profile"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Profile' },
        ]}
      />

      {error && <Alert variant="error" style={{ marginBottom: 'var(--space-4)' }}>{error}</Alert>}
      {success && <Alert variant="success" style={{ marginBottom: 'var(--space-4)' }}>{success}</Alert>}

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 'var(--space-6)' }}>
        <Card>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 100,
              height: 100,
              borderRadius: '50%',
              background: 'var(--color-primary-100)',
              color: 'var(--color-primary-700)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 'var(--font-size-3xl)',
              fontWeight: 'var(--font-weight-bold)',
              margin: '0 auto var(--space-4)',
            }}>
              {profile?.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
            </div>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-2)' }}>
              {profile?.name}
            </h2>
            <Badge variant="primary" style={{ marginBottom: 'var(--space-4)' }}>
              {profile?.role.charAt(0).toUpperCase()}{profile?.role.slice(1)}
            </Badge>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', textAlign: 'left', marginTop: 'var(--space-6)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <Mail size={16} style={{ color: 'var(--color-gray-400)' }} />
                <span style={{ fontSize: 'var(--font-size-sm)' }}>{profile?.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <User size={16} style={{ color: 'var(--color-gray-400)' }} />
                <span style={{ fontSize: 'var(--font-size-sm)', textTransform: 'capitalize' }}>
                  Status: <Badge variant={profile?.status === 'active' ? 'success' : 'default'}>{profile?.status}</Badge>
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Edit Profile" />
          <form onSubmit={handleSubmit}>
            <Input
              label="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              disabled
              hint="Email cannot be changed"
            />

            <div style={{ marginTop: 'var(--space-6)' }}>
              <Button type="submit" loading={saving} icon={<Save size={16} />}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
