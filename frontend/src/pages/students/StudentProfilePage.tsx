import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Mail, Phone, MapPin, Calendar, Award } from 'lucide-react';
import { StatusBadge } from '../../components/Badge';
import { getStudent, getStudents } from '../../api-client';
import { Student } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [student, setStudent] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadStudent();
    }
  }, [id]);

  async function loadStudent() {
    setIsLoading(true);
    try {
      const data = await getStudent(id!);
      setStudent(data);
    } catch (error) {
      showNotification('Failed to load student', 'error');
      navigate('/students');
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (!student) {
    return null;
  }

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/students')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">{student.name}</h1>
            <p className="page-subtitle">
              {student.admission_number} • {student.class_name} - {student.section}
            </p>
          </div>
        </div>
        <Link to={`/students/${student.id}/edit`} className="btn btn-primary">
          <Edit size={16} />
          Edit Student
        </Link>
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Personal Information</h3>
          </div>
          <div className="card-body">
            <div className="profile-avatar">
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--color-primary-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 'var(--font-size-2xl)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-primary-600)',
                }}
              >
                {student.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div style={{ marginLeft: 'var(--space-4)' }}>
                <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>
                  {student.name}
                </div>
                <div style={{ color: 'var(--color-text-secondary)' }}>
                  {student.admission_number}
                </div>
                <StatusBadge status={student.status} />
              </div>
            </div>

            <div className="profile-info-grid mt-6">
              <div className="profile-info-item">
                <div className="profile-info-label">Gender</div>
                <div className="profile-info-value" style={{ textTransform: 'capitalize' }}>
                  {student.gender}
                </div>
              </div>
              <div className="profile-info-item">
                <div className="profile-info-label">Class</div>
                <div className="profile-info-value">
                  {student.class_name} - Section {student.section}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Summary</h3>
          </div>
          <div className="card-body">
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: 'var(--space-4)',
              }}
            >
              <div
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: 'var(--radius-full)',
                  border: `8px solid ${
                    student.attendance_percentage < 75
                      ? 'var(--color-error-500)'
                      : 'var(--color-success-500)'
                  }`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 'var(--space-4)',
                }}
              >
                <span
                  style={{
                    fontSize: 'var(--font-size-2xl)',
                    fontWeight: 'var(--font-weight-bold)',
                    color:
                      student.attendance_percentage < 75
                        ? 'var(--color-error-600)'
                        : 'var(--color-success-600)',
                  }}
                >
                  {student.attendance_percentage}%
                </span>
              </div>
              <div
                style={{
                  textAlign: 'center',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Overall Attendance
              </div>
              {student.attendance_percentage < 75 && (
                <div
                  className="alert alert-warning mt-4"
                  style={{ width: '100%' }}
                >
                  <Award size={16} />
                  <div className="alert-content">Below minimum threshold (75%)</div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Parent Information</h3>
          </div>
          <div className="card-body">
            <div className="profile-info-grid">
              <div className="profile-info-item full-width">
                <div className="profile-info-label">Parent Name</div>
                <div className="profile-info-value">{student.parent_name}</div>
              </div>
              <div className="profile-info-item full-width">
                <div className="profile-info-label flex items-center gap-2">
                  <Mail size={14} />
                  Email
                </div>
                <div className="profile-info-value">
                  <a href={`mailto:${student.parent_email}`}>{student.parent_email}</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
