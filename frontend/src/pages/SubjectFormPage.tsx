import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getSubject, createSubject, updateSubject, getClasses } from '../api-client';
import { SubjectCreate, SubjectUpdate, Class } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function SubjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const isEditing = !!id;

  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    assigned_classes: [] as string[],
    weekly_periods: 4,
  });

  useEffect(() => {
    loadClasses();
    if (isEditing) {
      loadSubject();
    }
  }, [id]);

  const loadClasses = async () => {
    try {
      const data = await getClasses();
      setClasses(data);
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  };

  const loadSubject = async () => {
    try {
      const subject = await getSubject(id!);
      setFormData({
        name: subject.name,
        code: subject.code,
        assigned_classes: subject.assigned_classes,
        weekly_periods: subject.weekly_periods,
      });
    } catch (error) {
      showToast('error', 'Failed to load subject');
      navigate('/subjects');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) || 0 : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleMultiSelect = (classId: string) => {
    setFormData((prev) => {
      const updated = prev.assigned_classes.includes(classId)
        ? prev.assigned_classes.filter((c) => c !== classId)
        : [...prev.assigned_classes, classId];
      return { ...prev, assigned_classes: updated };
    });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.code.trim()) newErrors.code = 'Code is required';
    if (formData.weekly_periods < 1) newErrors.weekly_periods = 'Weekly periods must be at least 1';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSaving(true);
    try {
      if (isEditing) {
        const updateData: SubjectUpdate = {
          name: formData.name,
          assigned_classes: formData.assigned_classes,
          weekly_periods: formData.weekly_periods,
        };
        await updateSubject(id!, updateData);
        showToast('success', 'Subject updated', `${formData.name} has been updated`);
      } else {
        const createData: SubjectCreate = {
          name: formData.name,
          code: formData.code,
          assigned_classes: formData.assigned_classes,
          weekly_periods: formData.weekly_periods,
        };
        await createSubject(createData);
        showToast('success', 'Subject added', `${formData.name} has been created`);
      }
      navigate('/subjects');
    } catch (error) {
      showToast('error', 'Failed to save subject', error instanceof Error ? error.message : 'Unknown error');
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
        <button onClick={() => navigate('/subjects')} className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={18} />
          Back to Subjects
        </button>
        <h1 className="page-title">{isEditing ? 'Edit Subject' : 'Add New Subject'}</h1>
        <p className="page-subtitle">
          {isEditing ? 'Update subject information' : 'Create a new subject for the curriculum'}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Subject Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Subject Name *</label>
                <input
                  type="text"
                  name="name"
                  className={`form-input ${errors.name ? 'form-input-error' : ''}`}
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g., Mathematics"
                />
                {errors.name && <div className="form-error">{errors.name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Subject Code *</label>
                <input
                  type="text"
                  name="code"
                  className={`form-input ${errors.code ? 'form-input-error' : ''}`}
                  value={formData.code}
                  onChange={handleChange}
                  placeholder="e.g., MATH101"
                  disabled={isEditing}
                />
                {errors.code && <div className="form-error">{errors.code}</div>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Weekly Periods *</label>
              <input
                type="number"
                name="weekly_periods"
                className={`form-input ${errors.weekly_periods ? 'form-input-error' : ''}`}
                value={formData.weekly_periods}
                onChange={handleChange}
                min="1"
                max="20"
                style={{ maxWidth: '150px' }}
              />
              {errors.weekly_periods && <div className="form-error">{errors.weekly_periods}</div>}
            </div>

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
                      onChange={() => handleMultiSelect(cls.id)}
                    />
                    <span>{cls.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/subjects')}>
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
                {isEditing ? 'Update Subject' : 'Create Subject'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
