import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { classesApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { ClassCreate, SectionCreate, Section, ApiError } from '../../types';

export function ClassFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<ClassCreate>({
    name: '',
    grade_level: 1,
    sections: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      const fetchClass = async () => {
        try {
          const data = await classesApi.get(id);
          setFormData({
            name: data.name,
            grade_level: data.grade_level,
            sections: data.sections.map((s: Section) => ({
              name: s.name,
              class_teacher_id: s.class_teacher_id ?? undefined,
              capacity: s.capacity ?? undefined,
            })),
          });
        } catch (err) {
          const error = err as ApiError;
          showError('Failed to load class', error.detail);
          navigate('/classes');
        } finally {
          setLoading(false);
        }
      };
      fetchClass();
    }
  }, [id, navigate, showError]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) || 0 : value,
    }));
  };

  const addSection = () => {
    setFormData(prev => ({
      ...prev,
      sections: [...(prev.sections || []), { name: '', capacity: 40 }],
    }));
  };

  const removeSection = (index: number) => {
    setFormData(prev => ({
      ...prev,
      sections: (prev.sections || []).filter((_, i) => i !== index),
    }));
  };

  const updateSection = (index: number, field: keyof SectionCreate, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      sections: (prev.sections || []).map((s, i) => 
        i === index ? { ...s, [field]: value } : s
      ),
    }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name) newErrors.name = 'Class name is required';
    if (formData.grade_level < 1) newErrors.grade_level = 'Grade level must be at least 1';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        await classesApi.update(id, {
          name: formData.name,
          grade_level: formData.grade_level,
        });
        showSuccess('Class updated successfully');
      } else {
        await classesApi.create(formData);
        showSuccess('Class created successfully');
      }
      navigate('/classes');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save class', error.detail);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit Class' : 'Create Class'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Classes', path: '/classes' },
          { label: isEdit ? 'Edit' : 'Create' },
        ]}
      />

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <Input
                label="Class Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="e.g., Grade 10"
              />
              <Input
                label="Grade Level"
                type="number"
                name="grade_level"
                value={formData.grade_level.toString()}
                onChange={handleChange}
                error={errors.grade_level}
                min={1}
              />
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 style={{ fontWeight: 600 }}>Sections</h3>
                <Button type="button" variant="secondary" size="sm" onClick={addSection}>
                  <Plus size={16} />
                  Add Section
                </Button>
              </div>

              {(formData.sections || []).length === 0 ? (
                <p className="text-muted">No sections added yet. Click "Add Section" to add one.</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {(formData.sections || []).map((section, index) => (
                    <div key={index} className="flex items-end gap-4" style={{ 
                      padding: 'var(--space-4)',
                      backgroundColor: 'var(--color-bg-secondary)',
                      borderRadius: 'var(--radius-md)',
                    }}>
                      <Input
                        label="Section Name"
                        value={section.name}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateSection(index, 'name', e.target.value)}
                        placeholder="e.g., A"
                        style={{ flex: 1 }}
                      />
                      <Input
                        label="Capacity"
                        type="number"
                        value={(section.capacity || 40).toString()}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateSection(index, 'capacity', parseInt(e.target.value) || 40)}
                        style={{ width: 120 }}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSection(index)}
                      >
                        <Trash2 size={16} style={{ color: 'var(--color-danger-600)' }} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-4 mt-6" style={{ justifyContent: 'flex-end' }}>
              <Link to="/classes">
                <Button variant="secondary">Cancel</Button>
              </Link>
              <Button type="submit" loading={saving}>
                {isEdit ? 'Update Class' : 'Create Class'}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
