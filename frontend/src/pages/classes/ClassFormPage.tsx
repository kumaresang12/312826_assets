import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api-client';
import type { ClassCreate, SectionCreate, Teacher } from '../../types';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ClassFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const isEditing = Boolean(id);

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [formData, setFormData] = useState<ClassCreate>({
    name: '',
    academic_year: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
    status: 'active',
    sections: [{ name: 'A', capacity: 40, class_teacher_id: null }],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchTeachers();
    if (isEditing && id) fetchClass(id);
  }, [id, isEditing]);

  const fetchTeachers = async () => {
    try {
      const response = await api.getTeachers({});
      setTeachers(response.items || []);
    } catch (error) {
      console.error('Failed to fetch teachers:', error);
    }
  };

  const fetchClass = async (classId: string) => {
    setIsLoading(true);
    try {
      const cls = await api.getClass(classId);
      setFormData({
        name: cls.name,
        academic_year: cls.academic_year,
        status: cls.status,
        sections: cls.sections.map((s) => ({ name: s.name, capacity: s.capacity || 40, class_teacher_id: s.class_teacher_id || null })),
      });
    } catch (error) {
      showToast('error', 'Error', 'Failed to load class');
      navigate('/classes');
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.academic_year.trim()) newErrors.academic_year = 'Academic year is required';
    const sections = formData.sections || [];
    if (sections.length === 0) newErrors.sections = 'At least one section is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSaving(true);
    try {
      if (isEditing && id) {
        await api.updateClass(id, formData);
        showToast('success', 'Success', 'Class updated');
      } else {
        await api.createClass(formData);
        showToast('success', 'Success', 'Class created');
      }
      navigate('/classes');
    } catch (error) {
      const message = (error as { detail?: string })?.detail || 'Failed to save class';
      showToast('error', 'Error', message);
    } finally {
      setIsSaving(false);
    }
  };

  const addSection = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const sections = formData.sections || [];
    const nextLetter = letters[sections.length] || 'X';
    setFormData({ ...formData, sections: [...sections, { name: nextLetter, capacity: 40, class_teacher_id: null }] });
  };

  const removeSection = (index: number) => {
    const sections = formData.sections || [];
    const newSections = sections.filter((_, i) => i !== index);
    setFormData({ ...formData, sections: newSections });
  };

  const updateSection = (index: number, field: keyof SectionCreate, value: string | number | null) => {
    const sections = formData.sections || [];
    const newSections = sections.map((s, i) => i === index ? { ...s, [field]: value } : s);
    setFormData({ ...formData, sections: newSections });
  };

  if (isLoading) return <div className="loading-container"><LoadingSpinner /></div>;

  const sections = formData.sections || [];

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate('/classes')}><ArrowLeft size={20} /></button>
          <div><h1 className="page-title">{isEditing ? 'Edit Class' : 'Add New Class'}</h1></div>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Class Information</h3></div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Class Name *</label>
                <input type="text" className={`form-input ${errors.name ? 'error' : ''}`} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Class 10" />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <input type="text" className={`form-input ${errors.academic_year ? 'error' : ''}`} value={formData.academic_year} onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })} placeholder="e.g., 2024-2025" />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        <div className="card" style={{ marginTop: 'var(--space-4)' }}>
          <div className="card-header">
            <h3 className="card-title">Sections</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addSection}><Plus size={14} />Add Section</button>
          </div>
          <div className="card-body">
            {sections.map((section, index) => (
              <div key={index} className="form-grid" style={{ marginBottom: 'var(--space-4)', paddingBottom: 'var(--space-4)', borderBottom: index < sections.length - 1 ? '1px solid var(--color-gray-200)' : 'none' }}>
                <div className="form-group">
                  <label className="form-label">Section Name</label>
                  <input type="text" className="form-input" value={section.name} onChange={(e) => updateSection(index, 'name', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" className="form-input" value={section.capacity || ''} onChange={(e) => updateSection(index, 'capacity', parseInt(e.target.value) || 40)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Class Teacher</label>
                  <select className="form-select" value={section.class_teacher_id || ''} onChange={(e) => updateSection(index, 'class_teacher_id', e.target.value || null)}>
                    <option value="">Select Teacher</option>
                    {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ alignSelf: 'end' }}>
                  {sections.length > 1 && (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeSection(index)}><Trash2 size={14} /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/classes')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}><Save size={16} />{isSaving ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
