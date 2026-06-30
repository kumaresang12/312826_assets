import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, delete_student, retry_admissions_push } from '../api-client';
import type { StudentDetailResponse, RegistrationStatus, PushStatus } from '../types';
const getStatusPillClass = (status: RegistrationStatus): string => {
  switch (status) {
    case 'pending_verification': return 'pill-yellow';
    case 'in_progress': return 'pill-blue';
    case 'submitted': return 'pill-purple';
    case 'pushed_to_admissions': return 'pill-green';
    case 'failed': return 'pill-red';
    default: return 'pill-gray';
  }
};
const getPushStatusPillClass = (status?: PushStatus): string => {
  switch (status) {
    case 'pending': return 'pill-yellow';
    case 'success': return 'pill-green';
    case 'failed': return 'pill-red';
    default: return 'pill-gray';
  }
};
export default function RetryPushPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    loadData();
  }, [id]);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_student(id);
      setStudent(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleRetryPush = async () => {
    if (!id) return;
    setRetrying(true);
    try {
      const result = await retry_admissions_push(id);
      setToast(result.message || 'Retry initiated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRetrying(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('This will permanently delete all student data (GDPR). This action cannot be undone. Continue?')) return;
    setDeleting(true);
    try {
      await delete_student(id);
      navigate('/admin/students');
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setDeleting(false);
    }
  };
  if (loading) {
    return <div className="loading"><div className="spinner" />Loading...</div>;
  }
  if (error || !student) {
    return (
      <div>
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error || 'Student not found'}</div>
        <button className="btn btn-secondary" onClick={() => navigate('/admin/students')}>Back</button>
      </div>
    );
  }
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/students')} style={{ marginBottom: '0.5rem' }}>
            ← Back to Students
          </button>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        </div>
        <div className="actions">
          {student.registration_status === 'failed' && (
            <button className="btn btn-primary" onClick={handleRetryPush} disabled={retrying}>
              {retrying ? 'Retrying...' : '🔄 Retry Push'}
            </button>
          )}
          <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : '🗑️ Delete'}
          </button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Registration Info</h3>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Registration #</div>
              <div className="detail-value">{student.registration_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill ${getStatusPillClass(student.registration_status)}`}>
                  {student.registration_status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Push Status</div>
              <div className="detail-value">
                <span className={`pill ${getPushStatusPillClass(student.admissions_push_status)}`}>
                  {student.admissions_push_status || 'N/A'}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Push Attempts</div>
              <div className="detail-value">{student.admissions_push_attempts || 0}</div>
            </div>
            {student.last_push_error && (
              <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                <div className="detail-label">Last Error</div>
                <div className="detail-value" style={{ color: 'var(--danger)' }}>{student.last_push_error}</div>
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Personal Info</h3>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{student.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{student.phone}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{student.date_of_birth}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Gender</div>
              <div className="detail-value">{student.gender.replace(/_/g, ' ')}</div>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Address</h3>
          <div className="detail-grid">
            <div className="detail-item" style={{ gridColumn: 'span 2' }}>
              <div className="detail-label">Street</div>
              <div className="detail-value">{student.street_address}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">City</div>
              <div className="detail-value">{student.city}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">State/Province</div>
              <div className="detail-value">{student.state_province}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Postal Code</div>
              <div className="detail-value">{student.postal_code}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Country</div>
              <div className="detail-value">{student.country}</div>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Education</h3>
          <div className="detail-grid">
            <div className="detail-item" style={{ gridColumn: 'span 2' }}>
              <div className="detail-label">School</div>
              <div className="detail-value">{student.school_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Grade Level</div>
              <div className="detail-value">{student.grade_level.replace(/_/g, ' ')}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Graduation Year</div>
              <div className="detail-value">{student.expected_graduation_year}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Country of Education</div>
              <div className="detail-value">{student.country_of_education}</div>
            </div>
            {student.gpa && (
              <div className="detail-item">
                <div className="detail-label">GPA</div>
                <div className="detail-value">{student.gpa}</div>
              </div>
            )}
          </div>
        </div>
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <h3 className="section-title" style={{ marginTop: 0 }}>Program Interests</h3>
          {student.program_interests.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No programs selected</p>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {student.program_interests.map(p => (
                <div key={p.id} style={{ padding: '0.5rem 1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
                  <div style={{ fontWeight: '500' }}>{p.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.code} • {p.department}</div>
                </div>
              ))}
            </div>
          )}
          {student.intended_start_semester && (
            <div style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>
              Intended Start: {student.intended_start_semester} {student.intended_start_year}
            </div>
          )}
        </div>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(student.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(student.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
    </div>
  );
}