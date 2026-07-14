import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, update_user, get_programs } from '../api-client';
import type { UserResponse, UserUpdateRequest, ProgramResponse } from '../types';

export default function UsersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserUpdateRequest>({});
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [autoSaveTimer, setAutoSaveTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const currentUser = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null;
        const userId = id || currentUser?.id;
        
        if (!userId) {
          setError('No user ID available');
          return;
        }

        const [userData, programsData] = await Promise.all([
          get_user(userId),
          get_programs().catch(() => [])
        ]);
        
        setUser(userData);
        setPrograms(programsData);
        setForm({
          full_name: userData.full_name,
          phone_number: userData.phone_number,
          program_interest: userData.program_interest
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  useEffect(() => {
    return () => {
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
      }
    };
  }, [autoSaveTimer]);

  const scheduleAutoSave = () => {
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
    }
    
    const timer = setTimeout(() => {
      handleSave();
    }, 30000);
    
    setAutoSaveTimer(timer);
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      setSaving(true);
      const updatedUser = await update_user(user.id, form);
      setUser(updatedUser);
      setToast('Profile updated successfully');
      
      // Update localStorage if this is the current user
      const currentUser = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null;
      if (currentUser && currentUser.id === user.id) {
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
        setAutoSaveTimer(null);
      }
    }
  };

  const handleFormChange = (field: keyof UserUpdateRequest, value: string | null) => {
    setForm(prev => ({ ...prev, [field]: value }));
    scheduleAutoSave();
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading profile...
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--danger)' }}>Error: {error || 'User not found'}</p>
          <button onClick={() => navigate('/dashboard')} className="btn btn-secondary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 className="page-title">Profile Management</h1>
          <p className="page-subtitle">Update your personal information and preferences</p>
        </div>
        <button onClick={() => navigate('/dashboard')} className="btn btn-secondary">
          Back to Dashboard
        </button>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Personal Information</h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                value={user.email}
                disabled
                style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}
              />
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Email cannot be changed
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.full_name || ''}
                onChange={(e) => handleFormChange('full_name', e.target.value)}
                required
                minLength={2}
                maxLength={100}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={user.date_of_birth}
                disabled
                style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}
              />
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Date of birth cannot be changed
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-input"
                value={form.phone_number || ''}
                onChange={(e) => handleFormChange('phone_number', e.target.value || null)}
                maxLength={20}
                placeholder="+1 (555) 123-4567"
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Program Interest</label>
              <select
                className="form-select"
                value={form.program_interest || ''}
                onChange={(e) => handleFormChange('program_interest', e.target.value || null)}
              >
                <option value="">Select a program</option>
                {programs.map(program => (
                  <option key={program.id} value={program.id}>
                    {program.name} ({program.category})
                  </option>
                ))}
              </select>
            </div>
            
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={handleSave}
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              {autoSaveTimer && (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Auto-save in 30s...
                </span>
              )}
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Account Status</h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Student ID</label>
              <input
                type="text"
                className="form-input"
                value={user.student_id || 'Not assigned'}
                disabled
                style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Email Verification</label>
              <div>
                {user.email_verified ? (
                  <span className="badge badge-success">✓ Verified</span>
                ) : (
                  <span className="badge badge-warning">⏳ Pending</span>
                )}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Phone Verification</label>
              <div>
                {user.phone_verified ? (
                  <span className="badge badge-success">✓ Verified</span>
                ) : (
                  <span className="badge badge-warning">⏳ Pending</span>
                )}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Profile Status</label>
              <div>
                {user.profile_complete ? (
                  <span className="badge badge-success">✓ Complete</span>
                ) : (
                  <span className="badge badge-warning">⏳ Incomplete</span>
                )}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Access Level</label>
              <div>
                {user.access_tier === 0 && <span className="badge badge-gray">Account Created</span>}
                {user.access_tier === 1 && <span className="badge badge-warning">Email Verified</span>}
                {user.access_tier === 2 && <span className="badge badge-success">Full Access</span>}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Member Since</label>
              <div style={{ color: 'var(--text-muted)' }}>
                {new Date(user.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}