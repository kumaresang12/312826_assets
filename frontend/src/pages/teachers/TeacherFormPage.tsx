import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getTeacher, getClasses, getSubjects, createTeacher, updateTeacher } from '../../api-client';
import { ClassOut, Subject, TeacherCreate, TeacherUpdate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function TeacherFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const isEditing = Boolean(id);

  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<TeacherCreate>({
    name: '',
    email: '',
    phone: '',
    department: '',
    assigned_classes: [],
    assigned_subjects: [],
  });

  useEffect(() => {
    loadOptions();
    if (id) {
      loadTeacher();
    }
  }, [id]);

  async function loadOptions() {
    try {
      const [classesData, subjectsData] = await Promise.all([
        getClasses(),
        getSubjects(),
      ]);
      setClasses(classesData);
      setSubjects(subjectsData);
    } catch (error) {
      showNotification('Failed to load options', 'error');
    }
  }

  async function loadTeacher() {
    setIsLoading(true);
    try {
      const data = await getTeacher(id!);
      setFormData({
        name: data.name,
        email: data.email,
        phone: '',
        department: data.department,
        assigned_classes: data.assigned_classes,
        assigned_subjects: data.assigned_subjects,
      });
    } catch (error) {
      showNotification('Failed to load teacher', 'error');
      navigate('/teachers');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (isEditing) {
        const updateData: TeacherUpdate = {
          name: formData.name,
          phone: formData.phone,
          department: formData.department,
          assigned_classes: formData.assigned_classes,
          assigned_subjects: formData.assigned_subjects,
        };
        await updateTeacher(id!, updateData);
        showNotification('Teacher updated successfully', 'success');
      } else {
        await createTeacher(formData);
        showNotification('Teacher created successfully', 'success');
      }
      navigate('/teachers');
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Failed to save teacher',
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleMultiSelect = (field: 'assigned_classes' | 'assigned_subjects', value: string) => {
    setFormData((prev) => {
      const current = prev[field] || [];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter((v) => v !== value) };
      }
      return { ...prev, [field]: [...current, value] };
    });
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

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
            <h1 className="page-title">{isEditing ? 'Edit Teacher' : 'Add Teacher'}</h1>
            <p className="page-subtitle">
              {isEditing ? 'Update teacher information' : 'Create a new teacher record'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Personal Information</h3>
            </div>
            <div className="card-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="name">
                    Full Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    className="form-input"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="email">
                    Email <span className="required">*</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className="form-input"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    disabled={isEditing}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="phone">
                    Phone <span className="required">*</span>
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    className="form-input"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="department">
                    Department <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="department"
                    name="department"
                    className="form-input"
                    value={formData.department}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Assignments</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Assigned Classes</label>
                <div className="checkbox-group">
                  {classes.map((cls) => (
                    <label key={cls.id} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={(formData.assigned_classes || []).includes(cls.id)}
                        onChange={() => handleMultiSelect('assigned_classes', cls.id)}
                      />
                      <span>{cls.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group mt-4">
                <label className="form-label">Assigned Subjects</label>
                <div className="checkbox-group">
                  {subjects.map((subject) => (
                    <label key={subject.id} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={(formData.assigned_subjects || []).includes(subject.id)}
                        onChange={() => handleMultiSelect('assigned_subjects', subject.id)}
                      />
                      <span>{subject.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/teachers')}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            <Save size={16} />
            {isSaving ? 'Saving...' : isEditing ? 'Update Teacher' : 'Create Teacher'}
          </button>
        </div>
      </form>
    </div>
  );
}
