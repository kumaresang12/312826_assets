import React, { useState, useEffect } from 'react';
import type { StudentCreate, Class, Section } from '../../types';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { classesApi, sectionsApi } from '../../api-client';

interface StudentFormProps {
  initialData?: Partial<StudentCreate>;
  onSubmit: (data: StudentCreate) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function StudentForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}: StudentFormProps) {
  const [formData, setFormData] = useState<StudentCreate>({
    admission_number: initialData?.admission_number || '',
    first_name: initialData?.first_name || '',
    last_name: initialData?.last_name || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    class_id: initialData?.class_id || '',
    section_id: initialData?.section_id || '',
    guardian_name: initialData?.guardian_name || '',
    guardian_phone: initialData?.guardian_phone || '',
  });

  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    classesApi.list().then(setClasses);
  }, []);

  useEffect(() => {
    if (formData.class_id) {
      sectionsApi.list(formData.class_id).then(setSections);
    } else {
      setSections([]);
    }
  }, [formData.class_id]);

  const handleChange = (field: keyof StudentCreate, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.admission_number.trim()) {
      newErrors.admission_number = 'Admission number is required';
    }
    if (!formData.first_name.trim()) {
      newErrors.first_name = 'First name is required';
    }
    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Last name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    if (!formData.class_id) {
      newErrors.class_id = 'Class is required';
    }
    if (!formData.section_id) {
      newErrors.section_id = 'Section is required';
    }
    if (!formData.guardian_name.trim()) {
      newErrors.guardian_name = 'Guardian name is required';
    }
    if (!formData.guardian_phone.trim()) {
      newErrors.guardian_phone = 'Guardian phone is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  return (
    <form className="student-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <Input
          label="Admission Number"
          value={formData.admission_number}
          onChange={(e) => handleChange('admission_number', e.target.value)}
          error={errors.admission_number}
          placeholder="e.g., 2024001"
          required
        />
        <Input
          label="First Name"
          value={formData.first_name}
          onChange={(e) => handleChange('first_name', e.target.value)}
          error={errors.first_name}
          placeholder="Enter first name"
          required
        />
        <Input
          label="Last Name"
          value={formData.last_name}
          onChange={(e) => handleChange('last_name', e.target.value)}
          error={errors.last_name}
          placeholder="Enter last name"
          required
        />
        <Input
          label="Email"
          type="email"
          value={formData.email}
          onChange={(e) => handleChange('email', e.target.value)}
          error={errors.email}
          placeholder="student@school.edu"
          required
        />
        <Input
          label="Phone (Optional)"
          type="tel"
          value={formData.phone || ''}
          onChange={(e) => handleChange('phone', e.target.value)}
          placeholder="+91-XXXXXXXXXX"
        />
        <Select
          label="Class"
          value={formData.class_id}
          onChange={(e) => handleChange('class_id', e.target.value)}
          error={errors.class_id}
          options={classes.map((c) => ({ value: c.id, label: c.name }))}
          placeholder="Select class"
        />
        <Select
          label="Section"
          value={formData.section_id}
          onChange={(e) => handleChange('section_id', e.target.value)}
          error={errors.section_id}
          options={sections.map((s) => ({ value: s.id, label: s.name }))}
          placeholder="Select section"
          disabled={!formData.class_id}
        />
        <Input
          label="Guardian Name"
          value={formData.guardian_name}
          onChange={(e) => handleChange('guardian_name', e.target.value)}
          error={errors.guardian_name}
          placeholder="Enter guardian name"
          required
        />
        <Input
          label="Guardian Phone"
          type="tel"
          value={formData.guardian_phone}
          onChange={(e) => handleChange('guardian_phone', e.target.value)}
          error={errors.guardian_phone}
          placeholder="+91-XXXXXXXXXX"
          required
        />
      </div>
      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Save Student'}
        </Button>
      </div>
    </form>
  );
}
