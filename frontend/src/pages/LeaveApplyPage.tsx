import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { createLeave } from '../api-client';
import { LeaveCreate } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function LeaveApplyPage() {
  const navigate = useNavigate();
  const { showToast } = useNotification();

  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    type: 'sick' as 'sick' | 'personal' | 'family' | 'other',
    start_date: '',
    end_date: '',
    reason: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.start_date) newErrors.start_date = 'Start date is required';
    if (!formData.end_date) newErrors.end_date = 'End date is required';
    if (formData.start_date && formData.end_date && formData.start_date > formData.end_date) {
      newErrors.end_date = 'End date must be after start date';
    }
    if (!formData.reason.trim()) newErrors.reason = 'Reason is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSaving(true);
    try {
      const createData: LeaveCreate = {
        type: formData.type,
        start_date: formData.start_date,
        end_date: formData.end_date,
        reason: formData.reason,
      };
      await createLeave(createData);
      showToast('success', 'Leave application submitted', 'Your request is pending approval');
      navigate('/leaves');
    } catch (error) {
      showToast('error', 'Failed to submit leave application', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <button onClick={() => navigate('/leaves')} className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={18} />
          Back to Leave Requests
        </button>
        <h1 className="page-title">Apply for Leave</h1>
        <p className="page-subtitle">Submit a leave application for approval</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Leave Details</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Leave Type *</label>
                <select
                  name="type"
                  className="form-select"
                  value={formData.type}
                  onChange={handleChange}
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
                <label className="form-label">Start Date *</label>
                <input
                  type="date"
                  name="start_date"
                  className={`form-input ${errors.start_date ? 'form-input-error' : ''}`}
                  value={formData.start_date}
                  onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]}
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
                  min={formData.start_date || new Date().toISOString().split('T')[0]}
                />
                {errors.end_date && <div className="form-error">{errors.end_date}</div>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Reason *</label>
              <textarea
                name="reason"
                className={`form-input ${errors.reason ? 'form-input-error' : ''}`}
                value={formData.reason}
                onChange={handleChange}
                rows={4}
                placeholder="Please provide a detailed reason for your leave application..."
              />
              {errors.reason && <div className="form-error">{errors.reason}</div>}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/leaves')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                Submitting...
              </>
            ) : (
              <>
                <Save size={18} />
                Submit Application
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
