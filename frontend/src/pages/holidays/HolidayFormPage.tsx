import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import { Card } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { HolidayCreate } from '../../types';

export default function HolidayFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [fetchingHoliday, setFetchingHoliday] = useState(isEditing);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState<HolidayCreate>({
    name: '',
    type: 'school',
    start_date: '',
    end_date: '',
  });

  useEffect(() => {
    if (isEditing && id) {
      const fetchHoliday = async () => {
        try {
          const holiday = await apiClient.getHoliday(id);
          setFormData({
            name: holiday.name,
            type: holiday.type as HolidayCreate['type'],
            start_date: holiday.start_date,
            end_date: holiday.end_date,
          });
        } catch (err) {
          setError('Failed to load holiday');
        } finally {
          setFetchingHoliday(false);
        }
      };
      fetchHoliday();
    }
  }, [id, isEditing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isEditing && id) {
        await apiClient.updateHoliday(id, formData);
        setSuccess('Holiday updated successfully');
      } else {
        await apiClient.createHoliday(formData);
        setSuccess('Holiday created successfully');
      }
      setTimeout(() => navigate('/holidays'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingHoliday) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading holiday...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isEditing ? 'Edit Holiday' : 'Add Holiday'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Holidays', path: '/holidays' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      />

      <Card style={{ maxWidth: 500 }}>
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <form onSubmit={handleSubmit} style={{ marginTop: error || success ? 'var(--space-4)' : 0 }}>
          <Input
            label="Holiday Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Independence Day"
            required
          />
          <Select
            label="Type"
            options={[
              { value: 'national', label: 'National Holiday' },
              { value: 'religious', label: 'Religious Holiday' },
              { value: 'school', label: 'School Holiday' },
            ]}
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value as HolidayCreate['type'] })}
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

          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {isEditing ? 'Update Holiday' : 'Create Holiday'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
