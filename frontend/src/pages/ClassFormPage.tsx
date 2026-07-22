import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Plus, X } from 'lucide-react';
import { getClass, createClass, updateClass, getTeachers } from '../api-client';
import { ClassCreate, ClassUpdate, Teacher } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function ClassFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const isEditing = !!id;

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newSection, setNewSection] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    sections: ['A'] as string[],
    academic_year: '2024-25',
    class_teacher_id: '',
  });

  useEffect(() => {
    loadTeachers();
    if (isEditing) {
      loadClass();
    }
  }, [id]);

  const loadTeachers = async () => {
    try {
      const data = await getTeachers({ page_size: 100 });
      setTeachers(data.items);
    } catch (error) {
      console.error('Failed to load teachers:', error);
    }
  };

  const loadClass = async () => {
    try {
      const cls = await getClass(id!);
      setFormData({
        name: cls.name,
        sections: cls.sections,
        academic_year: cls.academic_year,
        class_teacher_id: cls.class_teacher_id || '',
      });
    } catch (error) {
      showToast('error', 'Failed to load class');
      navigate('/classes');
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

  const addSection = () => {
    if (newSection.trim() && !formData.sections.includes(newSection.trim().toUpperCase())) {
      setFormData((prev) => ({
        ...prev,
        sections: [...prev.sections, newSection.trim().toUpperCase()],
      }));
      setNewSection('');
    }
  };

  const removeSection = (section: string) => {
    setFormData((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s !== section),
    }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (formData.sections.length === 0) newErrors.sections = 'At least one section is required';
    if (!formData.academic_year.trim()) newErrors.academic_year = 'Academic year is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSaving(true);
    try {
      if (isEditing) {
        const updateData: ClassUpdate = {
          name: formData.name,
          sections: formData.sections,
          class_teacher_id: formData.class_teacher_id || undefined,
        };
        await updateClass(id!, updateData);
        showToast('success', 'Class updated', `${formData.name} has been updated`);
      } else {
        const createData: ClassCreate = {
          name: formData.name,
          sections: formData.sections,
          academic_year: formData.academic_year,
        };
        await createClass(createData);
        showToast('success', 'Class added', `${formData.name} has been created`);
      }
      navigate('/classes');
    } catch (error) {
      showToast('error', 'Failed to save class', error instanceof Error ? error.message : 'Unknown error');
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
        <button onClick={() => navigate('/classes')} className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={18} />
          Back to Classes
        </button>
        <h1 className="page-title">{isEditing ? 'Edit Class' : 'Add New Class'}</h1>
        <p className="page-subtitle">
          {isEditing ? 'Update class information' : 'Create a new class for the school'}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Class Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Class Name *</label>
                <input
                  type="text"
                  name="name"
                  className={`form-input ${errors.name ? 'form-input-error' : ''}`}
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g., Class 10"
                />
                {errors.name && <div className="form-error">{errors.name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <input
                  type="text"
                  name="academic_year"
                  className={`form-input ${errors.academic_year ? 'form-input-error' : ''}`}
                  value={formData.academic_year}
                  onChange={handleChange}
                  placeholder="e.g., 2024-25"
                  disabled={isEditing}
                />
                {errors.academic_year && <div className="form-error">{errors.academic_year}</div>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Sections *</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                {formData.sections.map((section) => (
                  <span
                    key={section}
                    className="badge badge-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}
                  >
                    Section {section}
                    <button
                      type="button"
                      onClick={() => removeSection(section)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <input
                  type="text"
                  className="form-input"
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                  placeholder="Add section (e.g., C)"
                  style={{ maxWidth: '200px' }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSection();
                    }
                  }}
                />
                <button type="button" className="btn btn-secondary" onClick={addSection}>
                  <Plus size={16} />
                  Add
                </button>
              </div>
              {errors.sections && <div className="form-error">{errors.sections}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Class Teacher</label>
              <select
                name="class_teacher_id"
                className="form-select"
                value={formData.class_teacher_id}
                onChange={handleChange}
              >
                <option value="">No class teacher assigned</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name} ({teacher.department})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/classes')}>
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
                {isEditing ? 'Update Class' : 'Create Class'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
