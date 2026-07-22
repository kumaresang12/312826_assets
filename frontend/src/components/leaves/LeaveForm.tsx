import React, { useState, useEffect } from 'react';
import type { LeaveCreate, LeaveType, Student } from '../../types';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { studentsApi } from '../../api-client';

interface LeaveFormProps {
  initialData?: Partial<LeaveCreate>;
  studentId?: string; // Pre-selected student
  onSubmit: (data: LeaveCreate) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const leaveTypes: { value: LeaveType; label: string }[] = [
  { value: 'sick', label: 'Sick Leave' },
  { value: 'personal', label: 'Personal Leave' },
  { value: 'family', label: 'Family Leave' },
  { value: 'medical', label: 'Medical Leave' },
  { value: 'other', label: 'Other' },
];

export function LeaveForm({
  initialData,
  studentId,
  onSubmit,
  onCancel,
  isLoading = false,
}: LeaveFormProps) {
  const [formData, setFormData] = useState<LeaveCreate>({
    student_id: studentId || initialData?.student_id || '',
    leave_type: initialData?.leave_type || 'sick',
    start_date: initialData?.start_date || '',
    end_date: initialData?.end_date || '',
    reason: initialData?.reason || '',
  });

  const [students, setStudents] = useState<Student[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!studentId) {
      studentsApi.list().then(setStudents);
    }
  }, [studentId]);

  const handleChange = (field: keyof LeaveCreate, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.student_id) {
      newErrors.student_id = 'Student is required';
    }
    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    }
    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
    }
    if (formData.start_date && formData.end_date && formData.start_date > formData.end_date) {
      newErrors.end_date = 'End date must be after start date';
    }
    if (!formData.reason.trim()) {
      newErrors.reason = 'Reason is required';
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
    <form className="leave-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        {!studentId && (
          <Select
            label="Student"
            value={formData.student_id}
            onChange={(e) => handleChange('student_id', e.target.value)}
            error={errors.student_id}
            options={students.map((s) => ({
              value: s.id,
              label: `${s.first_name} ${s.last_name} (${s.admission_number})`,
            }))}
            placeholder="Select student"
          />
        )}
        <Select
          label="Leave Type"
          value={formData.leave_type}
          onChange={(e) => handleChange('leave_type', e.target.value as LeaveType)}
          options={leaveTypes}
        />
        <Input
          label="Start Date"
          type="date"
          value={formData.start_date}
          onChange={(e) => handleChange('start_date', e.target.value)}
          error={errors.start_date}
          required
        />
        <Input
          label="End Date"
          type="date"
          value={formData.end_date}
          onChange={(e) => handleChange('end_date', e.target.value)}
          error={errors.end_date}
          required
        />
      </div>
      <div className="form-section">
        <label className="input-label">Reason</label>
        <textarea
          className={`textarea ${errors.reason ? 'textarea--error' : ''}`}
          value={formData.reason}
          onChange={(e) => handleChange('reason', e.target.value)}
          placeholder="Please provide the reason for leave..."
          rows={4}
        />
        {errors.reason && <span className="input-error">{errors.reason}</span>}
      </div>
      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Submitting...' : 'Submit Request'}
        </Button>
      </div>
    </form>
  );
}
