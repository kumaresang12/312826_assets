import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { api } from '../../api-client';
import type { SubjectCreate } from '../../types';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function SubjectFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const isEditing = Boolean(id);

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<SubjectCreate>({
    name: '',
    code: '',
    description: '',
    weekly_periods: 5,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEditing && id) fetchSubject(id);
  }, [id, isEditing]);

  const fetchSubject = async (subjectId: string) => {
    setIsLoading(true);
    try {
      const subject = await api.getSubject(subjectId);
      setFormData({
        name: subject.name,
        code: subject.code,
        description: subject.description || '',
        weekly_periods: subject.weekly_periods || 5,
      });
    } catch (error) {
      showToast('error', 'Error', 'Failed to load subject');
      navigate('/subjects');
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.code.trim()) newErrors.code = 'Code is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSaving(true);
    try {
      if (isEditing && id) {
        await api.updateSubject(id, formData);
        showToast('success', 'Success', 'Subject updated');
      } else {
        await api.createSubject(formData);
        showToast('success', 'Success', 'Subject created');
      }
      navigate('/subjects');
    } catch (error) {
      showToast('error', 'Error', 'Failed to save subject');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="loading-container"><LoadingSpinner /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate('/subjects')}><ArrowLeft size={20} /></button>
          <div><h1 className="page-title">{isEditing ? 'Edit Subject' : 'Add Subject'}</h1></div>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Subject Information</h3></div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Subject Name *</label>
                <input type="text" className={`form-input ${errors.name ? 'error' : ''}`} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Mathematics" />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Subject Code *</label>
                <input type="text" className={`form-input ${errors.code ? 'error' : ''}`} value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} placeholder="e.g., MATH101" />
                {errors.code && <span className="form-error">{errors.code}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Weekly Periods</label>
                <input type="number" className="form-input" value={formData.weekly_periods || ''} onChange={(e) => setFormData({ ...formData, weekly_periods: parseInt(e.target.value) || 5 })} />
              </div>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} />
              </div>
            </div>
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/subjects')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}><Save size={16} />{isSaving ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
