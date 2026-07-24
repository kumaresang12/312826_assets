import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { TextArea } from '../../components/ui/TextArea';
import { Button } from '../../components/ui/Button';
import { leaveApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { LeaveApplicationCreate, ApiError } from '../../types';

export function LeaveApplicationPage() {
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();

  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<LeaveApplicationCreate>({
    leave_type: 'casual',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    reason: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev: LeaveApplicationCreate) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.start_date) newErrors.start_date = 'Start date is required';
    if (!formData.end_date) newErrors.end_date = 'End date is required';
    if (formData.start_date > formData.end_date) newErrors.end_date = 'End date must be after start date';
    if (!formData.reason) newErrors.reason = 'Reason is required';
    if (formData.reason.length < 10) newErrors.reason = 'Reason must be at least 10 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await leaveApi.createApplication(formData);
      showSuccess('Leave application submitted');
      navigate('/leave');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to submit application', error.detail);
    } finally {
      setSaving(false);
    }
  };

  const leaveTypeOptions = [
    { value: 'sick', label: 'Sick Leave' },
    { value: 'casual', label: 'Casual Leave' },
    { value: 'emergency', label: 'Emergency Leave' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <div>
      <PageHeader
        title="Apply for Leave"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Leave', path: '/leave' },
          { label: 'Apply' },
        ]}
      />

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit}>
            <Select
              label="Leave Type"
              name="leave_type"
              value={formData.leave_type}
              onChange={handleChange}
              options={leaveTypeOptions}
            />

            <div className="grid-2 mt-4">
              <Input
                label="Start Date"
                type="date"
                name="start_date"
                value={formData.start_date}
                onChange={handleChange}
                error={errors.start_date}
              />
              <Input
                label="End Date"
                type="date"
                name="end_date"
                value={formData.end_date}
                onChange={handleChange}
                error={errors.end_date}
              />
            </div>

            <div className="mt-4">
              <TextArea
                label="Reason"
                name="reason"
                value={formData.reason}
                onChange={handleChange}
                error={errors.reason}
                placeholder="Please provide a detailed reason for your leave..."
                rows={5}
              />
            </div>

            <div className="flex gap-4 mt-4" style={{ justifyContent: 'flex-end' }}>
              <Link to="/leave">
                <Button variant="secondary">Cancel</Button>
              </Link>
              <Button type="submit" loading={saving}>
                Submit Application
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
