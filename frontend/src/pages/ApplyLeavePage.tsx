import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Upload,
  AlertCircle,
  CheckCircle,
  FileText,
} from 'lucide-react';
import type { User, LeaveType, LeaveBalance, LeaveRequestCreate, HalfDayPeriod } from '../types';
import { getLeaveTypes, getLeaveBalances, createLeaveRequest, getHolidays } from '../api-client';

interface ApplyLeavePageProps {
  user: User;
}

interface FormData {
  leave_type_id: string;
  start_date: string;
  end_date: string;
  is_half_day: boolean;
  half_day_period: HalfDayPeriod | null;
  reason: string;
}

export function ApplyLeavePage({ user }: ApplyLeavePageProps) {
  const navigate = useNavigate();
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [formData, setFormData] = useState<FormData>({
    leave_type_id: '',
    start_date: '',
    end_date: '',
    is_half_day: false,
    half_day_period: null,
    reason: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdRequestId, setCreatedRequestId] = useState<string | null>(null);
  const [calculatedDays, setCalculatedDays] = useState<number>(0);

  const currentYear = new Date().getFullYear();

  useEffect(() => {
    loadFormData();
  }, []);

  useEffect(() => {
    if (formData.start_date && formData.end_date) {
      const days = calculateLeaveDays(
        formData.start_date,
        formData.end_date,
        formData.is_half_day,
        holidays
      );
      setCalculatedDays(days);
    } else {
      setCalculatedDays(0);
    }
  }, [formData.start_date, formData.end_date, formData.is_half_day, holidays]);

  const loadFormData = async () => {
    setIsLoading(true);
    try {
      const [typesData, balancesData, holidaysData] = await Promise.all([
        getLeaveTypes(true),
        getLeaveBalances(user.id, currentYear),
        getHolidays(currentYear),
      ]);

      setLeaveTypes(typesData);
      setBalances(balancesData);
      setHolidays(holidaysData.map((h) => h.date));
    } catch (error) {
      console.error('Failed to load form data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateLeaveDays = (
    startDate: string,
    endDate: string,
    isHalfDay: boolean,
    holidays: string[]
  ): number => {
    if (isHalfDay) return 0.5;

    let count = 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const current = new Date(start);

    while (current <= end) {
      const dayOfWeek = current.getDay();
      const dateString = current.toISOString().split('T')[0];

      // Exclude weekends (0 = Sunday, 6 = Saturday) and holidays
      if (dayOfWeek !== 0 && dayOfWeek !== 6 && !holidays.includes(dateString)) {
        count++;
      }

      current.setDate(current.getDate() + 1);
    }

    return count;
  };

  const getSelectedBalance = (): LeaveBalance | undefined => {
    return balances.find((b) => b.leave_type_id === formData.leave_type_id);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.leave_type_id) {
      newErrors.leave_type_id = 'Please select a leave type';
    }

    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    } else {
      const startDate = new Date(formData.start_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (startDate < today) {
        newErrors.start_date = 'Start date cannot be in the past';
      }
    }

    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
    } else if (formData.start_date && formData.end_date < formData.start_date) {
      newErrors.end_date = 'End date must be after start date';
    }

    if (!formData.reason) {
      newErrors.reason = 'Reason is required';
    } else if (formData.reason.length < 10) {
      newErrors.reason = 'Reason must be at least 10 characters';
    } else if (formData.reason.length > 500) {
      newErrors.reason = 'Reason cannot exceed 500 characters';
    }

    if (formData.is_half_day && !formData.half_day_period) {
      newErrors.half_day_period = 'Please select morning or afternoon';
    }

    // Check balance
    const balance = getSelectedBalance();
    if (balance && calculatedDays > balance.remaining) {
      newErrors.balance = `Insufficient balance. You have ${balance.remaining} days remaining.`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const requestData: LeaveRequestCreate = {
        leave_type_id: formData.leave_type_id,
        start_date: formData.start_date,
        end_date: formData.end_date,
        is_half_day: formData.is_half_day,
        half_day_period: formData.half_day_period || undefined,
        reason: formData.reason,
      };

      const response = await createLeaveRequest(user.id, requestData);
      setCreatedRequestId(response.id);
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to create leave request:', error);
      if (error instanceof Error) {
        setErrors({ submit: error.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const newValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    setFormData((prev) => {
      const updated = { ...prev, [name]: newValue };
      
      // If half day is toggled off, clear the period
      if (name === 'is_half_day' && !newValue) {
        updated.half_day_period = null;
      }
      
      // If half day is enabled, set end date to start date
      if (name === 'is_half_day' && newValue && prev.start_date) {
        updated.end_date = prev.start_date;
      }
      
      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const getTodayString = () => {
    return new Date().toISOString().split('T')[0];
  };

  if (isLoading) {
    return (
      <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ maxWidth: '720px' }}>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {errors.submit && (
              <div className="alert alert-error">
                <AlertCircle size={20} />
                {errors.submit}
              </div>
            )}

            {errors.balance && (
              <div className="alert alert-warning">
                <AlertCircle size={20} />
                {errors.balance}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="leave_type_id" className="form-label form-label-required">
                Leave Type
              </label>
              <select
                id="leave_type_id"
                name="leave_type_id"
                className={`form-input form-select ${errors.leave_type_id ? 'error' : ''}`}
                value={formData.leave_type_id}
                onChange={handleInputChange}
                disabled={isSubmitting}
              >
                <option value="">Select leave type</option>
                {leaveTypes.map((type) => {
                  const balance = balances.find((b) => b.leave_type_id === type.id);
                  return (
                    <option key={type.id} value={type.id}>
                      {type.name} {balance ? `(${balance.remaining} days available)` : ''}
                    </option>
                  );
                })}
              </select>
              {errors.leave_type_id && (
                <span className="form-error">
                  <AlertCircle size={14} />
                  {errors.leave_type_id}
                </span>
              )}
              {formData.leave_type_id && (
                <span className="form-helper">
                  Available: {getSelectedBalance()?.remaining || 0} days
                </span>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="start_date" className="form-label form-label-required">
                  Start Date
                </label>
                <div className="form-input-wrapper">
                  <span className="form-input-icon">
                    <Calendar size={20} />
                  </span>
                  <input
                    type="date"
                    id="start_date"
                    name="start_date"
                    className={`form-input ${errors.start_date ? 'error' : ''}`}
                    value={formData.start_date}
                    onChange={handleInputChange}
                    min={getTodayString()}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.start_date && (
                  <span className="form-error">
                    <AlertCircle size={14} />
                    {errors.start_date}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="end_date" className="form-label form-label-required">
                  End Date
                </label>
                <div className="form-input-wrapper">
                  <span className="form-input-icon">
                    <Calendar size={20} />
                  </span>
                  <input
                    type="date"
                    id="end_date"
                    name="end_date"
                    className={`form-input ${errors.end_date ? 'error' : ''}`}
                    value={formData.end_date}
                    onChange={handleInputChange}
                    min={formData.start_date || getTodayString()}
                    disabled={isSubmitting || formData.is_half_day}
                  />
                </div>
                {errors.end_date && (
                  <span className="form-error">
                    <AlertCircle size={14} />
                    {errors.end_date}
                  </span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  name="is_half_day"
                  checked={formData.is_half_day}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                />
                Half Day Leave
              </label>
              {formData.is_half_day && (
                <div style={{ marginTop: '8px', display: 'flex', gap: '16px' }}>
                  <label className="form-checkbox">
                    <input
                      type="radio"
                      name="half_day_period"
                      value="morning"
                      checked={formData.half_day_period === 'morning'}
                      onChange={handleInputChange}
                      disabled={isSubmitting}
                    />
                    First Half (Morning)
                  </label>
                  <label className="form-checkbox">
                    <input
                      type="radio"
                      name="half_day_period"
                      value="afternoon"
                      checked={formData.half_day_period === 'afternoon'}
                      onChange={handleInputChange}
                      disabled={isSubmitting}
                    />
                    Second Half (Afternoon)
                  </label>
                </div>
              )}
              {errors.half_day_period && (
                <span className="form-error">
                  <AlertCircle size={14} />
                  {errors.half_day_period}
                </span>
              )}
            </div>

            {(formData.start_date && formData.end_date) && (
              <div
                className="alert alert-info"
                style={{ marginBottom: '16px' }}
              >
                <Calendar size={20} />
                <div>
                  <strong>Duration: {calculatedDays} day{calculatedDays !== 1 ? 's' : ''}</strong>
                  <br />
                  <span style={{ fontSize: '14px' }}>
                    {formatDate(formData.start_date)}
                    {formData.start_date !== formData.end_date && ` - ${formatDate(formData.end_date)}`}
                    , excluding weekends and holidays
                  </span>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="reason" className="form-label form-label-required">
                Reason for Leave
              </label>
              <textarea
                id="reason"
                name="reason"
                className={`form-input form-textarea ${errors.reason ? 'error' : ''}`}
                value={formData.reason}
                onChange={handleInputChange}
                placeholder="Please provide a reason for your leave request..."
                disabled={isSubmitting}
                rows={4}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '4px',
                }}
              >
                {errors.reason ? (
                  <span className="form-error">
                    <AlertCircle size={14} />
                    {errors.reason}
                  </span>
                ) : (
                  <span className="form-helper">Min 10 characters</span>
                )}
                <span className="form-helper">
                  {formData.reason.length}/500
                </span>
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: '24px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate(-1)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Upload size={20} />
                    Submit Request
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-body success-modal">
              <div className="success-icon">
                <CheckCircle size={32} />
              </div>
              <h2 className="success-title">Success!</h2>
              <p className="success-message">
                Your leave request has been submitted successfully.
              </p>
              <div className="success-details">
                <p>
                  <strong>Request ID:</strong> {createdRequestId}
                </p>
                <p>
                  <FileText size={16} style={{ display: 'inline', marginRight: '4px' }} />
                  A confirmation email has been sent to {user.email}
                </p>
              </div>
              <div className="success-actions">
                <button
                  className="btn btn-primary btn-full"
                  onClick={() => navigate('/my-leaves')}
                >
                  View My Leaves
                </button>
                <button
                  className="btn btn-secondary btn-full"
                  onClick={() => {
                    setShowSuccessModal(false);
                    setFormData({
                      leave_type_id: '',
                      start_date: '',
                      end_date: '',
                      is_half_day: false,
                      half_day_period: null,
                      reason: '',
                    });
                    setCreatedRequestId(null);
                  }}
                >
                  Apply Another
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
