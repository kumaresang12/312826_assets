import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { api } from '../../api-client';
import type { StudentCreate, Class } from '../../types';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function StudentFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const isEditing = Boolean(id);

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [classes, setClasses] = useState<Class[]>([]);

  const [formData, setFormData] = useState<StudentCreate>({
    admission_number: '',
    roll_number: '',
    name: '',
    class_id: '',
    section_id: '',
    gender: null,
    dob: null,
    parent_name: '',
    parent_contact: '',
    email: '',
    address: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchClasses();
    if (isEditing && id) {
      fetchStudent(id);
    }
  }, [id, isEditing]);

  const fetchClasses = async () => {
    try {
      const response = await api.getClasses();
      setClasses(response.items || []);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    }
  };

  const fetchStudent = async (studentId: string) => {
    setIsLoading(true);
    try {
      const student = await api.getStudent(studentId);
      setFormData({
        admission_number: student.admission_number,
        roll_number: student.roll_number || '',
        name: student.name,
        class_id: student.class_id,
        section_id: student.section_id,
        gender: student.gender,
        dob: student.dob,
        parent_name: student.parent_name || '',
        parent_contact: student.parent_contact || '',
        email: student.email || '',
        address: student.address || '',
      });
    } catch (error) {
      showToast('error', 'Error', 'Failed to load student data');
      navigate('/students');
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.admission_number.trim()) newErrors.admission_number = 'Admission number is required';
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.class_id) newErrors.class_id = 'Class is required';
    if (!formData.section_id) newErrors.section_id = 'Section is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      if (isEditing && id) {
        await api.updateStudent(id, formData);
        showToast('success', 'Success', 'Student updated successfully');
      } else {
        await api.createStudent(formData);
        showToast('success', 'Success', 'Student created successfully');
      }
      navigate('/students');
    } catch (error) {
      const message = (error as { detail?: string })?.detail || 'Failed to save student';
      showToast('error', 'Error', message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (field: keyof StudentCreate, value: string | null) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const selectedClass = classes.find((c) => c.id === formData.class_id);

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate('/students')}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">{isEditing ? 'Edit Student' : 'Add New Student'}</h1>
            <p className="page-subtitle">{isEditing ? 'Update student information' : 'Enter student details'}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Basic Information</h3>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Admission Number *</label>
                <input
                  type="text"
                  className={`form-input ${errors.admission_number ? 'error' : ''}`}
                  value={formData.admission_number}
                  onChange={(e) => handleChange('admission_number', e.target.value)}
                  placeholder="e.g., 2024001"
                />
                {errors.admission_number && <span className="form-error">{errors.admission_number}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Roll Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.roll_number || ''}
                  onChange={(e) => handleChange('roll_number', e.target.value)}
                  placeholder="e.g., 01"
                />
              </div>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="Enter student's full name"
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className={`form-select ${errors.class_id ? 'error' : ''}`}
                  value={formData.class_id}
                  onChange={(e) => {
                    handleChange('class_id', e.target.value);
                    handleChange('section_id', '');
                  }}
                >
                  <option value="">Select Class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
                {errors.class_id && <span className="form-error">{errors.class_id}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <select
                  className={`form-select ${errors.section_id ? 'error' : ''}`}
                  value={formData.section_id}
                  onChange={(e) => handleChange('section_id', e.target.value)}
                  disabled={!formData.class_id}
                >
                  <option value="">Select Section</option>
                  {selectedClass?.sections.map((section) => (
                    <option key={section.id} value={section.id}>{section.name}</option>
                  ))}
                </select>
                {errors.section_id && <span className="form-error">{errors.section_id}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select
                  className="form-select"
                  value={formData.gender || ''}
                  onChange={(e) => handleChange('gender', e.target.value || null)}
                >
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.dob || ''}
                  onChange={(e) => handleChange('dob', e.target.value || null)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginTop: 'var(--space-4)' }}>
          <div className="card-header">
            <h3 className="card-title">Contact Information</h3>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Parent/Guardian Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.parent_name || ''}
                  onChange={(e) => handleChange('parent_name', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Contact</label>
                <input
                  type="tel"
                  className="form-input"
                  value={formData.parent_contact || ''}
                  onChange={(e) => handleChange('parent_contact', e.target.value)}
                  placeholder="+1234567890"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email || ''}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="student@example.com"
                />
              </div>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Address</label>
                <textarea
                  className="form-textarea"
                  value={formData.address || ''}
                  onChange={(e) => handleChange('address', e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/students')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            <Save size={16} />
            {isSaving ? 'Saving...' : isEditing ? 'Update Student' : 'Create Student'}
          </button>
        </div>
      </form>
    </div>
  );
}
