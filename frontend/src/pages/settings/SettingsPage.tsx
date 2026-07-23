import { useState, useEffect } from 'react';
import { apiClient } from '../../api-client';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Card, CardHeader } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { Settings } from '../../types';

export default function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await apiClient.getSettings();
        setSettings(data);
      } catch (err) {
        setError('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      await apiClient.updateSettings(settings);
      setSuccess('Settings saved successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading settings...</span>
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <>
        <PageHeader title="Settings" />
        <Card>
          <div className="empty-state">
            <h3 className="empty-state-title">Access Denied</h3>
            <p className="empty-state-description">Only administrators can access system settings.</p>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Settings"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Settings' },
        ]}
      />

      {error && <Alert variant="error" style={{ marginBottom: 'var(--space-4)' }}>{error}</Alert>}
      {success && <Alert variant="success" style={{ marginBottom: 'var(--space-4)' }}>{success}</Alert>}

      {settings && (
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-6)' }}>
            <Card>
              <CardHeader title="School Information" />
              <Input
                label="School Name"
                value={settings.school_name}
                onChange={(e) => setSettings({ ...settings, school_name: e.target.value })}
                required
              />
              <Input
                label="School Address"
                value={settings.school_address}
                onChange={(e) => setSettings({ ...settings, school_address: e.target.value })}
                required
              />
              <Input
                label="Academic Year"
                value={settings.academic_year}
                onChange={(e) => setSettings({ ...settings, academic_year: e.target.value })}
                placeholder="e.g., 2024-25"
                required
              />
            </Card>

            <Card>
              <CardHeader title="Attendance Settings" />
              <Input
                label="Attendance Lock Time"
                type="time"
                value={settings.attendance_lock_time}
                onChange={(e) => setSettings({ ...settings, attendance_lock_time: e.target.value })}
                hint="Attendance cannot be submitted after this time"
              />
              <Input
                label="Late Threshold (minutes)"
                type="number"
                min="0"
                max="60"
                value={settings.late_threshold_minutes}
                onChange={(e) => setSettings({ ...settings, late_threshold_minutes: parseInt(e.target.value) || 0 })}
                hint="Students arriving after this many minutes are marked late"
              />
              <Input
                label="Low Attendance Threshold (%)"
                type="number"
                min="0"
                max="100"
                value={settings.low_attendance_threshold}
                onChange={(e) => setSettings({ ...settings, low_attendance_threshold: parseFloat(e.target.value) || 0 })}
                hint="Alert threshold for low attendance"
              />
            </Card>
          </div>

          <div style={{ marginTop: 'var(--space-6)', display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" loading={saving}>
              Save Settings
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
