import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Mail, Phone, User, Briefcase } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { PageLoading } from '../components/common/LoadingSpinner';
import { TeacherForm } from '../components/teachers/TeacherForm';
import { teachersApi, subjectsApi } from '../api-client';
import type { Teacher, TeacherUpdate, Subject } from '../types';

export function TeacherDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      try {
        const [teacherData, subjectsData] = await Promise.all([
          teachersApi.get(id),
          subjectsApi.list(),
        ]);
        setTeacher(teacherData);
        setSubjects(subjectsData);
      } catch (error) {
        console.error('Failed to load teacher details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const handleUpdate = async (data: TeacherUpdate) => {
    if (!id) return;
    setIsSubmitting(true);
    try {
      const updated = await teachersApi.update(id, data);
      setTeacher(updated);
      setShowEditModal(false);
    } catch (error) {
      console.error('Failed to update teacher:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsSubmitting(true);
    try {
      await teachersApi.delete(id);
      navigate('/teachers');
    } catch (error) {
      console.error('Failed to delete teacher:', error);
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <PageLoading message="Loading teacher details..." />;
  }

  if (!teacher) {
    return (
      <div className="not-found">
        <h2>Teacher not found</h2>
        <Button onClick={() => navigate('/teachers')}>Back to Teachers</Button>
      </div>
    );
  }

  const teacherSubjects = subjects.filter((s) => teacher.subject_ids.includes(s.id));

  return (
    <div className="teacher-detail-page">
      <div className="page-header">
        <Button variant="ghost" onClick={() => navigate('/teachers')}>
          <ArrowLeft size={18} />
          Back to Teachers
        </Button>
        <div className="page-header__actions">
          <Button variant="secondary" onClick={() => setShowEditModal(true)}>
            <Edit size={18} />
            Edit
          </Button>
          <Button variant="danger" onClick={() => setShowDeleteConfirm(true)}>
            <Trash2 size={18} />
            Delete
          </Button>
        </div>
      </div>

      <div className="teacher-detail-grid">
        {/* Profile Card */}
        <Card className="profile-card">
          <CardContent>
            <div className="profile-card__avatar">
              <User size={48} />
            </div>
            <h2 className="profile-card__name">
              {teacher.first_name} {teacher.last_name}
            </h2>
            <p className="profile-card__admission">#{teacher.employee_id}</p>

            <div className="profile-card__info">
              <div className="profile-card__item">
                <Briefcase size={16} />
                <span>{teacher.department}</span>
              </div>
              <div className="profile-card__item">
                <Mail size={16} />
                <span>{teacher.email}</span>
              </div>
              {teacher.phone && (
                <div className="profile-card__item">
                  <Phone size={16} />
                  <span>{teacher.phone}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Subjects Card */}
        <Card className="subjects-card">
          <CardHeader>
            <CardTitle>Assigned Subjects</CardTitle>
          </CardHeader>
          <CardContent>
            {teacherSubjects.length > 0 ? (
              <div className="subjects-list">
                {teacherSubjects.map((subject) => (
                  <div key={subject.id} className="subject-item">
                    <span className="subject-item__code">{subject.code}</span>
                    <span className="subject-item__name">{subject.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-subjects">No subjects assigned yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Teacher"
        size="lg"
      >
        <TeacherForm
          initialData={teacher}
          onSubmit={handleUpdate}
          onCancel={() => setShowEditModal(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Teacher"
        size="sm"
      >
        <div className="confirm-dialog">
          <p>
            Are you sure you want to delete{' '}
            <strong>
              {teacher.first_name} {teacher.last_name}
            </strong>
            ? This action cannot be undone.
          </p>
          <div className="confirm-dialog__actions">
            <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={isSubmitting}>
              {isSubmitting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
