import React, { useState, useEffect } from 'react';
import { get_notification_preferences, update_notification_preferences } from '../api-client';
import type { NotificationPreferences, NotificationPreferencesRequest } from '../types';

export default function PreferencesPage() {
  const [preferences, setPreferences] = useState<NotificationPreferencesRequest>({
    email: '',
    phone: null,
    absence_alerts: true,
    late_alerts: true,
    trend_warnings: true,
    email_enabled: true,
    sms_enabled: false
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadPreferences = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_notification_preferences();
      setPreferences({
        email: data.email,
        phone: data.phone,
        absence_alerts: data.absence_alerts,
        late_alerts: data.late_alerts,
        trend_warnings: data.trend_warnings,
        email_enabled: data.email_enabled,
        sms_enabled: data.sms_enabled
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await update_notification_preferences(preferences);
      setToast('Notification preferences updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const validateEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (preferences.email && !emailRegex.test(preferences.email)) {
      setError('Please enter a valid email address');
    } else {
      setError(null);
    }
  };

  const validatePhone = () => {
    if (preferences.phone && preferences.phone.length > 0) {
      const phoneRegex = /^[\d\s\-\+\(\)]+$/;
      if (!phoneRegex.test(preferences.phone)) {
        setError('Please enter a valid phone number');
      } else {
        setError(null);
      }
    }
  };

  useEffect(() => {
    loadPreferences();
  }, []);

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="page-title">Notification Preferences</h1>
        <button className="btn btn-secondary" onClick={loadPreferences}>
          Refresh
        </button>
      </div>

      <form onSubmit={handleSave}>
        <div className="card">
          <h3 style={{ marginBottom: '1.5rem' }}>Contact Information</h3>
          
          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              className="input"
              value={preferences.email}
              onChange={(e) => setPreferences(prev => ({ ...prev, email: e.target.value }))}
              onBlur={validateEmail}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="tel"
              className="input"
              value={preferences.phone || ''}
              onChange={(e) => setPreferences(prev => ({ ...prev, phone: e.target.value || null }))}
              onBlur={validatePhone}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1.5rem' }}>Alert Preferences</h3>
          
          <div style={{ display: 'grid', gap: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.75rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              <input
                type="checkbox"
                className="checkbox"
                checked={preferences.absence_alerts}
                onChange={(e) => setPreferences(prev => ({ ...prev, absence_alerts: e.target.checked }))}
              />
              <div>
                <div style={{ fontWeight: '500' }}>Absence Alerts</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  Receive notifications when your child is marked absent
                </div>
              </div>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.75rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              <input
                type="checkbox"
                className="checkbox"
                checked={preferences.late_alerts}
                onChange={(e) => setPreferences(prev => ({ ...prev, late_alerts: e.target.checked }))}
              />
              <div>
                <div style={{ fontWeight: '500' }}>Late Arrival Alerts</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  Receive notifications when your child arrives late to school
                </div>
              </div>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.75rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              <input
                type="checkbox"
                className="checkbox"
                checked={preferences.trend_warnings}
                onChange={(e) => setPreferences(prev => ({ ...prev, trend_warnings: e.target.checked }))}
              />
              <div>
                <div style={{ fontWeight: '500' }}>Trend Warnings</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  Receive notifications about concerning attendance patterns
                </div>
              </div>
            </label>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1.5rem' }}>Delivery Methods</h3>
          
          <div style={{ display: 'grid', gap: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.75rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              <input
                type="checkbox"
                className="checkbox"
                checked={preferences.email_enabled}
                onChange={(e) => setPreferences(prev => ({ ...prev, email_enabled: e.target.checked }))}
              />
              <div>
                <div style={{ fontWeight: '500' }}>Email Notifications</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  Send notifications to your email address
                </div>
              </div>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.75rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              <input
                type="checkbox"
                className="checkbox"
                checked={preferences.sms_enabled}
                onChange={(e) => setPreferences(prev => ({ ...prev, sms_enabled: e.target.checked }))}
                disabled={!preferences.phone}
              />
              <div>
                <div style={{ fontWeight: '500' }}>SMS Notifications</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  Send notifications via text message {!preferences.phone && '(phone number required)'}
                </div>
              </div>
            </label>
          </div>
        </div>

        {error && (
          <div className="card" style={{ color: 'var(--error)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button type="submit" className="btn btn-success" disabled={saving || !!error}>
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('failed') ? 'error' : ''}`}>
          {toast}
          <button
            onClick={() => setToast(null)}
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}