import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getSubject, getClasses, createSubject, updateSubject } from '../../api-client';
import { ClassOut, SubjectCreate, SubjectUpdate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function SubjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const isEditing = Boolean(id);

  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<SubjectCreate>({
    name: '',
    code: '',
    assigned_classes: [],
    weekly_periods: 4,
  });

  useEffect(() => {
    loadClasses();
    if (id) {
      loadSubject();
    }
  }, [id]);

  async function loadClasses() {
    try {
      const data = await getClasses();
      setClasses(data);
    } catch (error) {
      showNotification('Failed to load classes', 'error');
    }
  }

  async function loadSubject() {
    setIsLoading(true);
    try {
      const data = await getSubject(id!);
      setFormData({
        name: data.name,
        code: data.code,
        assigned_classes: data.assigned_classes,
        weekly_periods: data.weekly_periods,
      });
    } catch (error) {
      showNotification('Failed to load subject', 'error');
      navigate('/subjects');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (isEditing) {
        const updateData: SubjectUpdate = {
          name: formData.name,
          assigned_classes: formData.assigned_classes,
          weekly_periods: formData.weekly_periods,
        };
        await updateSubject(id!, updateData);
        showNotification('Subject updated successfully', 'success');
      } else {
        await createSubject(formData);
        showNotification('Subject created successfully', 'success');
      }
      navigate('/subjects');
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Failed to save subject',
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) || 0 : value,
    }));
  };

  const handleClassToggle = (classId: string) => {
    setFormData((prev) => {
      const currentClasses = prev.assigned_classes || [];
      if (currentClasses.includes(classId)) {
        return {
          ...prev,
          assigned_classes: currentClasses.filter((id) => id !== classId),
        };
      }
      return {
        ...prev,
        assigned_classes: [...currentClasses, classId],
      };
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
            onClick={() => navigate('/subjects')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">{isEditing ? 'Edit Subject' : 'Add Subject'}</h1>
            <p className="page-subtitle">
              {isEditing ? 'Update subject information' : 'Create a new subject'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Subject Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Subject Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="form-input"
                  placeholder="e.g., Mathematics"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="code">
                  Subject Code <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="code"
                  name="code"
                  className="form-input"
                  placeholder="e.g., MATH101"
                  value={formData.code}
                  onChange={handleChange}
                  required
                  disabled={isEditing}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="weekly_periods">
                  Periods per Week <span className="required">*</span>
                </label>
                <input
                  type="number"
                  id="weekly_periods"
                  name="weekly_periods"
                  className="form-input"
                  min={1}
                  max={20}
                  value={formData.weekly_periods}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Assigned Classes</label>
              <div className="checkbox-group">
                {classes.map((cls) => (
                  <label key={cls.id} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={(formData.assigned_classes || []).includes(cls.id)}
                      onChange={() => handleClassToggle(cls.id)}
                    />
                    <span>{cls.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/subjects')}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            <Save size={16} />
            {isSaving ? 'Saving...' : isEditing ? 'Update Subject' : 'Create Subject'}
          </button>
        </div>
      </form>
    </div>
  );
}
