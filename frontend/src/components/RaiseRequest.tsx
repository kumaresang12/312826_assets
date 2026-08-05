import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  Upload,
  Info,
  CheckCircle,
} from 'lucide-react';
import { createTicket, getCategories } from '../api-client';
import type { Category, TicketPriority, TicketCreate } from '../types';

const PRIORITY_OPTIONS: { value: TicketPriority; label: string; sla: string }[] = [
  { value: 'critical', label: 'Critical', sla: '4h response / 8h resolution' },
  { value: 'high', label: 'High', sla: '8h response / 24h resolution' },
  { value: 'medium', label: 'Medium', sla: '24h response / 48h resolution' },
  { value: 'low', label: 'Low', sla: '72h response / 96h resolution' },
];

interface FormData {
  title: string;
  category_id: string;
  priority: TicketPriority;
  description: string;
  reporter_name: string;
  reporter_email: string;
  affected_service: string;
  location: string;
}

interface FormErrors {
  title?: string;
  category_id?: string;
  priority?: string;
  description?: string;
  reporter_name?: string;
  reporter_email?: string;
}

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const [formData, setFormData] = useState<FormData>({
    title: '',
    category_id: '',
    priority: 'medium',
    description: '',
    reporter_name: '',
    reporter_email: '',
    affected_service: '',
    location: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  }

  function validateForm(): boolean {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length > 200) {
      newErrors.title = 'Title must be 200 characters or less';
    }

    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.length > 1000) {
      newErrors.description = 'Description must be 1000 characters or less';
    }

    if (!formData.reporter_name.trim()) {
      newErrors.reporter_name = 'Name is required';
    }

    if (!formData.reporter_email.trim()) {
      newErrors.reporter_email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.reporter_email)) {
      newErrors.reporter_email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const ticketData: TicketCreate = {
        title: formData.title.trim(),
        category_id: formData.category_id,
        priority: formData.priority,
        description: formData.description.trim(),
        reporter_name: formData.reporter_name.trim(),
        reporter_email: formData.reporter_email.trim(),
        affected_service: formData.affected_service.trim() || undefined,
        location: formData.location.trim() || undefined,
      };

      const ticket = await createTicket(ticketData);
      setTicketId(ticket.id);
      setSubmitted(true);
    } catch (err) {
      console.error('Failed to create ticket:', err);
      alert('Failed to create ticket. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleInputChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  const selectedPriority = PRIORITY_OPTIONS.find((p) => p.value === formData.priority);

  if (submitted && ticketId) {
    return (
      <div className="page-container">
        <div className="card" style={{ maxWidth: 600, margin: '0 auto', marginTop: 'var(--spacing-12)' }}>
          <div className="card-body" style={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                backgroundColor: 'var(--color-success-100)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto var(--spacing-6)',
              }}
            >
              <CheckCircle size={40} color="var(--color-success-600)" />
            </div>
            <h2 style={{ fontSize: 'var(--font-size-2xl)', marginBottom: 'var(--spacing-2)' }}>
              Request Submitted Successfully
            </h2>
            <p style={{ color: 'var(--color-gray-600)', marginBottom: 'var(--spacing-6)' }}>
              Your ticket has been created and will be reviewed shortly.
            </p>
            <div
              style={{
                backgroundColor: 'var(--color-gray-100)',
                padding: 'var(--spacing-4)',
                borderRadius: 'var(--radius-lg)',
                marginBottom: 'var(--spacing-6)',
              }}
            >
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)' }}>
                Ticket ID
              </div>
              <div
                style={{
                  fontSize: 'var(--font-size-xl)',
                  fontWeight: 'var(--font-weight-bold)',
                  color: 'var(--color-primary-600)',
                }}
              >
                {ticketId}
              </div>
            </div>
            <div className="flex gap-3 justify-center">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSubmitted(false);
                  setTicketId(null);
                  setFormData({
                    title: '',
                    category_id: '',
                    priority: 'medium',
                    description: '',
                    reporter_name: '',
                    reporter_email: '',
                    affected_service: '',
                    location: '',
                  });
                }}
              >
                Create Another
              </button>
              <button className="btn btn-primary" onClick={() => navigate('/requests')}>
                View All Requests
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Raise New Request</h1>
        <p className="page-subtitle">
          Submit a new service request to the IT Service Desk
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 'var(--spacing-6)' }}>
        <div className="card">
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              {/* Request Details Section */}
              <div className="form-section">
                <h3 className="form-section-title">Request Details</h3>

                <div className="form-group">
                  <label className="form-label form-label-required">Title</label>
                  <input
                    type="text"
                    name="title"
                    className={`form-input ${errors.title ? 'form-input-error' : ''}`}
                    placeholder="Brief description of your issue"
                    value={formData.title}
                    onChange={handleInputChange}
                    maxLength={200}
                  />
                  {errors.title && <div className="form-error">{errors.title}</div>}
                  <div className="form-hint">{formData.title.length}/200 characters</div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label form-label-required">Category</label>
                    <select
                      name="category_id"
                      className={`form-select ${errors.category_id ? 'form-input-error' : ''}`}
                      value={formData.category_id}
                      onChange={handleInputChange}
                    >
                      <option value="">Select a category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    {errors.category_id && (
                      <div className="form-error">{errors.category_id}</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label form-label-required">Priority</label>
                    <select
                      name="priority"
                      className="form-select"
                      value={formData.priority}
                      onChange={handleInputChange}
                    >
                      {PRIORITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label form-label-required">Description</label>
                  <textarea
                    name="description"
                    className={`form-textarea ${errors.description ? 'form-input-error' : ''}`}
                    placeholder="Please provide detailed information about your request..."
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={5}
                    maxLength={1000}
                  />
                  {errors.description && (
                    <div className="form-error">{errors.description}</div>
                  )}
                  <div className="form-hint">{formData.description.length}/1000 characters</div>
                </div>
              </div>

              {/* Additional Information Section */}
              <div className="form-section">
                <h3 className="form-section-title">Additional Information</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Affected Service</label>
                    <input
                      type="text"
                      name="affected_service"
                      className="form-input"
                      placeholder="e.g., Email, VPN, CRM"
                      value={formData.affected_service}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Location / Department</label>
                    <input
                      type="text"
                      name="location"
                      className="form-input"
                      placeholder="e.g., Building A, Floor 2"
                      value={formData.location}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </div>

              {/* Reporter Information Section */}
              <div className="form-section">
                <h3 className="form-section-title">Reporter Information</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label form-label-required">Your Name</label>
                    <input
                      type="text"
                      name="reporter_name"
                      className={`form-input ${errors.reporter_name ? 'form-input-error' : ''}`}
                      placeholder="John Doe"
                      value={formData.reporter_name}
                      onChange={handleInputChange}
                    />
                    {errors.reporter_name && (
                      <div className="form-error">{errors.reporter_name}</div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label form-label-required">Contact Email</label>
                    <input
                      type="email"
                      name="reporter_email"
                      className={`form-input ${errors.reporter_email ? 'form-input-error' : ''}`}
                      placeholder="john.doe@company.com"
                      value={formData.reporter_email}
                      onChange={handleInputChange}
                    />
                    {errors.reporter_email && (
                      <div className="form-error">{errors.reporter_email}</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Attachments Section */}
              <div className="form-section">
                <h3 className="form-section-title">Attachments (Optional)</h3>

                <div className="file-upload">
                  <Upload size={32} className="file-upload-icon" />
                  <div className="file-upload-text">
                    Drag and drop files here, or click to browse
                  </div>
                  <div className="file-upload-hint">
                    PNG, JPG, PDF up to 10MB
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-between items-center mt-4">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/requests')}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="loading-spinner" style={{ width: 18, height: 18 }} />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      Submit Request
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* SLA Information Sidebar */}
        <div>
          <div className="sla-info-box">
            <div className="flex items-center gap-2 mb-4">
              <Info size={18} color="var(--color-primary-600)" />
              <span className="sla-info-title" style={{ marginBottom: 0 }}>
                SLA Targets
              </span>
            </div>
            {selectedPriority && (
              <>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary-700)', marginBottom: 'var(--spacing-3)' }}>
                  Based on <strong>{selectedPriority.label}</strong> priority:
                </p>
                <div className="sla-info-row">
                  <span>Response Time:</span>
                  <strong>{selectedPriority.sla.split(' / ')[0].replace(' response', '')}</strong>
                </div>
                <div className="sla-info-row">
                  <span>Resolution Time:</span>
                  <strong>{selectedPriority.sla.split(' / ')[1].replace(' resolution', '')}</strong>
                </div>
              </>
            )}
          </div>

          <div className="card mt-4">
            <div className="card-header">
              <h4 className="card-title">Priority Guidelines</h4>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                {PRIORITY_OPTIONS.map((opt) => (
                  <div key={opt.value}>
                    <span className={`priority-badge priority-${opt.value}`}>
                      {opt.label}
                    </span>
                    <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginTop: 'var(--spacing-1)' }}>
                      {opt.value === 'critical' && 'System down, major business impact'}
                      {opt.value === 'high' && 'Significant impact, workaround exists'}
                      {opt.value === 'medium' && 'Moderate impact, not urgent'}
                      {opt.value === 'low' && 'Minor issue, no immediate impact'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
