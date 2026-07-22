import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getHoliday, createHoliday, updateHoliday } from '../api-client';
import { HolidayCreate, HolidayUpdate } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function HolidayFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const isEditing = !!id;

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: '',
    type: 'school' as 'national' | 'religious' | 'school',
    start_date: '',
    end_date: '',
  });

  useEffect(() => {
    if (isEditing) {
      loadHoliday();
    }
  }, [id]);

  const loadHoliday = async () => {
    try {
      const holiday = await getHoliday(id!);
      setFormData({
        name: holiday.name,
        type: holiday.type as 'national' | 'religious' | 'school',
        start_date: holiday.start_date,
        end_date: holiday.end_date,
      });
    } catch (error) {
      showToast('error', 'Failed to load holiday');
      navigate('/holidays');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.start_date) newErrors.start_date = 'Start date is required';
    if (!formData.end_date) newErrors.end_date = 'End date is required';
    if (formData.start_date && formData.end_date && formData.start_date > formData.end_date) {
      newErrors.end_date = 'End date must be after start date';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSaving(true);
    try {
      if (isEditing) {
        const updateData: HolidayUpdate = {
          name: formData.name,
          type: formData.type,
          start_date: formData.start_date,
          end_date: formData.end_date,
        };
        await updateHoliday(id!, updateData);
        showToast('success', 'Holiday updated', `${formData.name} has been updated`);
      } else {
        const createData: HolidayCreate = {
          name: formData.name,
          type: formData.type,
          start_date: formData.start_date,
          end_date: formData.end_date,
        };
        await createHoliday(createData);
        showToast('success', 'Holiday added', `${formData.name} has been created`);
      }
      navigate('/holidays');
    } catch (error) {
      showToast('error', 'Failed to save holiday', error instanceof Error ? error.message : 'Unknown error');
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
        <button onClick={() => navigate('/holidays')} className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={18} />
          Back to Holidays
        </button>
        <h1 className="page-title">{isEditing ? 'Edit Holiday' : 'Add New Holiday'}</h1>
        <p className="page-subtitle">
          {isEditing ? 'Update holiday information' : 'Add a new holiday to the calendar'}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Holiday Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Holiday Name *</label>
                <input
                  type="text"
                  name="name"
                  className={`form-input ${errors.name ? 'form-input-error' : ''}`}
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g., Independence Day"
                />
                {errors.name && <div className="form-error">{errors.name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select
                  name="type"
                  className="form-select"
                  value={formData.type}
                  onChange={handleChange}
                >
                  <option value="national">National</option>
                  <option value="religious">Religious</option>
                  <option value="school">School</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Date *</label>
                <input
                  type="date"
                  name="start_date"
                  className={`form-input ${errors.start_date ? 'form-input-error' : ''}`}
                  value={formData.start_date}
                  onChange={handleChange}
                />
                {errors.start_date && <div className="form-error">{errors.start_date}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">End Date *</label>
                <input
                  type="date"
                  name="end_date"
                  className={`form-input ${errors.end_date ? 'form-input-error' : ''}`}
                  value={formData.end_date}
                  onChange={handleChange}
                />
                {errors.end_date && <div className="form-error">{errors.end_date}</div>}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/holidays')}>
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
                {isEditing ? 'Update Holiday' : 'Create Holiday'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
