import React, { useEffect, useState } from 'react';
import { Check, AlertCircle } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { Input } from '../components/common/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { PageLoading } from '../components/common/LoadingSpinner';
import { EmptyState } from '../components/common/EmptyState';
import { AttendanceGrid } from '../components/attendance/AttendanceGrid';
import {
  classesApi,
  sectionsApi,
  subjectsApi,
  studentsApi,
  teachersApi,
  attendanceApi,
} from '../api-client';
import type {
  Class,
  Section,
  Subject,
  Student,
  Teacher,
  AttendanceStatus,
  AttendanceCreate,
} from '../types';
import { getTodayISO } from '../utils';

export function AttendanceMarkingPage() {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Selections
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [selectedDate, setSelectedDate] = useState(getTodayISO());

  // Attendance records
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceStatus>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesData, sectionsData, subjectsData, teachersData] = await Promise.all([
          classesApi.list(),
          sectionsApi.list(),
          subjectsApi.list(),
          teachersApi.list(),
        ]);
        setClasses(classesData);
        setSections(sectionsData);
        setSubjects(subjectsData);
        setTeachers(teachersData);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const fetchStudents = async () => {
      if (!selectedClass || !selectedSection) {
        setStudents([]);
        return;
      }

      try {
        const data = await studentsApi.list({
          class_id: selectedClass,
          section_id: selectedSection,
        });
        setStudents(data);

        // Initialize all students as present by default
        const initialRecords: Record<string, AttendanceStatus> = {};
        data.forEach((student) => {
          initialRecords[student.id] = 'P';
        });
        setAttendanceRecords(initialRecords);
      } catch (error) {
        console.error('Failed to load students:', error);
      }
    };

    fetchStudents();
  }, [selectedClass, selectedSection]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    const newRecords: Record<string, AttendanceStatus> = {};
    students.forEach((student) => {
      newRecords[student.id] = status;
    });
    setAttendanceRecords(newRecords);
  };

  const handleSubmit = async () => {
    if (!selectedClass || !selectedSection || !selectedSubject || !selectedTeacher) {
      setSubmitError('Please select all required fields');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    setSubmitSuccess(false);

    try {
      const records: AttendanceCreate[] = students.map((student) => ({
        student_id: student.id,
        subject_id: selectedSubject,
        class_id: selectedClass,
        section_id: selectedSection,
        date: selectedDate,
        status: attendanceRecords[student.id] || 'P',
        marked_by: selectedTeacher,
      }));

      await attendanceApi.createBulk(records);
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to submit attendance:', error);
      setSubmitError('Failed to submit attendance. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredSections = sections.filter((s) => s.class_id === selectedClass);

  if (loading) {
    return <PageLoading message="Loading..." />;
  }

  return (
    <div className="attendance-marking-page">
      <Card className="selection-card">
        <CardHeader>
          <CardTitle>Select Class & Subject</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="selection-grid">
            <Select
              label="Class"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSection('');
              }}
              options={classes.map((c) => ({ value: c.id, label: c.name }))}
              placeholder="Select class"
            />
            <Select
              label="Section"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              options={filteredSections.map((s) => ({ value: s.id, label: s.name }))}
              placeholder="Select section"
              disabled={!selectedClass}
            />
            <Select
              label="Subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              options={subjects.map((s) => ({ value: s.id, label: s.name }))}
              placeholder="Select subject"
            />
            <Select
              label="Teacher"
              value={selectedTeacher}
              onChange={(e) => setSelectedTeacher(e.target.value)}
              options={teachers.map((t) => ({
                value: t.id,
                label: `${t.first_name} ${t.last_name}`,
              }))}
              placeholder="Select teacher"
            />
            <Input
              label="Date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {selectedClass && selectedSection && students.length > 0 ? (
        <Card className="attendance-card">
          <CardHeader>
            <CardTitle>
              Mark Attendance ({students.length} students)
            </CardTitle>
            <div className="quick-actions">
              <Button variant="ghost" size="sm" onClick={() => handleMarkAll('P')}>
                All Present
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleMarkAll('A')}>
                All Absent
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <AttendanceGrid
              students={students}
              records={attendanceRecords}
              onStatusChange={handleStatusChange}
              disabled={isSubmitting}
            />

            {submitError && (
              <div className="submit-error">
                <AlertCircle size={16} />
                <span>{submitError}</span>
              </div>
            )}

            {submitSuccess && (
              <div className="submit-success">
                <Check size={16} />
                <span>Attendance submitted successfully!</span>
              </div>
            )}

            <div className="submit-actions">
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || !selectedSubject || !selectedTeacher}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Attendance'}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : selectedClass && selectedSection && students.length === 0 ? (
        <EmptyState
          type="students"
          title="No students in this section"
          description="There are no students enrolled in the selected class and section."
        />
      ) : (
        <Card className="placeholder-card">
          <CardContent>
            <EmptyState
              type="attendance"
              title="Select class and section"
              description="Choose a class and section above to start marking attendance."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
