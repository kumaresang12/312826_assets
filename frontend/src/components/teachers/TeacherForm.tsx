import React, { useState, useEffect } from 'react';
import type { TeacherCreate, Subject } from '../../types';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { subjectsApi } from '../../api-client';

interface TeacherFormProps {
  initialData?: Partial<TeacherCreate>;
  onSubmit: (data: TeacherCreate) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function TeacherForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}: TeacherFormProps) {
  const [formData, setFormData] = useState<TeacherCreate>({
    employee_id: initialData?.employee_id || '',
    first_name: initialData?.first_name || '',
    last_name: initialData?.last_name || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    department: initialData?.department || '',
    subject_ids: initialData?.subject_ids || [],
  });

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    subjectsApi.list().then(setSubjects);
  }, []);

  const handleChange = (field: keyof TeacherCreate, value: string | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubjectToggle = (subjectId: string) => {
    const current = formData.subject_ids || [];
    const newSubjects = current.includes(subjectId)
      ? current.filter((id) => id !== subjectId)
      : [...current, subjectId];
    handleChange('subject_ids', newSubjects);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.employee_id.trim()) {
      newErrors.employee_id = 'Employee ID is required';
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
    if (!formData.department.trim()) {
      newErrors.department = 'Department is required';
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

  const departments = [
    { value: 'Science', label: 'Science' },
    { value: 'Mathematics', label: 'Mathematics' },
    { value: 'Humanities', label: 'Humanities' },
    { value: 'Languages', label: 'Languages' },
    { value: 'Arts', label: 'Arts' },
    { value: 'Physical Education', label: 'Physical Education' },
  ];

  return (
    <form className="teacher-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <Input
          label="Employee ID"
          value={formData.employee_id}
          onChange={(e) => handleChange('employee_id', e.target.value)}
          error={errors.employee_id}
          placeholder="e.g., T001"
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
          placeholder="teacher@school.edu"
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
          label="Department"
          value={formData.department}
          onChange={(e) => handleChange('department', e.target.value)}
          error={errors.department}
          options={departments}
          placeholder="Select department"
        />
      </div>

      <div className="form-section">
        <label className="input-label">Assigned Subjects</label>
        <div className="subject-chips">
          {subjects.map((subject) => (
            <button
              key={subject.id}
              type="button"
              className={`subject-chip ${
                formData.subject_ids?.includes(subject.id) ? 'subject-chip--selected' : ''
              }`}
              onClick={() => handleSubjectToggle(subject.id)}
            >
              {subject.name}
            </button>
          ))}
        </div>
      </div>

      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Save Teacher'}
        </Button>
      </div>
    </form>
  );
}
