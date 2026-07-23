import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getStudent, getClasses, createStudent, updateStudent } from '../../api-client';
import { ClassOut, StudentCreate, StudentUpdate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function StudentFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const isEditing = Boolean(id);

  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<StudentCreate>({
    name: '',
    admission_number: '',
    class_id: '',
    section: '',
    date_of_birth: '',
    gender: 'male',
    parent_name: '',
    parent_email: '',
    parent_phone: '',
    address: '',
  });
  const [sections, setSections] = useState<string[]>([]);

  useEffect(() => {
    loadClasses();
    if (id) {
      loadStudent();
    }
  }, [id]);

  useEffect(() => {
    if (formData.class_id) {
      const selectedClass = classes.find((c) => c.id === formData.class_id);
      setSections(selectedClass?.sections || []);
    } else {
      setSections([]);
    }
  }, [formData.class_id, classes]);

  async function loadClasses() {
    try {
      const data = await getClasses();
      setClasses(data);
    } catch (error) {
      showNotification('Failed to load classes', 'error');
    }
  }

  async function loadStudent() {
    setIsLoading(true);
    try {
      const data = await getStudent(id!);
      setFormData({
        name: data.name,
        admission_number: data.admission_number,
        class_id: data.class_id,
        section: data.section,
        date_of_birth: '',
        gender: data.gender as 'male' | 'female' | 'other',
        parent_name: data.parent_name,
        parent_email: data.parent_email,
        parent_phone: '',
        address: '',
      });
    } catch (error) {
      showNotification('Failed to load student', 'error');
      navigate('/students');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (isEditing) {
        const updateData: StudentUpdate = {
          name: formData.name,
          class_id: formData.class_id,
          section: formData.section,
          parent_phone: formData.parent_phone,
          address: formData.address || undefined,
        };
        await updateStudent(id!, updateData);
        showNotification('Student updated successfully', 'success');
      } else {
        await createStudent(formData);
        showNotification('Student created successfully', 'success');
      }
      navigate('/students');
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Failed to save student',
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
            onClick={() => navigate('/students')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">{isEditing ? 'Edit Student' : 'Add Student'}</h1>
            <p className="page-subtitle">
              {isEditing ? 'Update student information' : 'Create a new student record'}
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
                  <label className="form-label" htmlFor="admission_number">
                    Admission Number <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="admission_number"
                    name="admission_number"
                    className="form-input"
                    value={formData.admission_number}
                    onChange={handleChange}
                    required
                    disabled={isEditing}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="date_of_birth">
                    Date of Birth <span className="required">*</span>
                  </label>
                  <input
                    type="date"
                    id="date_of_birth"
                    name="date_of_birth"
                    className="form-input"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    required={!isEditing}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="gender">
                    Gender <span className="required">*</span>
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    className="form-select"
                    value={formData.gender}
                    onChange={handleChange}
                    required
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Academic Information</h3>
            </div>
            <div className="card-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="class_id">
                    Class <span className="required">*</span>
                  </label>
                  <select
                    id="class_id"
                    name="class_id"
                    className="form-select"
                    value={formData.class_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="section">
                    Section <span className="required">*</span>
                  </label>
                  <select
                    id="section"
                    name="section"
                    className="form-select"
                    value={formData.section}
                    onChange={handleChange}
                    required
                    disabled={!formData.class_id}
                  >
                    <option value="">Select Section</option>
                    {sections.map((section) => (
                      <option key={section} value={section}>
                        {section}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Parent Information</h3>
            </div>
            <div className="card-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="parent_name">
                    Parent Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="parent_name"
                    name="parent_name"
                    className="form-input"
                    value={formData.parent_name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="parent_email">
                    Parent Email <span className="required">*</span>
                  </label>
                  <input
                    type="email"
                    id="parent_email"
                    name="parent_email"
                    className="form-input"
                    value={formData.parent_email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="parent_phone">
                    Parent Phone <span className="required">*</span>
                  </label>
                  <input
                    type="tel"
                    id="parent_phone"
                    name="parent_phone"
                    className="form-input"
                    value={formData.parent_phone}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Contact Information</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label" htmlFor="address">
                  Address
                </label>
                <textarea
                  id="address"
                  name="address"
                  className="form-input"
                  rows={3}
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/students')}
          >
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
