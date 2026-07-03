import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student } from '../api-client';
import type { StudentResponse } from '../types';

export default function StudentProfileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStudent = async () => {
      if (!id) {
        setError('Student ID is required');
        setLoading(false);
        return;
      }

      try {
        const studentData = await get_student(id);
        setStudent(studentData);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadStudent();
  }, [id]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return 'badge-success';
      case 'inactive':
        return 'badge-gray';
      case 'pending_verification':
        return 'badge-warning';
      default:
        return 'badge-gray';
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage <= 33) return 'progress-low';
    if (percentage <= 66) return 'progress-medium';
    return 'progress-high';
  };

  if (loading) {
    return <div className="loading">Loading student profile...</div>;
  }

  if (error || !student) {
    return (
      <div>
        <div style={{ marginBottom: '1rem', color: 'var(--error)' }}>
          {error || 'Student not found'}
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Profile</h1>
        <p className="page-description">View detailed student information</p>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <img
              src={student.profile_picture_url || `${import.meta.env.BASE_URL || ''}/default-avatar.png`}
              alt="Profile"
              className="avatar avatar-lg"
            />
            <div>
              <h2 className="card-title">{student.first_name} {student.last_name}</h2>
              <p style={{ color: 'var(--gray-600)' }}>{student.email}</p>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.5rem' }}>
                <span className={`badge ${getStatusBadge(student.status)}`}>
                  {student.status}
                </span>
                {student.email_verified ? (
                  <span className="badge badge-success">Email Verified</span>
                ) : (
                  <span className="badge badge-warning">Email Not Verified</span>
                )}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ marginBottom: '0.5rem' }}>
              <small style={{ color: 'var(--gray-600)' }}>Profile Completion</small>
            </div>
            <div className="progress-bar" style={{ width: '200px', marginBottom: '0.5rem' }}>
              <div 
                className={`progress-fill ${getProgressColor(student.profile_completion_percentage)}`}
                style={{ width: `${student.profile_completion_percentage}%` }}
              />
            </div>
            <small style={{ color: 'var(--gray-600)' }}>
              {student.profile_completion_percentage}% complete
            </small>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3 className="card-title">Personal Information</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <div>
              <strong>First Name:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.first_name}
              </p>
            </div>
            <div>
              <strong>Last Name:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.last_name}
              </p>
            </div>
            <div>
              <strong>Phone:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.phone || 'Not provided'}
              </p>
            </div>
            <div>
              <strong>Date of Birth:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.date_of_birth || 'Not provided'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3 className="card-title">Academic Information</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <div>
              <strong>Student ID:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.student_id}
              </p>
            </div>
            <div>
              <strong>Program:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.program || 'Not specified'}
              </p>
            </div>
            <div>
              <strong>Year of Study:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.year_of_study ? `Year ${student.year_of_study}` : 'Not specified'}
              </p>
            </div>
            <div>
              <strong>GPA:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.gpa ? student.gpa.toFixed(2) : 'Not provided'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3 className="card-title">Address Information</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <div>
              <strong>Address Line 1:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.address_line1 || 'Not provided'}
              </p>
            </div>
            <div>
              <strong>Address Line 2:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.address_line2 || 'Not provided'}
              </p>
            </div>
            <div>
              <strong>City:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.city || 'Not provided'}
              </p>
            </div>
            <div>
              <strong>State:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.state || 'Not provided'}
              </p>
            </div>
            <div>
              <strong>Postal Code:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.postal_code || 'Not provided'}
              </p>
            </div>
            <div>
              <strong>Country:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {student.country || 'Not provided'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Account Information</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <div>
              <strong>Created At:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {new Date(student.created_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              <strong>Last Updated:</strong>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--gray-600)' }}>
                {new Date(student.updated_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
        <button 
          className="btn btn-primary" 
          onClick={() => navigate('/profile')}
        >
          Edit Profile
        </button>
      </div>
    </div>
  );
}