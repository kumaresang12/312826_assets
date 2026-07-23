import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import { Card } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { StudentCreate, Class } from '../../types';

export default function StudentFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingStudent, setFetchingStudent] = useState(isEditing);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
    const fetchClasses = async () => {
      try {
        const data = await apiClient.getClasses();
        setClasses(data);
      } catch (err) {
        console.error('Failed to fetch classes:', err);
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    if (isEditing && id) {
      const fetchStudent = async () => {
        try {
          const student = await apiClient.getStudent(id);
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
          });
        } catch (err) {
          setError('Failed to load student data');
        } finally {
          setFetchingStudent(false);
        }
      };
      fetchStudent();
    }
  }, [id, isEditing]);

  useEffect(() => {
    if (formData.class_id) {
      const selectedClass = classes.find(c => c.id === formData.class_id);
      if (selectedClass) {
        setSections(selectedClass.sections);
        if (!selectedClass.sections.includes(formData.section)) {
          setFormData(prev => ({ ...prev, section: selectedClass.sections[0] || '' }));
        }
      }
    } else {
      setSections([]);
    }
  }, [formData.class_id, classes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isEditing && id) {
        await apiClient.updateStudent(id, formData);
        setSuccess('Student updated successfully');
        setTimeout(() => navigate(`/students/${id}`), 1500);
      } else {
        const student = await apiClient.createStudent(formData);
        setSuccess('Student created successfully');
        setTimeout(() => navigate(`/students/${student.id}`), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingStudent) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading student...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isEditing ? 'Edit Student' : 'Add Student'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Students', path: '/students' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      />

      <Card style={{ maxWidth: 800 }}>
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <form onSubmit={handleSubmit} style={{ marginTop: error || success ? 'var(--space-4)' : 0 }}>
          <h3 style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-lg)' }}>
            Student Information
          </h3>

          <div className="form-row">
            <Input
              label="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Admission Number"
              value={formData.admission_number}
              onChange={(e) => setFormData({ ...formData, admission_number: e.target.value })}
              required
              disabled={isEditing}
            />
          </div>

          <div className="form-row">
            <Select
              label="Class"
              options={classes.map(c => ({ value: c.id, label: c.name }))}
              value={formData.class_id}
              onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
              placeholder="Select class"
              required
            />
            <Select
              label="Section"
              options={sections.map(s => ({ value: s, label: s }))}
              value={formData.section}
              onChange={(e) => setFormData({ ...formData, section: e.target.value })}
              placeholder="Select section"
              required
              disabled={!formData.class_id}
            />
          </div>

          <div className="form-row">
            <Input
              label="Date of Birth"
              type="date"
              value={formData.date_of_birth}
              onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              required
            />
            <Select
              label="Gender"
              options={[
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
                { value: 'other', label: 'Other' },
              ]}
              value={formData.gender}
              onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'male' | 'female' | 'other' })}
              required
            />
          </div>

          <h3 style={{ margin: 'var(--space-6) 0 var(--space-4)', fontSize: 'var(--font-size-lg)' }}>
            Parent/Guardian Information
          </h3>

          <div className="form-row">
            <Input
              label="Parent Name"
              value={formData.parent_name}
              onChange={(e) => setFormData({ ...formData, parent_name: e.target.value })}
              required
            />
            <Input
              label="Parent Email"
              type="email"
              value={formData.parent_email}
              onChange={(e) => setFormData({ ...formData, parent_email: e.target.value })}
              required
            />
          </div>

          <div className="form-row">
            <Input
              label="Parent Phone"
              value={formData.parent_phone}
              onChange={(e) => setFormData({ ...formData, parent_phone: e.target.value })}
              required
            />
            <Input
              label="Address"
              value={formData.address || ''}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {isEditing ? 'Update Student' : 'Create Student'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
