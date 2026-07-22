import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getTeacher, createTeacher, updateTeacher, getClasses, getSubjects } from '../api-client';
import { TeacherCreate, TeacherUpdate, Class, Subject } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function TeacherFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const isEditing = !!id;

  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    assigned_classes: [] as string[],
    assigned_subjects: [] as string[],
  });

  useEffect(() => {
    loadOptions();
    if (isEditing) {
      loadTeacher();
    }
  }, [id]);

  const loadOptions = async () => {
    try {
      const [classesData, subjectsData] = await Promise.all([
        getClasses(),
        getSubjects(),
      ]);
      setClasses(classesData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error('Failed to load options:', error);
    }
  };

  const loadTeacher = async () => {
    try {
      const teacher = await getTeacher(id!);
      setFormData({
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone,
        department: teacher.department,
        assigned_classes: teacher.assigned_classes,
        assigned_subjects: teacher.assigned_subjects,
      });
    } catch (error) {
      showToast('error', 'Failed to load teacher');
      navigate('/teachers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleMultiSelect = (name: string, value: string) => {
    setFormData((prev) => {
      const current = prev[name as keyof typeof prev] as string[];
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [name]: updated };
    });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    if (!formData.department.trim()) newErrors.department = 'Department is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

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
        showToast('success', 'Teacher updated', `${formData.name}'s profile has been updated`);
      } else {
        const createData: TeacherCreate = {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          department: formData.department,
          assigned_classes: formData.assigned_classes,
          assigned_subjects: formData.assigned_subjects,
        };
        await createTeacher(createData);
        showToast('success', 'Teacher added', `${formData.name} has been added successfully`);
      }
      navigate('/teachers');
    } catch (error) {
      showToast('error', 'Failed to save teacher', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <button onClick={() => navigate('/teachers')} className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={18} />
          Back to Teachers
        </button>
        <h1 className="page-title">{isEditing ? 'Edit Teacher' : 'Add New Teacher'}</h1>
        <p className="page-subtitle">
          {isEditing ? 'Update teacher information' : 'Enter teacher details to create a new record'}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Personal Information</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  className={`form-input ${errors.name ? 'form-input-error' : ''}`}
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter teacher name"
                />
                {errors.name && <div className="form-error">{errors.name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  name="email"
                  className={`form-input ${errors.email ? 'form-input-error' : ''}`}
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="teacher@school.com"
                  disabled={isEditing}
                />
                {errors.email && <div className="form-error">{errors.email}</div>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input
                  type="tel"
                  name="phone"
                  className={`form-input ${errors.phone ? 'form-input-error' : ''}`}
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="555-0123"
                />
                {errors.phone && <div className="form-error">{errors.phone}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <input
                  type="text"
                  name="department"
                  className={`form-input ${errors.department ? 'form-input-error' : ''}`}
                  value={formData.department}
                  onChange={handleChange}
                  placeholder="e.g., Science"
                />
                {errors.department && <div className="form-error">{errors.department}</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Assignments</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Assigned Classes</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  {classes.map((cls) => (
                    <label
                      key={cls.id}
                      className={`checkbox-card ${formData.assigned_classes.includes(cls.id) ? 'checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.assigned_classes.includes(cls.id)}
                        onChange={() => handleMultiSelect('assigned_classes', cls.id)}
                      />
                      <span>{cls.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Assigned Subjects</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {subjects.map((subject) => (
                  <label
                    key={subject.id}
                    className={`checkbox-card ${formData.assigned_subjects.includes(subject.id) ? 'checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={formData.assigned_subjects.includes(subject.id)}
                      onChange={() => handleMultiSelect('assigned_subjects', subject.id)}
                    />
                    <span>{subject.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/teachers')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                Saving...
              </>
            ) : (
              <>
                <Save size={18} />
                {isEditing ? 'Update Teacher' : 'Add Teacher'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
