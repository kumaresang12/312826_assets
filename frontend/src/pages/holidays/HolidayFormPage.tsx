import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getHoliday, createHoliday, updateHoliday } from '../../api-client';
import { HolidayCreate, HolidayUpdate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function HolidayFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const isEditing = Boolean(id);

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<HolidayCreate>({
    name: '',
    type: 'school',
    start_date: '',
    end_date: '',
  });

  useEffect(() => {
    if (id) {
      loadHoliday();
    }
  }, [id]);

  async function loadHoliday() {
    setIsLoading(true);
    try {
      const data = await getHoliday(id!);
      setFormData({
        name: data.name,
        type: data.type as 'national' | 'religious' | 'school',
        start_date: data.start_date,
        end_date: data.end_date,
      });
    } catch (error) {
      showNotification('Failed to load holiday', 'error');
      navigate('/holidays');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        showNotification('Holiday updated successfully', 'success');
      } else {
        await createHoliday(formData);
        showNotification('Holiday created successfully', 'success');
      }
      navigate('/holidays');
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Failed to save holiday',
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/holidays')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">{isEditing ? 'Edit Holiday' : 'Add Holiday'}</h1>
            <p className="page-subtitle">
              {isEditing ? 'Update holiday information' : 'Create a new holiday'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Holiday Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Holiday Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="form-input"
                  placeholder="e.g., Diwali"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="type">
                  Type <span className="required">*</span>
                </label>
                <select
                  id="type"
                  name="type"
                  className="form-select"
                  value={formData.type}
                  onChange={handleChange}
                  required
                >
                  <option value="national">National</option>
                  <option value="religious">Religious</option>
                  <option value="school">School</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="start_date">
                  Start Date <span className="required">*</span>
                </label>
                <input
                  type="date"
                  id="start_date"
                  name="start_date"
                  className="form-input"
                  value={formData.start_date}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="end_date">
                  End Date <span className="required">*</span>
                </label>
                <input
                  type="date"
                  id="end_date"
                  name="end_date"
                  className="form-input"
                  value={formData.end_date}
                  onChange={handleChange}
                  min={formData.start_date}
                  required
                />
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/holidays')}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            <Save size={16} />
            {isSaving ? 'Saving...' : isEditing ? 'Update Holiday' : 'Create Holiday'}
          </button>
        </div>
      </form>
    </div>
  );
}
