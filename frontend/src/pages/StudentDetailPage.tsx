import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, get_student_profile, get_student_onboarding_progress, update_student, update_student_profile, update_student_onboarding_progress } from '../api-client';
import type { StudentResponse, ProfileResponse, OnboardingProgressResponse, StudentUpdate, ProfileUpdate } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [progress, setProgress] = useState<OnboardingProgressResponse[]>([]);
  const [progressMeta, setProgressMeta] = useState({ total_steps: 0, completed_steps: 0, overall_progress_percentage: 0 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditStudent, setShowEditStudent] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [studentForm, setStudentForm] = useState<StudentUpdate>({});
  const [profileForm, setProfileForm] = useState<ProfileUpdate>({});
  const [updatingStep, setUpdatingStep] = useState<string | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [studentData, profileData, progressData] = await Promise.all([
        get_student(id),
        get_student_profile(id).catch(() => null),
        get_student_onboarding_progress(id).catch(() => ({ items: [], total_steps: 0, completed_steps: 0, overall_progress_percentage: 0 }))
      ]);
      setStudent(studentData);
      setProfile(profileData);
      setProgress(progressData.items);
      setProgressMeta({ total_steps: progressData.total_steps, completed_steps: progressData.completed_steps, overall_progress_percentage: progressData.overall_progress_percentage });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const handleUpdateStudent = async () => {
    if (!id) return;
    try {
      await update_student(id, studentForm);
      showToast('Student updated', 'success');
      setShowEditStudent(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdateProfile = async () => {
    if (!id) return;
    try {
      await update_student_profile(id, profileForm);
      showToast('Profile updated', 'success');
      setShowEditProfile(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleStep = async (stepId: string, currentStatus: string) => {
    if (!id) return;
    setUpdatingStep(stepId);
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
      await update_student_onboarding_progress(id, stepId, { status: newStatus });
      showToast('Progress updated', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdatingStep(null);
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getOnboardingPill = (status: string) => {
    const colors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-yellow', completed: 'pill-green' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (!student) {
    return <div className="card">Student not found</div>;
  }
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/students')} style={{ cursor: 'pointer' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        Back to Students
      </a>
      <div className="detail-header">
        <div>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
          <p style={{ color: 'var(--gray-500)', marginTop: '0.25rem' }}>{student.email}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => { setStudentForm({ first_name: student.first_name, last_name: student.last_name, status: student.status }); setShowEditStudent(true); }}>Edit Student</button>
          <button className="btn btn-secondary" onClick={() => { setProfileForm(profile || {}); setShowEditProfile(true); }}>Edit Profile</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Student Information</h3>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(student.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Onboarding</span><span className="detail-value">{getOnboardingPill(student.onboarding_status)}</span></div>
          <div className="detail-row"><span className="detail-label">Progress</span><span className="detail-value">{student.onboarding_progress_percentage}%</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(student.created_at).toLocaleDateString()}</span></div>
        </div>
        {profile && (
          <div className="detail-section">
            <h3 className="detail-section-title">Profile</h3>
            <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{profile.phone_number || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{profile.date_of_birth || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{profile.address || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{profile.city || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{profile.country || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Emergency Contact</span><span className="detail-value">{profile.emergency_contact_name || '-'}</span></div>
          </div>
        )}
        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h3 className="detail-section-title">Onboarding Progress ({progressMeta.completed_steps}/{progressMeta.total_steps} steps)</h3>
          <div style={{ marginBottom: '1rem' }}>
            <div className="progress-bar" style={{ height: '12px' }}><div className="progress-fill" style={{ width: `${progressMeta.overall_progress_percentage}%` }}></div></div>
            <div className="progress-text">{progressMeta.overall_progress_percentage}% complete</div>
          </div>
          {progress.length === 0 ? (
            <p style={{ color: 'var(--gray-500)' }}>No onboarding steps configured</p>
          ) : (
            progress.sort((a, b) => a.step_order_index - b.step_order_index).map(step => (
              <div key={step.id} className={`onboarding-step ${step.status === 'completed' ? 'completed' : ''}`}>
                <input
                  type="checkbox"
                  className="onboarding-checkbox"
                  checked={step.status === 'completed'}
                  disabled={updatingStep === step.step_id}
                  onChange={() => handleToggleStep(step.step_id, step.status)}
                />
                <span className="onboarding-step-title">{step.step_order_index}. {step.step_title}</span>
                <span className={`onboarding-step-status pill ${step.status === 'completed' ? 'pill-green' : step.status === 'in_progress' ? 'pill-yellow' : 'pill-gray'}`}>
                  {step.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
      {showEditStudent && (
        <div className="modal-overlay" onClick={() => setShowEditStudent(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditStudent(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input type="text" className="form-input" value={studentForm.first_name || ''} onChange={e => setStudentForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input type="text" className="form-input" value={studentForm.last_name || ''} onChange={e => setStudentForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={studentForm.status || ''} onChange={e => setStudentForm(f => ({ ...f, status: e.target.value as StudentUpdate['status'] }))}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditStudent(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateStudent}>Save</button>
            </div>
          </div>
        </div>
      )}
      {showEditProfile && (
        <div className="modal-overlay" onClick={() => setShowEditProfile(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Profile</h2>
              <button className="modal-close" onClick={() => setShowEditProfile(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="text" className="form-input" value={profileForm.phone_number || ''} onChange={e => setProfileForm(f => ({ ...f, phone_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className="form-input" value={profileForm.date_of_birth || ''} onChange={e => setProfileForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input type="text" className="form-input" value={profileForm.address || ''} onChange={e => setProfileForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input type="text" className="form-input" value={profileForm.city || ''} onChange={e => setProfileForm(f => ({ ...f, city: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input type="text" className="form-input" value={profileForm.state || ''} onChange={e => setProfileForm(f => ({ ...f, state: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input type="text" className="form-input" value={profileForm.postal_code || ''} onChange={e => setProfileForm(f => ({ ...f, postal_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input type="text" className="form-input" value={profileForm.country || ''} onChange={e => setProfileForm(f => ({ ...f, country: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-textarea" value={profileForm.bio || ''} onChange={e => setProfileForm(f => ({ ...f, bio: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input type="text" className="form-input" value={profileForm.emergency_contact_name || ''} onChange={e => setProfileForm(f => ({ ...f, emergency_contact_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input type="text" className="form-input" value={profileForm.emergency_contact_phone || ''} onChange={e => setProfileForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditProfile(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateProfile}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}