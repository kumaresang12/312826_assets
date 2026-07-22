import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Select } from '../components/common/Select';
import { Input } from '../components/common/Input';
import { DataTable, Column } from '../components/common/DataTable';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { PageLoading } from '../components/common/LoadingSpinner';
import { EmptyState } from '../components/common/EmptyState';
import { AttendanceStatusBadge } from '../components/common/Badge';
import {
  classesApi,
  sectionsApi,
  subjectsApi,
  studentsApi,
  attendanceApi,
} from '../api-client';
import type { Class, Section, Subject, Student, Attendance } from '../types';
import { formatDate } from '../utils';

export function AttendanceHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);

  // Filters
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchStudent, setSearchStudent] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesData, sectionsData, subjectsData, studentsData, attendanceData] =
          await Promise.all([
            classesApi.list(),
            sectionsApi.list(),
            subjectsApi.list(),
            studentsApi.list(),
            attendanceApi.list(),
          ]);
        setClasses(classesData);
        setSections(sectionsData);
        setSubjects(subjectsData);
        setStudents(studentsData);
        setAttendance(attendanceData);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredSections = selectedClass
    ? sections.filter((s) => s.class_id === selectedClass)
    : sections;

  const filteredAttendance = attendance.filter((record) => {
    if (selectedClass && record.class_id !== selectedClass) return false;
    if (selectedSection && record.section_id !== selectedSection) return false;
    if (selectedSubject && record.subject_id !== selectedSubject) return false;

    if (dateFrom && record.date < dateFrom) return false;
    if (dateTo && record.date > dateTo) return false;

    if (searchStudent) {
      const student = students.find((s) => s.id === record.student_id);
      if (!student) return false;
      const searchLower = searchStudent.toLowerCase();
      const fullName = `${student.first_name} ${student.last_name}`.toLowerCase();
      if (!fullName.includes(searchLower) && !student.admission_number.toLowerCase().includes(searchLower)) {
        return false;
      }
    }

    return true;
  });

  const columns: Column<Attendance>[] = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      width: '120px',
      render: (record) => formatDate(record.date),
    },
    {
      key: 'student_id',
      header: 'Student',
      render: (record) => {
        const student = students.find((s) => s.id === record.student_id);
        return student ? `${student.first_name} ${student.last_name}` : 'Unknown';
      },
    },
    {
      key: 'class_id',
      header: 'Class',
      render: (record) => {
        const cls = classes.find((c) => c.id === record.class_id);
        const sec = sections.find((s) => s.id === record.section_id);
        return cls && sec ? `${cls.name} - ${sec.name}` : '-';
      },
    },
    {
      key: 'subject_id',
      header: 'Subject',
      render: (record) => {
        const subject = subjects.find((s) => s.id === record.subject_id);
        return subject ? subject.name : '-';
      },
    },
    {
      key: 'status',
      header: 'Status',
      width: '100px',
      render: (record) => <AttendanceStatusBadge status={record.status} />,
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (record) => record.remarks || '-',
    },
  ];

  if (loading) {
    return <PageLoading message="Loading attendance history..." />;
  }

  return (
    <div className="attendance-history-page">
      <Card className="filters-card">
        <CardHeader>
          <CardTitle>Filter Attendance Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="filters-grid">
            <div className="search-input">
              <Search size={18} className="search-input__icon" />
              <Input
                placeholder="Search student..."
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
              />
            </div>
            <Select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSection('');
              }}
              options={classes.map((c) => ({ value: c.id, label: c.name }))}
              placeholder="All Classes"
            />
            <Select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              options={filteredSections.map((s) => ({ value: s.id, label: s.name }))}
              placeholder="All Sections"
              disabled={!selectedClass}
            />
            <Select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              options={subjects.map((s) => ({ value: s.id, label: s.name }))}
              placeholder="All Subjects"
            />
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              placeholder="From Date"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              placeholder="To Date"
            />
          </div>
        </CardContent>
      </Card>

      {filteredAttendance.length === 0 ? (
        <EmptyState
          type="attendance"
          title="No attendance records found"
          description="No records match your filter criteria. Try adjusting your filters."
        />
      ) : (
        <DataTable
          data={filteredAttendance}
          columns={columns}
          keyExtractor={(record) => record.id}
          pageSize={20}
        />
      )}
    </div>
  );
}
