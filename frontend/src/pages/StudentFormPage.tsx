import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getStudent, createStudent, updateStudent, getClasses } from '../api-client';
import { StudentCreate, StudentUpdate, Class } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function StudentFormPage() {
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
    admission_number: '',
    class_id: '',
    section: '',
    date_of_birth: '',
    gender: 'male' as 'male' | 'female' | 'other',
    parent_name: '',
    parent_email: '',
    parent_phone: '',
    address: '',
    status: 'active' as 'active' | 'inactive',
  });

  useEffect(() => {
    loadClasses();
    if (isEditing) {
      loadStudent();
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

  const loadStudent = async () => {
    try {
      const student = await getStudent(id!);
      setFormData({
        name: student.name,
        admission_number: student.admission_number,
        class_id: student.class_id,
        section: student.section,
        date_of_birth: student.date_of_birth,
        gender: student.gender as 'male' | 'female' | 'other',
        parent_name: student.parent_name,
        parent_email: student.parent_email,
        parent_phone: student.parent_phone,
        address: student.address || '',
        status: student.status as 'active' | 'inactive',
      });
    } catch (error) {
      showToast('error', 'Failed to load student');
      navigate('/students');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedClass = classes.find((c) => c.id === formData.class_id);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.admission_number.trim()) newErrors.admission_number = 'Admission number is required';
    if (!formData.class_id) newErrors.class_id = 'Class is required';
    if (!formData.section) newErrors.section = 'Section is required';
    if (!formData.date_of_birth) newErrors.date_of_birth = 'Date of birth is required';
    if (!formData.parent_name.trim()) newErrors.parent_name = 'Parent name is required';
    if (!formData.parent_email.trim()) newErrors.parent_email = 'Parent email is required';
    if (!formData.parent_phone.trim()) newErrors.parent_phone = 'Parent phone is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSaving(true);
    try {
      if (isEditing) {
        const updateData: StudentUpdate = {
          name: formData.name,
          class_id: formData.class_id,
          section: formData.section,
          parent_phone: formData.parent_phone,
          address: formData.address || undefined,
          status: formData.status,
        };
        await updateStudent(id!, updateData);
        showToast('success', 'Student updated', `${formData.name}'s profile has been updated`);
      } else {
        const createData: StudentCreate = {
          name: formData.name,
          admission_number: formData.admission_number,
          class_id: formData.class_id,
          section: formData.section,
          date_of_birth: formData.date_of_birth,
          gender: formData.gender,
          parent_name: formData.parent_name,
          parent_email: formData.parent_email,
          parent_phone: formData.parent_phone,
          address: formData.address || undefined,
        };
        await createStudent(createData);
        showToast('success', 'Student added', `${formData.name} has been added successfully`);
      }
      navigate('/students');
    } catch (error) {
      showToast('error', 'Failed to save student', error instanceof Error ? error.message : 'Unknown error');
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
        <button onClick={() => navigate('/students')} className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={18} />
          Back to Students
        </button>
        <h1 className="page-title">{isEditing ? 'Edit Student' : 'Add New Student'}</h1>
        <p className="page-subtitle">
          {isEditing ? 'Update student information' : 'Enter student details to create a new record'}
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
                  placeholder="Enter student name"
                />
                {errors.name && <div className="form-error">{errors.name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Admission Number *</label>
                <input
                  type="text"
                  name="admission_number"
                  className={`form-input ${errors.admission_number ? 'form-input-error' : ''}`}
                  value={formData.admission_number}
                  onChange={handleChange}
                  placeholder="e.g., STU001"
                  disabled={isEditing}
                />
                {errors.admission_number && <div className="form-error">{errors.admission_number}</div>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input
                  type="date"
                  name="date_of_birth"
                  className={`form-input ${errors.date_of_birth ? 'form-input-error' : ''}`}
                  value={formData.date_of_birth}
                  onChange={handleChange}
                />
                {errors.date_of_birth && <div className="form-error">{errors.date_of_birth}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Gender *</label>
                <select
                  name="gender"
                  className="form-select"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  name="class_id"
                  className={`form-select ${errors.class_id ? 'form-input-error' : ''}`}
                  value={formData.class_id}
                  onChange={handleChange}
                >
                  <option value="">Select Class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
                {errors.class_id && <div className="form-error">{errors.class_id}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <select
                  name="section"
                  className={`form-select ${errors.section ? 'form-input-error' : ''}`}
                  value={formData.section}
                  onChange={handleChange}
                  disabled={!formData.class_id}
                >
                  <option value="">Select Section</option>
                  {selectedClass?.sections.map((section) => (
                    <option key={section} value={section}>
                      {section}
                    </option>
                  ))}
                </select>
                {errors.section && <div className="form-error">{errors.section}</div>}
              </div>
            </div>

            {isEditing && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  name="status"
                  className="form-select"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Parent/Guardian Information</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Parent Name *</label>
                <input
                  type="text"
                  name="parent_name"
                  className={`form-input ${errors.parent_name ? 'form-input-error' : ''}`}
                  value={formData.parent_name}
                  onChange={handleChange}
                  placeholder="Enter parent name"
                />
                {errors.parent_name && <div className="form-error">{errors.parent_name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Parent Email *</label>
                <input
                  type="email"
                  name="parent_email"
                  className={`form-input ${errors.parent_email ? 'form-input-error' : ''}`}
                  value={formData.parent_email}
                  onChange={handleChange}
                  placeholder="parent@example.com"
                  disabled={isEditing}
                />
                {errors.parent_email && <div className="form-error">{errors.parent_email}</div>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <input
                  type="tel"
                  name="parent_phone"
                  className={`form-input ${errors.parent_phone ? 'form-input-error' : ''}`}
                  value={formData.parent_phone}
                  onChange={handleChange}
                  placeholder="555-0123"
                />
                {errors.parent_phone && <div className="form-error">{errors.parent_phone}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input
                  type="text"
                  name="address"
                  className="form-input"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter address"
                />
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/students')}>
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
                {isEditing ? 'Update Student' : 'Add Student'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
