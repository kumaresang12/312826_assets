import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Mail, Phone, User, BookOpen } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { PageLoading } from '../components/common/LoadingSpinner';
import { AttendanceCalendar } from '../components/attendance/AttendanceCalendar';
import { AttendanceStats } from '../components/attendance/AttendanceStats';
import { StudentForm } from '../components/students/StudentForm';
import {
  studentsApi,
  classesApi,
  sectionsApi,
  attendanceApi,
  reportsApi,
} from '../api-client';
import type { Student, StudentUpdate, Class, Section, Attendance, StudentReport } from '../types';

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<Student | null>(null);
  const [classData, setClassData] = useState<Class | null>(null);
  const [sectionData, setSectionData] = useState<Section | null>(null);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [report, setReport] = useState<StudentReport | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      try {
        const studentData = await studentsApi.get(id);
        setStudent(studentData);

        const [classRes, sectionRes, attendanceRes, reportRes] = await Promise.all([
          classesApi.get(studentData.class_id),
          sectionsApi.get(studentData.section_id),
          attendanceApi.list({ student_id: id }),
          reportsApi.student(id).catch(() => null),
        ]);

        setClassData(classRes);
        setSectionData(sectionRes);
        setAttendance(attendanceRes);
        setReport(reportRes);
      } catch (error) {
        console.error('Failed to load student details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const handleUpdate = async (data: StudentUpdate) => {
    if (!id) return;
    setIsSubmitting(true);
    try {
      const updated = await studentsApi.update(id, data);
      setStudent(updated);
      setShowEditModal(false);
    } catch (error) {
      console.error('Failed to update student:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsSubmitting(true);
    try {
      await studentsApi.delete(id);
      navigate('/students');
    } catch (error) {
      console.error('Failed to delete student:', error);
      setIsSubmitting(false);
    }
  };

  const navigateMonth = (delta: number) => {
    let newMonth = currentMonth + delta;
    let newYear = currentYear;

    if (newMonth > 11) {
      newMonth = 0;
      newYear++;
    } else if (newMonth < 0) {
      newMonth = 11;
      newYear--;
    }

    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  };

  if (loading) {
    return <PageLoading message="Loading student details..." />;
  }

  if (!student) {
    return (
      <div className="not-found">
        <h2>Student not found</h2>
        <Button onClick={() => navigate('/students')}>Back to Students</Button>
      </div>
    );
  }

  return (
    <div className="student-detail-page">
      <div className="page-header">
        <Button variant="ghost" onClick={() => navigate('/students')}>
          <ArrowLeft size={18} />
          Back to Students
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

      <div className="student-detail-grid">
        {/* Profile Card */}
        <Card className="profile-card">
          <CardContent>
            <div className="profile-card__avatar">
              <User size={48} />
            </div>
            <h2 className="profile-card__name">
              {student.first_name} {student.last_name}
            </h2>
            <p className="profile-card__admission">#{student.admission_number}</p>

            <div className="profile-card__info">
              <div className="profile-card__item">
                <Mail size={16} />
                <span>{student.email}</span>
              </div>
              {student.phone && (
                <div className="profile-card__item">
                  <Phone size={16} />
                  <span>{student.phone}</span>
                </div>
              )}
              {classData && sectionData && (
                <div className="profile-card__item">
                  <BookOpen size={16} />
                  <span>{classData.name} - {sectionData.name}</span>
                </div>
              )}
            </div>

            <div className="profile-card__guardian">
              <h4>Guardian Information</h4>
              <p className="guardian-name">{student.guardian_name}</p>
              <p className="guardian-phone">{student.guardian_phone}</p>
            </div>
          </CardContent>
        </Card>

        {/* Stats Card */}
        {report && (
          <Card className="stats-card">
            <CardHeader>
              <CardTitle>Attendance Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <AttendanceStats
                percentage={report.attendance_percentage}
                totalDays={report.total_days}
                present={report.present}
                absent={report.absent}
                late={report.late}
              />
            </CardContent>
          </Card>
        )}

        {/* Calendar Card */}
        <Card className="calendar-card">
          <CardHeader>
            <CardTitle>Attendance Calendar</CardTitle>
            <div className="calendar-nav">
              <Button variant="ghost" size="sm" onClick={() => navigateMonth(-1)}>
                Previous
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigateMonth(1)}>
                Next
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <AttendanceCalendar
              records={attendance}
              month={currentMonth}
              year={currentYear}
            />
          </CardContent>
        </Card>
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Student"
        size="lg"
      >
        <StudentForm
          initialData={student}
          onSubmit={handleUpdate}
          onCancel={() => setShowEditModal(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Student"
        size="sm"
      >
        <div className="confirm-dialog">
          <p>
            Are you sure you want to delete{' '}
            <strong>
              {student.first_name} {student.last_name}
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
