import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { createRequest } from '../api-client';
import type { Category, Priority, RequestCreate } from '../types';
import { SLA_CONFIG } from '../types';

function RaiseRequest() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<RequestCreate>({
    title: '',
    description: '',
    category: 'infrastructure',
    priority: 'medium',
    reporter_name: '',
    affected_service: '',
    location: '',
    contact_email: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description || !formData.reporter_name) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      await createRequest(formData);
      navigate('/');
    } catch (error) {
      console.error('Failed to create request:', error);
      alert('Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const slaInfo = SLA_CONFIG[formData.priority];

  const categoryOptions: { value: Category; label: string }[] = [
    { value: 'infrastructure', label: 'Infrastructure' },
    { value: 'email_comms', label: 'Email / Comms' },
    { value: 'network', label: 'Network' },
    { value: 'hardware', label: 'Hardware' },
    { value: 'onboarding', label: 'Onboarding' },
    { value: 'software', label: 'Software' },
    { value: 'facilities', label: 'Facilities' },
  ];

  const priorityOptions: { value: Priority; label: string }[] = [
    { value: 'critical', label: 'Critical' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ];

  return (
    <>
      <header className="main-header">
        <div className="main-header-breadcrumb">
          <Link to="/" style={{ textDecoration: 'none', color: 'var(--color-text-light)' }}>
            Requests
          </Link>
          <span>/</span>
          <strong>Raise New Request</strong>
        </div>
      </header>

      <div className="main-body">
        <form onSubmit={handleSubmit} className="form-card">
          <div className="form-header">
            <h2 className="form-title">New Service Request</h2>
            <p className="form-subtitle">Fill in the details below. Fields marked * are required.</p>
          </div>

          <div className="form-body">
            {/* Request title */}
            <div className="form-group" style={{ marginBottom: 'var(--spacing-xl)' }}>
              <label className="form-label">Request title *</label>
              <input
                type="text"
                name="title"
                className="form-input"
                value={formData.title}
                onChange={handleChange}
                placeholder="Brief description of the issue"
                maxLength={200}
                required
              />
            </div>

            {/* Category and Priority */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  name="category"
                  className="form-input form-select"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  {categoryOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  name="priority"
                  className="form-input form-select"
                  value={formData.priority}
                  onChange={handleChange}
                  required
                >
                  {priorityOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="form-group" style={{ marginBottom: 'var(--spacing-xl)' }}>
              <label className="form-label">Description *</label>
              <textarea
                name="description"
                className="form-input form-textarea"
                value={formData.description}
                onChange={handleChange}
                placeholder="Provide detailed information about the issue..."
                maxLength={1000}
                required
              />
              <div className="form-char-count">{formData.description.length} / 1000</div>
            </div>

            {/* Affected service and Location */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Affected service</label>
                <input
                  type="text"
                  name="affected_service"
                  className="form-input"
                  value={formData.affected_service || ''}
                  onChange={handleChange}
                  placeholder="e.g., Web Application"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location / Department</label>
                <input
                  type="text"
                  name="location"
                  className="form-input"
                  value={formData.location || ''}
                  onChange={handleChange}
                  placeholder="e.g., Engineering — Floor 4"
                />
              </div>
            </div>

            {/* Reported by and Contact email */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Reported by *</label>
                <input
                  type="text"
                  name="reporter_name"
                  className="form-input"
                  value={formData.reporter_name}
                  onChange={handleChange}
                  placeholder="Your name"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact email</label>
                <input
                  type="email"
                  name="contact_email"
                  className="form-input"
                  value={formData.contact_email || ''}
                  onChange={handleChange}
                  placeholder="your.email@company.com"
                />
              </div>
            </div>

            {/* Attachments */}
            <div className="form-group" style={{ marginBottom: 'var(--spacing-xl)' }}>
              <label className="form-label">
                Attachments <span style={{ color: 'var(--color-text-light)' }}>(optional)</span>
              </label>
              <div className="form-upload-area">
                <Upload className="icon-lg" style={{ color: 'var(--color-text-light)', marginBottom: 'var(--spacing-sm)' }} />
                <div className="form-upload-text">📎 Drop files here or click to upload</div>
                <div className="form-upload-hint">PNG, JPG, PDF up to 10MB</div>
              </div>
            </div>

            {/* SLA info */}
            <div className="form-info-box">
              ℹ {formData.priority.charAt(0).toUpperCase() + formData.priority.slice(1)} priority — SLA target: {slaInfo.response} hours response, {slaInfo.resolution} hours resolution
            </div>
          </div>

          <div className="form-footer">
            <Link to="/" className="btn btn-secondary">Cancel</Link>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit request →'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

export default RaiseRequest;
