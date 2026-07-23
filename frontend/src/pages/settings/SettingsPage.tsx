import React, { useState, useEffect } from 'react';
import { Save, Settings as SettingsIcon } from 'lucide-react';
import { getSettings, updateSettings } from '../../api-client';
import { Settings, SettingsUpdate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function SettingsPage() {
  const { showNotification } = useNotification();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<SettingsUpdate>({});

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    setIsLoading(true);
    try {
      const data = await getSettings();
      setSettings(data);
      setFormData({
        school_name: data.school_name,
        attendance_lock_time: data.attendance_lock_time,
        late_threshold_minutes: data.late_threshold_minutes,
        low_attendance_threshold: data.low_attendance_threshold,
      });
    } catch (error) {
      showNotification('Failed to load settings', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      await updateSettings(formData);
      showNotification('Settings updated successfully', 'success');
      loadSettings();
    } catch (error) {
      showNotification('Failed to update settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value,
    }));
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure school settings and preferences</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="card-title">School Information</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="school_name">
                  School Name
                </label>
                <input
                  type="text"
                  id="school_name"
                  name="school_name"
                  className="form-input"
                  value={formData.school_name || ''}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="profile-info-grid mt-4">
              <div className="profile-info-item">
                <div className="profile-info-label">School Address</div>
                <div className="profile-info-value">{settings?.school_address}</div>
              </div>
              <div className="profile-info-item">
                <div className="profile-info-label">Academic Year</div>
                <div className="profile-info-value">{settings?.academic_year}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card mb-6">
          <div className="card-header">
            <h3 className="card-title">Attendance Settings</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="attendance_lock_time">
                  Attendance Lock Time
                </label>
                <input
                  type="time"
                  id="attendance_lock_time"
                  name="attendance_lock_time"
                  className="form-input"
                  value={formData.attendance_lock_time || ''}
                  onChange={handleChange}
                />
                <small className="form-help">
                  Attendance cannot be submitted after this time
                </small>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="late_threshold_minutes">
                  Late Threshold (minutes)
                </label>
                <input
                  type="number"
                  id="late_threshold_minutes"
                  name="late_threshold_minutes"
                  className="form-input"
                  min={1}
                  max={60}
                  value={formData.late_threshold_minutes || ''}
                  onChange={handleChange}
                />
                <small className="form-help">
                  Students arriving after this many minutes are marked late
                </small>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="low_attendance_threshold">
                  Low Attendance Threshold (%)
                </label>
                <input
                  type="number"
                  id="low_attendance_threshold"
                  name="low_attendance_threshold"
                  className="form-input"
                  min={50}
                  max={100}
                  step={0.1}
                  value={formData.low_attendance_threshold || ''}
                  onChange={handleChange}
                />
                <small className="form-help">
                  Students below this threshold will receive alerts
                </small>
              </div>
            </div>
          </div>
        </div>

        <div className="card mb-6">
          <div className="card-header">
            <h3 className="card-title">Schedule Settings</h3>
          </div>
          <div className="card-body">
            <div className="profile-info-item">
              <div className="profile-info-label">Weekend Days</div>
              <div className="profile-info-value">
                {settings?.weekend_days.map((d) => d.charAt(0).toUpperCase() + d.slice(1)).join(', ')}
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            <Save size={16} />
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
