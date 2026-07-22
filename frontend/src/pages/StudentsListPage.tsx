import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { DataTable, Column } from '../components/common/DataTable';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { PageLoading } from '../components/common/LoadingSpinner';
import { EmptyState } from '../components/common/EmptyState';
import { StudentForm } from '../components/students/StudentForm';
import { studentsApi, classesApi, sectionsApi } from '../api-client';
import type { Student, StudentCreate, Class, Section } from '../types';

export function StudentsListPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentsData, classesData, sectionsData] = await Promise.all([
          studentsApi.list(),
          classesApi.list(),
          sectionsApi.list(),
        ]);
        setStudents(studentsData);
        setClasses(classesData);
        setSections(sectionsData);
      } catch (error) {
        console.error('Failed to load students:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAddStudent = async (data: StudentCreate) => {
    setIsSubmitting(true);
    try {
      const newStudent = await studentsApi.create(data);
      setStudents((prev) => [...prev, newStudent]);
      setShowAddModal(false);
    } catch (error) {
      console.error('Failed to create student:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      !search ||
      student.first_name.toLowerCase().includes(search.toLowerCase()) ||
      student.last_name.toLowerCase().includes(search.toLowerCase()) ||
      student.admission_number.toLowerCase().includes(search.toLowerCase());

    const matchesClass = !classFilter || student.class_id === classFilter;
    const matchesSection = !sectionFilter || student.section_id === sectionFilter;

    return matchesSearch && matchesClass && matchesSection;
  });

  const filteredSections = classFilter
    ? sections.filter((s) => s.class_id === classFilter)
    : sections;

  const columns: Column<Student>[] = [
    {
      key: 'admission_number',
      header: 'Admission #',
      sortable: true,
      width: '120px',
    },
    {
      key: 'first_name',
      header: 'Name',
      sortable: true,
      render: (student) => `${student.first_name} ${student.last_name}`,
    },
    {
      key: 'email',
      header: 'Email',
      sortable: true,
    },
    {
      key: 'class_id',
      header: 'Class',
      render: (student) => {
        const cls = classes.find((c) => c.id === student.class_id);
        const sec = sections.find((s) => s.id === student.section_id);
        return cls && sec ? `${cls.name} - ${sec.name}` : '-';
      },
    },
    {
      key: 'guardian_name',
      header: 'Guardian',
      sortable: true,
    },
  ];

  if (loading) {
    return <PageLoading message="Loading students..." />;
  }

  return (
    <div className="students-page">
      <div className="page-header">
        <div className="page-header__filters">
          <div className="search-input">
            <Search size={18} className="search-input__icon" />
            <Input
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setSectionFilter('');
            }}
            options={classes.map((c) => ({ value: c.id, label: c.name }))}
            placeholder="All Classes"
          />
          <Select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            options={filteredSections.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="All Sections"
            disabled={!classFilter}
          />
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          Add Student
        </Button>
      </div>

      {filteredStudents.length === 0 ? (
        <EmptyState
          type="students"
          action={
            <Button onClick={() => setShowAddModal(true)}>
              <Plus size={18} />
              Add Student
            </Button>
          }
        />
      ) : (
        <DataTable
          data={filteredStudents}
          columns={columns}
          keyExtractor={(student) => student.id}
          onRowClick={(student) => navigate(`/students/${student.id}`)}
          pageSize={15}
        />
      )}

      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Student"
        size="lg"
      >
        <StudentForm
          onSubmit={handleAddStudent}
          onCancel={() => setShowAddModal(false)}
          isLoading={isSubmitting}
        />
      </Modal>
    </div>
  );
}
