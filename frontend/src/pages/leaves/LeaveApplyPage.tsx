import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import { Card } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { LeaveCreate } from '../../types';

export default function LeaveApplyPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState<LeaveCreate>({
    start_date: '',
    end_date: '',
    reason: '',
    type: 'sick',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await apiClient.applyLeave(formData);
      setSuccess('Leave application submitted successfully');
      setTimeout(() => navigate('/leaves'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit leave');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Apply for Leave"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Leaves', path: '/leaves' },
          { label: 'Apply' },
        ]}
      />

      <Card style={{ maxWidth: 500 }}>
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <form onSubmit={handleSubmit} style={{ marginTop: error || success ? 'var(--space-4)' : 0 }}>
          <Select
            label="Leave Type"
            options={[
              { value: 'sick', label: 'Sick Leave' },
              { value: 'personal', label: 'Personal Leave' },
              { value: 'family', label: 'Family Emergency' },
              { value: 'other', label: 'Other' },
            ]}
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value as LeaveCreate['type'] })}
            required
          />
          <div className="form-row">
            <Input
              label="Start Date"
              type="date"
              value={formData.start_date}
              onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
              required
            />
            <Input
              label="End Date"
              type="date"
              value={formData.end_date}
              onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
              min={formData.start_date}
              required
            />
          </div>
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label className="input-label">Reason</label>
            <textarea
              className="input"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              rows={4}
              required
            />
          </div>

          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Submit Application
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
