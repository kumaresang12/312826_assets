import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { getSettings, updateSettings } from '../api-client';
import { Settings, SettingsUpdate } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function SettingsPage() {
  const { showToast } = useNotification();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await getSettings();
      setSettings(data);
    } catch (error) {
      console.error('Failed to load settings:', error);
      showToast('error', 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setSettings((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [name]: type === 'number' ? parseFloat(value) : value,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setIsSaving(true);
    try {
      const updateData: SettingsUpdate = {
        school_name: settings.school_name,
        attendance_lock_time: settings.attendance_lock_time,
        late_threshold_minutes: settings.late_threshold_minutes,
        low_attendance_threshold: settings.low_attendance_threshold,
      };
      await updateSettings(updateData);
      showToast('success', 'Settings saved', 'Your settings have been updated');
    } catch (error) {
      showToast('error', 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="empty-state">
        <h3>Failed to load settings</h3>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure system preferences and policies</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">School Information</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">School Name</label>
                <input
                  type="text"
                  name="school_name"
                  className="form-input"
                  value={settings.school_name}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year</label>
                <input
                  type="text"
                  className="form-input"
                  value={settings.academic_year}
                  disabled
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">School Address</label>
              <input
                type="text"
                className="form-input"
                value={settings.school_address}
                disabled
              />
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Attendance Policies</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Attendance Lock Time</label>
                <input
                  type="time"
                  name="attendance_lock_time"
                  className="form-input"
                  value={settings.attendance_lock_time}
                  onChange={handleChange}
                />
                <p className="form-help">
                  Teachers cannot submit attendance after this time
                </p>
              </div>
              <div className="form-group">
                <label className="form-label">Late Threshold (minutes)</label>
                <input
                  type="number"
                  name="late_threshold_minutes"
                  className="form-input"
                  value={settings.late_threshold_minutes}
                  onChange={handleChange}
                  min="1"
                  max="60"
                />
                <p className="form-help">
                  Minutes after class start to mark as "late"
                </p>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Low Attendance Threshold (%)</label>
              <input
                type="number"
                name="low_attendance_threshold"
                className="form-input"
                value={settings.low_attendance_threshold}
                onChange={handleChange}
                min="50"
                max="100"
                step="0.1"
                style={{ maxWidth: '200px' }}
              />
              <p className="form-help">
                Students below this percentage will be flagged for attention
              </p>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Weekend Days</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
              {['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].map((day) => (
                <label
                  key={day}
                  className={`checkbox-card ${settings.weekend_days.includes(day) ? 'checked' : ''}`}
                  style={{ pointerEvents: 'none', opacity: 0.7 }}
                >
                  <input
                    type="checkbox"
                    checked={settings.weekend_days.includes(day)}
                    disabled
                  />
                  <span style={{ textTransform: 'capitalize' }}>{day}</span>
                </label>
              ))}
            </div>
            <p className="form-help">
              Contact administrator to modify weekend days
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                Saving...
              </>
            ) : (
              <>
                <Save size={18} />
                Save Settings
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
