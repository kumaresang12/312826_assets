import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Mail, Phone, BookOpen, Users, Award } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { getTeacher, getClasses, getSubjects } from '../../api-client';
import { Teacher, ClassOut, Subject } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function TeacherProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [teacherData, classesData, subjectsData] = await Promise.all([
        getTeacher(id!),
        getClasses(),
        getSubjects(),
      ]);
      setTeacher(teacherData);
      setClasses(classesData);
      setSubjects(subjectsData);
    } catch (error) {
      showNotification('Failed to load teacher', 'error');
      navigate('/teachers');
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

  if (!teacher) {
    return null;
  }

  const assignedClassNames = teacher.assigned_classes
    .map((classId) => classes.find((c) => c.id === classId)?.name || classId)
    .filter(Boolean);

  const assignedSubjectNames = teacher.assigned_subjects
    .map((subjectId) => subjects.find((s) => s.id === subjectId)?.name || subjectId)
    .filter(Boolean);

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/teachers')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">{teacher.name}</h1>
            <p className="page-subtitle">{teacher.department}</p>
          </div>
        </div>
        <Link to={`/teachers/${teacher.id}/edit`} className="btn btn-primary">
          <Edit size={16} />
          Edit Teacher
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
                  backgroundColor: 'var(--color-success-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 'var(--font-size-2xl)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-success-600)',
                }}
              >
                {teacher.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div style={{ marginLeft: 'var(--space-4)' }}>
                <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>
                  {teacher.name}
                </div>
                <div style={{ color: 'var(--color-text-secondary)' }}>
                  {teacher.department}
                </div>
                {teacher.is_class_teacher && (
                  <Badge variant="primary">Class Teacher: {teacher.class_teacher_of}</Badge>
                )}
              </div>
            </div>

            <div className="profile-info-grid mt-6">
              <div className="profile-info-item">
                <div className="profile-info-label flex items-center gap-2">
                  <Mail size={14} />
                  Email
                </div>
                <div className="profile-info-value">
                  <a href={`mailto:${teacher.email}`}>{teacher.email}</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Submission Statistics</h3>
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
                    teacher.submission_percentage < 80
                      ? 'var(--color-warning-500)'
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
                      teacher.submission_percentage < 80
                        ? 'var(--color-warning-600)'
                        : 'var(--color-success-600)',
                  }}
                >
                  {teacher.submission_percentage}%
                </span>
              </div>
              <div
                style={{
                  textAlign: 'center',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Attendance Submission Rate
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title flex items-center gap-2">
              <Users size={18} />
              Assigned Classes
            </h3>
          </div>
          <div className="card-body">
            {assignedClassNames.length > 0 ? (
              <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                {assignedClassNames.map((name, index) => (
                  <Badge key={index} variant="primary">
                    {name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--color-text-muted)' }}>No classes assigned</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title flex items-center gap-2">
              <BookOpen size={18} />
              Assigned Subjects
            </h3>
          </div>
          <div className="card-body">
            {assignedSubjectNames.length > 0 ? (
              <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                {assignedSubjectNames.map((name, index) => (
                  <Badge key={index} variant="success">
                    {name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--color-text-muted)' }}>No subjects assigned</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
