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
import { TeacherForm } from '../components/teachers/TeacherForm';
import { teachersApi, subjectsApi } from '../api-client';
import type { Teacher, TeacherCreate, Subject } from '../types';

export function TeachersListPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [teachersData, subjectsData] = await Promise.all([
          teachersApi.list(),
          subjectsApi.list(),
        ]);
        setTeachers(teachersData);
        setSubjects(subjectsData);
      } catch (error) {
        console.error('Failed to load teachers:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAddTeacher = async (data: TeacherCreate) => {
    setIsSubmitting(true);
    try {
      const newTeacher = await teachersApi.create(data);
      setTeachers((prev) => [...prev, newTeacher]);
      setShowAddModal(false);
    } catch (error) {
      console.error('Failed to create teacher:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const departments = Array.from(new Set(teachers.map((t) => t.department)));

  const filteredTeachers = teachers.filter((teacher) => {
    const matchesSearch =
      !search ||
      teacher.first_name.toLowerCase().includes(search.toLowerCase()) ||
      teacher.last_name.toLowerCase().includes(search.toLowerCase()) ||
      teacher.employee_id.toLowerCase().includes(search.toLowerCase());

    const matchesDepartment = !departmentFilter || teacher.department === departmentFilter;

    return matchesSearch && matchesDepartment;
  });

  const columns: Column<Teacher>[] = [
    {
      key: 'employee_id',
      header: 'Employee ID',
      sortable: true,
      width: '120px',
    },
    {
      key: 'first_name',
      header: 'Name',
      sortable: true,
      render: (teacher) => `${teacher.first_name} ${teacher.last_name}`,
    },
    {
      key: 'email',
      header: 'Email',
      sortable: true,
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
    },
    {
      key: 'subject_ids',
      header: 'Subjects',
      render: (teacher) => {
        const teacherSubjects = subjects.filter((s) =>
          teacher.subject_ids.includes(s.id)
        );
        return teacherSubjects.map((s) => s.code).join(', ') || '-';
      },
    },
  ];

  if (loading) {
    return <PageLoading message="Loading teachers..." />;
  }

  return (
    <div className="teachers-page">
      <div className="page-header">
        <div className="page-header__filters">
          <div className="search-input">
            <Search size={18} className="search-input__icon" />
            <Input
              placeholder="Search teachers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            options={departments.map((d) => ({ value: d, label: d }))}
            placeholder="All Departments"
          />
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          Add Teacher
        </Button>
      </div>

      {filteredTeachers.length === 0 ? (
        <EmptyState
          type="teachers"
          action={
            <Button onClick={() => setShowAddModal(true)}>
              <Plus size={18} />
              Add Teacher
            </Button>
          }
        />
      ) : (
        <DataTable
          data={filteredTeachers}
          columns={columns}
          keyExtractor={(teacher) => teacher.id}
          onRowClick={(teacher) => navigate(`/teachers/${teacher.id}`)}
          pageSize={15}
        />
      )}

      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Teacher"
        size="lg"
      >
        <TeacherForm
          onSubmit={handleAddTeacher}
          onCancel={() => setShowAddModal(false)}
          isLoading={isSubmitting}
        />
      </Modal>
    </div>
  );
}
