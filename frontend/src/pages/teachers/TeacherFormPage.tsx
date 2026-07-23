import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { api } from '../../api-client';
import type { TeacherCreate } from '../../types';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function TeacherFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const isEditing = Boolean(id);

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<TeacherCreate>({
    name: '',
    email: '',
    phone: '',
    department: '',
    initial_password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEditing && id) {
      fetchTeacher(id);
    }
  }, [id, isEditing]);

  const fetchTeacher = async (teacherId: string) => {
    setIsLoading(true);
    try {
      const teacher = await api.getTeacher(teacherId);
      setFormData({
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone || '',
        department: teacher.department || '',
        initial_password: '',
      });
    } catch (error) {
      showToast('error', 'Error', 'Failed to load teacher data');
      navigate('/teachers');
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!isEditing && !formData.initial_password) newErrors.initial_password = 'Password is required';
    else if (!isEditing && formData.initial_password.length < 8) newErrors.initial_password = 'Password must be at least 8 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSaving(true);
    try {
      if (isEditing && id) {
        await api.updateTeacher(id, formData);
        showToast('success', 'Success', 'Teacher updated successfully');
      } else {
        await api.createTeacher(formData);
        showToast('success', 'Success', 'Teacher created successfully');
      }
      navigate('/teachers');
    } catch (error) {
      const message = (error as { detail?: string })?.detail || 'Failed to save teacher';
      showToast('error', 'Error', message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (field: keyof TeacherCreate, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  if (isLoading) return <div className="loading-container"><LoadingSpinner /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate('/teachers')}><ArrowLeft size={20} /></button>
          <div><h1 className="page-title">{isEditing ? 'Edit Teacher' : 'Add New Teacher'}</h1><p className="page-subtitle">{isEditing ? 'Update information' : 'Enter details'}</p></div>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Teacher Information</h3></div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Full Name *</label>
                <input type="text" className={`form-input ${errors.name ? 'error' : ''}`} value={formData.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="Enter name" />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" className={`form-input ${errors.email ? 'error' : ''}`} value={formData.email} onChange={(e) => handleChange('email', e.target.value)} placeholder="teacher@school.edu" />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="tel" className="form-input" value={formData.phone || ''} onChange={(e) => handleChange('phone', e.target.value)} placeholder="+1234567890" />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-select" value={formData.department || ''} onChange={(e) => handleChange('department', e.target.value)}>
                  <option value="">Select Department</option>
                  <option value="Science">Science</option>
                  <option value="Mathematics">Mathematics</option>
                  <option value="English">English</option>
                  <option value="Social Studies">Social Studies</option>
                </select>
              </div>
              {!isEditing && (
                <div className="form-group">
                  <label className="form-label">Initial Password *</label>
                  <input type="password" className={`form-input ${errors.initial_password ? 'error' : ''}`} value={formData.initial_password} onChange={(e) => handleChange('initial_password', e.target.value)} placeholder="Minimum 8 characters" />
                  {errors.initial_password && <span className="form-error">{errors.initial_password}</span>}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/teachers')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}><Save size={16} />{isSaving ? 'Saving...' : isEditing ? 'Update' : 'Create'}</button>
        </div>
      </form>
    </div>
  );
}
