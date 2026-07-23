import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { createLeave } from '../../api-client';
import { LeaveCreate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function LeaveApplyPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<LeaveCreate>({
    start_date: '',
    end_date: '',
    reason: '',
    type: 'personal',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      await createLeave(formData);
      showNotification('Leave request submitted successfully', 'success');
      navigate('/leaves');
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Failed to submit leave request',
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/leaves')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">Apply for Leave</h1>
            <p className="page-subtitle">Submit a new leave request</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Leave Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="type">
                  Leave Type <span className="required">*</span>
                </label>
                <select
                  id="type"
                  name="type"
                  className="form-select"
                  value={formData.type}
                  onChange={handleChange}
                  required
                >
                  <option value="sick">Sick Leave</option>
                  <option value="personal">Personal Leave</option>
                  <option value="family">Family Emergency</option>
                  <option value="other">Other</option>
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
                  min={new Date().toISOString().split('T')[0]}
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
                  min={formData.start_date || new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reason">
                Reason <span className="required">*</span>
              </label>
              <textarea
                id="reason"
                name="reason"
                className="form-input"
                rows={4}
                placeholder="Please provide a detailed reason for your leave request"
                value={formData.reason}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/leaves')}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            <Save size={16} />
            {isSaving ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
