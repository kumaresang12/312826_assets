import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { api } from '../../api-client';
import type { LeaveCreate, LeaveType } from '../../types';
import { useToast } from '../../context/ToastContext';

export default function LeaveApplicationPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<LeaveCreate>({
    leave_type: 'sick',
    start_date: '',
    end_date: '',
    reason: '',
    supporting_document_url: null,
    student_id: null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.start_date) newErrors.start_date = 'Start date is required';
    if (!formData.end_date) newErrors.end_date = 'End date is required';
    if (formData.start_date && formData.end_date && formData.end_date < formData.start_date) {
      newErrors.end_date = 'End date must be after start date';
    }
    if (!formData.reason.trim()) newErrors.reason = 'Reason is required';
    else if (formData.reason.length < 10) newErrors.reason = 'Reason must be at least 10 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSaving(true);
    try {
      await api.createLeaveRequest(formData);
      showToast('success', 'Success', 'Leave application submitted');
      navigate('/leave');
    } catch (error) {
      showToast('error', 'Error', 'Failed to submit leave application');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate('/leave')}><ArrowLeft size={20} /></button>
          <div><h1 className="page-title">Apply for Leave</h1><p className="page-subtitle">Submit a leave request</p></div>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Leave Details</h3></div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Leave Type *</label>
                <select className="form-select" value={formData.leave_type} onChange={(e) => setFormData({ ...formData, leave_type: e.target.value as LeaveType })}>
                  <option value="sick">Sick Leave</option>
                  <option value="personal">Personal</option>
                  <option value="family">Family</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date *</label>
                <input type="date" className={`form-input ${errors.start_date ? 'error' : ''}`} value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} />
                {errors.start_date && <span className="form-error">{errors.start_date}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">End Date *</label>
                <input type="date" className={`form-input ${errors.end_date ? 'error' : ''}`} value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} />
                {errors.end_date && <span className="form-error">{errors.end_date}</span>}
              </div>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Reason *</label>
                <textarea className={`form-textarea ${errors.reason ? 'error' : ''}`} value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} rows={4} placeholder="Explain the reason for your leave request..." />
                {errors.reason && <span className="form-error">{errors.reason}</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/leave')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}><Send size={16} />{isSaving ? 'Submitting...' : 'Submit Application'}</button>
        </div>
      </form>
    </div>
  );
}
