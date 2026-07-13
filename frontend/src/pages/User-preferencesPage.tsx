import { useState, useEffect } from 'react';
import { get_user_preferences, update_user_preferences } from '../api-client';
import type { UserPreferencesResponse, UpdateUserPreferencesRequest, LearningStyle } from '../types';
import { LEARNING_STYLE_OPTIONS } from '../types';

export default function UserPreferencesPage() {
  const [preferences, setPreferences] = useState<UserPreferencesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<UpdateUserPreferencesRequest>({
    preferred_subjects: [],
    learning_style: 'visual',
    communication_preferences: {
      email_notifications: true,
      sms_notifications: false,
      push_notifications: true
    }
  });
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadPreferences();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPreferences = async () => {
    try {
      const userId = localStorage.getItem('user_id');
      if (userId) {
        const prefs = await get_user_preferences(userId);
        setPreferences(prefs);
        setForm({
          preferred_subjects: prefs.preferred_subjects,
          learning_style: prefs.learning_style,
          communication_preferences: prefs.communication_preferences
        });
      }
    } catch (err) {
      // Preferences might not exist yet
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userId = localStorage.getItem('user_id');
    if (!userId) return;

    setUpdating(true);
    try {
      const updated = await update_user_preferences(userId, form);
      setPreferences(updated);
      setToast('Preferences updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleSubjectChange = (subject: string, checked: boolean) => {
    setForm(prev => ({
      ...prev,
      preferred_subjects: checked 
        ? [...(prev.preferred_subjects || []), subject]
        : (prev.preferred_subjects || []).filter(s => s !== subject)
    }));
  };

  const handleCommunicationChange = (key: 'email_notifications' | 'sms_notifications' | 'push_notifications', checked: boolean) => {
    setForm(prev => ({
      ...prev,
      communication_preferences: {
        ...prev.communication_preferences,
        [key]: checked
      } as UpdateUserPreferencesRequest['communication_preferences']
    }));
  };

  const commonSubjects = [
    'Mathematics', 'Science', 'English', 'History', 'Art', 'Music', 
    'Physical Education', 'Computer Science', 'Languages', 'Social Studies'
  ];

  if (loading) return <div className="loading">Loading preferences...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">User Preferences</h1>
        <p className="page-subtitle">Customize your learning experience</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <h2 className="card-title">Learning Preferences</h2>
          
          <div className="form-group">
            <label className="form-label">Preferred Subjects</label>
            <div className="checkbox-group">
              {commonSubjects.map(subject => (
                <div key={subject} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={subject}
                    checked={form.preferred_subjects?.includes(subject) || false}
                    onChange={(e) => handleSubjectChange(subject, e.target.checked)}
                  />
                  <label htmlFor={subject}>{subject}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Learning Style</label>
            <div className="radio-group">
              {LEARNING_STYLE_OPTIONS.map(style => (
                <div key={style} className="radio-item">
                  <input
                    type="radio"
                    id={style}
                    name="learning_style"
                    value={style}
                    checked={form.learning_style === style}
                    onChange={(e) => setForm(prev => ({ ...prev, learning_style: e.target.value as LearningStyle }))}
                  />
                  <label htmlFor={style}>
                    {style.charAt(0).toUpperCase() + style.slice(1)}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Communication Preferences</h2>
          
          <div className="form-group">
            <div className="checkbox-item">
              <input
                type="checkbox"
                id="email_notifications"
                checked={form.communication_preferences?.email_notifications || false}
                onChange={(e) => handleCommunicationChange('email_notifications', e.target.checked)}
              />
              <label htmlFor="email_notifications">Email Notifications</label>
            </div>
          </div>

          <div className="form-group">
            <div className="checkbox-item">
              <input
                type="checkbox"
                id="sms_notifications"
                checked={form.communication_preferences?.sms_notifications || false}
                onChange={(e) => handleCommunicationChange('sms_notifications', e.target.checked)}
              />
              <label htmlFor="sms_notifications">SMS Notifications</label>
            </div>
          </div>

          <div className="form-group">
            <div className="checkbox-item">
              <input
                type="checkbox"
                id="push_notifications"
                checked={form.communication_preferences?.push_notifications || false}
                onChange={(e) => handleCommunicationChange('push_notifications', e.target.checked)}
              />
              <label htmlFor="push_notifications">Push Notifications</label>
            </div>
          </div>
        </div>

        <div className="card">
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={updating}
          >
            {updating ? 'Updating...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {preferences && (
        <div className="card">
          <h2 className="card-title">Current Preferences</h2>
          <div className="grid grid-2">
            <div>
              <strong>Learning Style:</strong> 
              <span className="badge badge-elementary" style={{ marginLeft: '0.5rem' }}>
                {preferences.learning_style.charAt(0).toUpperCase() + preferences.learning_style.slice(1)}
              </span>
            </div>
            <div>
              <strong>Preferred Subjects:</strong> {preferences.preferred_subjects.length} selected
            </div>
            <div>
              <strong>Email Notifications:</strong> 
              <span className={`badge ${preferences.communication_preferences.email_notifications ? 'badge-completed' : 'badge-phase-1'}`}>
                {preferences.communication_preferences.email_notifications ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            <div>
              <strong>Push Notifications:</strong>
              <span className={`badge ${preferences.communication_preferences.push_notifications ? 'badge-completed' : 'badge-phase-1'}`}>
                {preferences.communication_preferences.push_notifications ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}