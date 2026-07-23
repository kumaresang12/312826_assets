import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Plus, X } from 'lucide-react';
import { getClass, getTeachers, createClass, updateClass } from '../../api-client';
import { Teacher, ClassCreate, ClassUpdate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function ClassFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const isEditing = Boolean(id);

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<ClassCreate>({
    name: '',
    sections: ['A'],
    academic_year: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1).toString().slice(2),
  });
  const [newSection, setNewSection] = useState('');

  useEffect(() => {
    loadTeachers();
    if (id) {
      loadClass();
    }
  }, [id]);

  async function loadTeachers() {
    try {
      const data = await getTeachers();
      setTeachers(data);
    } catch (error) {
      showNotification('Failed to load teachers', 'error');
    }
  }

  async function loadClass() {
    setIsLoading(true);
    try {
      const data = await getClass(id!);
      setFormData({
        name: data.name,
        sections: data.sections,
        academic_year: data.academic_year,
      });
    } catch (error) {
      showNotification('Failed to load class', 'error');
      navigate('/classes');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.sections.length === 0) {
      showNotification('Please add at least one section', 'error');
      return;
    }

    setIsSaving(true);

    try {
      if (isEditing) {
        const updateData: ClassUpdate = {
          name: formData.name,
          sections: formData.sections,
          academic_year: formData.academic_year,
        };
        await updateClass(id!, updateData);
        showNotification('Class updated successfully', 'success');
      } else {
        await createClass(formData);
        showNotification('Class created successfully', 'success');
      }
      navigate('/classes');
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Failed to save class',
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

  const addSection = () => {
    const section = newSection.trim().toUpperCase();
    if (section && !formData.sections.includes(section)) {
      setFormData((prev) => ({
        ...prev,
        sections: [...prev.sections, section],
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
            onClick={() => navigate('/classes')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">{isEditing ? 'Edit Class' : 'Add Class'}</h1>
            <p className="page-subtitle">
              {isEditing ? 'Update class information' : 'Create a new class'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Class Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Class Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="form-input"
                  placeholder="e.g., Class 10"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="academic_year">
                  Academic Year <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="academic_year"
                  name="academic_year"
                  className="form-input"
                  placeholder="e.g., 2024-25"
                  value={formData.academic_year}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Sections</label>
              <div className="flex gap-2 mb-3" style={{ flexWrap: 'wrap' }}>
                {formData.sections.map((section) => (
                  <div
                    key={section}
                    className="badge badge-primary"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      padding: 'var(--space-2) var(--space-3)',
                    }}
                  >
                    {section}
                    <button
                      type="button"
                      onClick={() => removeSection(section)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'flex',
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Add section (e.g., A)"
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSection())}
                  style={{ maxWidth: 200 }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addSection}
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/classes')}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            <Save size={16} />
            {isSaving ? 'Saving...' : isEditing ? 'Update Class' : 'Create Class'}
          </button>
        </div>
      </form>
    </div>
  );
}
