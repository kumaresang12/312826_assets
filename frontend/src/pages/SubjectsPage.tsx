import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { DataTable, Column } from '../components/common/DataTable';
import { PageLoading } from '../components/common/LoadingSpinner';
import { EmptyState } from '../components/common/EmptyState';
import { subjectsApi } from '../api-client';
import type { Subject, SubjectCreate } from '../types';

export function SubjectsPage() {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await subjectsApi.list();
        setSubjects(data);
      } catch (error) {
        console.error('Failed to load subjects:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const resetForm = () => {
    setSubjectName('');
    setSubjectCode('');
    setErrors({});
    setEditingSubject(null);
    setShowModal(false);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!subjectName.trim()) {
      newErrors.name = 'Subject name is required';
    }
    if (!subjectCode.trim()) {
      newErrors.code = 'Subject code is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      if (editingSubject) {
        const updated = await subjectsApi.update(editingSubject.id, {
          name: subjectName,
          code: subjectCode,
        });
        setSubjects((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      } else {
        const newSubject = await subjectsApi.create({
          name: subjectName,
          code: subjectCode,
        });
        setSubjects((prev) => [...prev, newSubject]);
      }
      resetForm();
    } catch (error) {
      console.error('Failed to save subject:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjectName(subject.name);
    setSubjectCode(subject.code);
    setShowModal(true);
  };

  const handleDelete = async (subjectId: string) => {
    if (!confirm('Are you sure you want to delete this subject?')) return;
    try {
      await subjectsApi.delete(subjectId);
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    } catch (error) {
      console.error('Failed to delete subject:', error);
    }
  };

  const columns: Column<Subject>[] = [
    {
      key: 'code',
      header: 'Code',
      sortable: true,
      width: '120px',
    },
    {
      key: 'name',
      header: 'Subject Name',
      sortable: true,
    },
    {
      key: 'id',
      header: 'Actions',
      width: '100px',
      render: (subject) => (
        <div className="table-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(subject);
            }}
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(subject.id);
            }}
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <PageLoading message="Loading subjects..." />;
  }

  return (
    <div className="subjects-page">
      <div className="page-header">
        <h2>Subject Catalog</h2>
        <Button onClick={() => setShowModal(true)}>
          <Plus size={18} />
          Add Subject
        </Button>
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          title="No subjects found"
          description="Start by adding subjects to the catalog."
          action={
            <Button onClick={() => setShowModal(true)}>
              <Plus size={18} />
              Add Subject
            </Button>
          }
        />
      ) : (
        <DataTable
          data={subjects}
          columns={columns}
          keyExtractor={(subject) => subject.id}
          pageSize={15}
        />
      )}

      <Modal
        isOpen={showModal}
        onClose={resetForm}
        title={editingSubject ? 'Edit Subject' : 'Add New Subject'}
        size="sm"
      >
        <div className="form-stack">
          <Input
            label="Subject Name"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            error={errors.name}
            placeholder="e.g., Mathematics"
          />
          <Input
            label="Subject Code"
            value={subjectCode}
            onChange={(e) => setSubjectCode(e.target.value)}
            error={errors.code}
            placeholder="e.g., MATH"
          />
          <div className="form-actions">
            <Button variant="secondary" onClick={resetForm}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editingSubject ? 'Save Changes' : 'Create Subject'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
