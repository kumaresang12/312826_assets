import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { studentsApi, classesApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { StudentCreate, Class, Section, ApiError } from '../../types';

export function StudentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [formData, setFormData] = useState<StudentCreate>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    roll_number: '',
    class_id: '',
    section_id: '',
    admission_date: new Date().toISOString().split('T')[0],
    date_of_birth: '',
    gender: 'male',
    phone: '',
    address: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await classesApi.list();
        setClasses(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load classes', error.detail);
      }
    };
    fetchClasses();
  }, [showError]);

  useEffect(() => {
    if (formData.class_id) {
      const selectedClass = classes.find(c => c.id === formData.class_id);
      setSections(selectedClass?.sections || []);
    } else {
      setSections([]);
    }
  }, [formData.class_id, classes]);

  useEffect(() => {
    if (id) {
      const fetchStudent = async () => {
        try {
          const data = await studentsApi.get(id);
          setFormData({
            email: data.email,
            password: '',
            first_name: data.first_name,
            last_name: data.last_name,
            roll_number: data.roll_number,
            class_id: data.class_id,
            section_id: data.section_id,
            admission_date: data.admission_date,
            date_of_birth: data.date_of_birth || '',
            gender: data.gender || 'male',
            phone: data.phone || '',
            address: data.address || '',
          });
        } catch (err) {
          const error = err as ApiError;
          showError('Failed to load student', error.detail);
          navigate('/students');
        } finally {
          setLoading(false);
        }
      };
      fetchStudent();
    } else {
      setLoading(false);
    }
  }, [id, navigate, showError]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: StudentCreate) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!isEdit && !formData.password) newErrors.password = 'Password is required';
    if (!isEdit && formData.password && formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (!formData.first_name) newErrors.first_name = 'First name is required';
    if (!formData.last_name) newErrors.last_name = 'Last name is required';
    if (!formData.roll_number) newErrors.roll_number = 'Roll number is required';
    if (!formData.class_id) newErrors.class_id = 'Class is required';
    if (!formData.section_id) newErrors.section_id = 'Section is required';
    if (!formData.admission_date) newErrors.admission_date = 'Admission date is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        await studentsApi.update(id, {
          first_name: formData.first_name,
          last_name: formData.last_name,
          roll_number: formData.roll_number,
          class_id: formData.class_id,
          section_id: formData.section_id,
          date_of_birth: formData.date_of_birth || undefined,
          gender: formData.gender,
          phone: formData.phone || undefined,
          address: formData.address || undefined,
        });
        showSuccess('Student updated successfully');
      } else {
        await studentsApi.create(formData);
        showSuccess('Student created successfully');
      }
      navigate('/students');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save student', error.detail);
    } finally {
      setSaving(false);
    }
  };

  const classOptions = [
    { value: '', label: 'Select Class' },
    ...classes.map(c => ({ value: c.id, label: c.name }))
  ];

  const sectionOptions = [
    { value: '', label: 'Select Section' },
    ...sections.map((s: Section) => ({ value: s.id, label: s.name }))
  ];

  const genderOptions = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
  ];

  if (loading) return <Loading />;

  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData((prev: StudentCreate) => ({
      ...prev,
      class_id: e.target.value,
      section_id: '',
    }));
  };

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit Student' : 'Create Student'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Students', path: '/students' },
          { label: isEdit ? 'Edit' : 'Create' },
        ]}
      />

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit}>
            <h3 style={{ marginBottom: 'var(--space-4)', fontWeight: 600 }}>Account Information</h3>
            <div className="grid-2">
              <Input
                label="Email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
                disabled={isEdit}
              />
              {!isEdit && (
                <Input
                  label="Password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                />
              )}
            </div>

            <h3 style={{ marginTop: 'var(--space-6)', marginBottom: 'var(--space-4)', fontWeight: 600 }}>Personal Information</h3>
            <div className="grid-2">
              <Input
                label="First Name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                error={errors.first_name}
              />
              <Input
                label="Last Name"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                error={errors.last_name}
              />
            </div>
            <div className="grid-2 mt-4">
              <Input
                label="Date of Birth"
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth || ''}
                onChange={handleChange}
              />
              <Select
                label="Gender"
                name="gender"
                value={formData.gender || ''}
                onChange={handleChange}
                options={genderOptions}
              />
            </div>
            <div className="grid-2 mt-4">
              <Input
                label="Phone"
                name="phone"
                value={formData.phone || ''}
                onChange={handleChange}
              />
              <Input
                label="Address"
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
              />
            </div>

            <h3 style={{ marginTop: 'var(--space-6)', marginBottom: 'var(--space-4)', fontWeight: 600 }}>Academic Information</h3>
            <div className="grid-2">
              <Input
                label="Roll Number"
                name="roll_number"
                value={formData.roll_number}
                onChange={handleChange}
                error={errors.roll_number}
              />
              <Input
                label="Admission Date"
                type="date"
                name="admission_date"
                value={formData.admission_date}
                onChange={handleChange}
                error={errors.admission_date}
              />
            </div>
            <div className="grid-2 mt-4">
              <Select
                label="Class"
                name="class_id"
                value={formData.class_id}
                onChange={handleClassChange}
                options={classOptions}
                error={errors.class_id}
              />
              <Select
                label="Section"
                name="section_id"
                value={formData.section_id}
                onChange={handleChange}
                options={sectionOptions}
                error={errors.section_id}
                disabled={!formData.class_id}
              />
            </div>

            <div className="flex gap-4 mt-6" style={{ justifyContent: 'flex-end' }}>
              <Link to="/students">
                <Button variant="secondary">Cancel</Button>
              </Link>
              <Button type="submit" loading={saving}>
                {isEdit ? 'Update Student' : 'Create Student'}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
