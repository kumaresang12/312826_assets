import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createTicket } from '../api-client';
import type { TicketCreate, TicketCategory, TicketPriority } from '../types';

const SLA_INFO: Record<TicketPriority, string> = {
  'Critical': 'Critical priority — SLA target: 4 hours response, 8 hours resolution',
  'High': 'High priority — SLA target: 8 hours response, 24 hours resolution',
  'Medium': 'Medium priority — SLA target: 24 hours response, 48 hours resolution',
  'Low': 'Low priority — SLA target: 48 hours response, 72 hours resolution',
};

const CATEGORIES: TicketCategory[] = [
  'Infrastructure',
  'Network',
  'Software',
  'Hardware',
  'Onboarding',
  'Facilities',
  'Email / Comms',
];

const PRIORITIES: TicketPriority[] = ['Critical', 'High', 'Medium', 'Low'];

interface FormData {
  title: string;
  category: TicketCategory | '';
  priority: TicketPriority | '';
  description: string;
  affected_service: string;
  location: string;
  reporter_name: string;
  reporter_email: string;
}

function RaiseRequest() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState<FormData>({
    title: '',
    category: '',
    priority: '',
    description: '',
    affected_service: '',
    location: '',
    reporter_name: '',
    reporter_email: '',
  });

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    if (!formData.category) {
      newErrors.category = 'Category is required';
    }
    if (!formData.priority) {
      newErrors.priority = 'Priority is required';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }
    if (!formData.reporter_name.trim()) {
      newErrors.reporter_name = 'Reporter name is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    try {
      setSubmitting(true);
      
      const ticketData: TicketCreate = {
        title: formData.title,
        category: formData.category as TicketCategory,
        priority: formData.priority as TicketPriority,
        description: formData.description,
        reporter_name: formData.reporter_name,
        reporter_email: formData.reporter_email || undefined,
        affected_service: formData.affected_service || undefined,
        location: formData.location || undefined,
      };
      
      await createTicket(ticketData);
      navigate('/requests');
    } catch (error) {
      console.error('Failed to create ticket:', error);
      alert('Failed to create ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/requests" className="breadcrumb-item link">Requests</Link>
            <span className="breadcrumb-item">/</span>
            <span className="breadcrumb-item current">Raise New Request</span>
          </div>
        </div>
      </header>

      <div className="page-content">
        <div className="card" style={{ maxWidth: '880px', margin: '0 auto' }}>
          <div className="card-header">
            <h2 className="card-title" style={{ fontSize: 'var(--font-size-2xl)' }}>New Service Request</h2>
            <p className="text-light" style={{ marginTop: 'var(--spacing-1)', fontSize: 'var(--font-size-base)' }}>
              Fill in the details below. Fields marked * are required.
            </p>
          </div>
          
          <form onSubmit={handleSubmit}>
            <div className="card-body">
              {/* Title */}
              <div className="form-group">
                <label className="form-label">
                  Request title <span className="required">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  className={`input ${errors.title ? 'input-error' : ''}`}
                  style={{ borderColor: errors.title ? 'var(--color-sla-breached)' : formData.title ? 'var(--color-primary)' : undefined }}
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Brief description of the issue"
                />
                {errors.title && <span className="text-danger" style={{ fontSize: 'var(--font-size-md)' }}>{errors.title}</span>}
              </div>

              {/* Category & Priority */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    Category <span className="required">*</span>
                  </label>
                  <select
                    name="category"
                    className="input select"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option value="">Select category</option>
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  {errors.category && <span className="text-danger" style={{ fontSize: 'var(--font-size-md)' }}>{errors.category}</span>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Priority <span className="required">*</span>
                  </label>
                  <select
                    name="priority"
                    className="input select"
                    value={formData.priority}
                    onChange={handleChange}
                  >
                    <option value="">Select priority</option>
                    {PRIORITIES.map(pri => (
                      <option key={pri} value={pri}>{pri}</option>
                    ))}
                  </select>
                  {errors.priority && <span className="text-danger" style={{ fontSize: 'var(--font-size-md)' }}>{errors.priority}</span>}
                </div>
              </div>

              {/* Description */}
              <div className="form-group">
                <label className="form-label">
                  Description <span className="required">*</span>
                </label>
                <textarea
                  name="description"
                  className="input textarea"
                  style={{ minHeight: '120px' }}
                  value={formData.description}
                  onChange={handleChange}
                  maxLength={1000}
                  placeholder="Provide detailed information about the issue..."
                />
                <div className="char-count">{formData.description.length} / 1000</div>
                {errors.description && <span className="text-danger" style={{ fontSize: 'var(--font-size-md)' }}>{errors.description}</span>}
              </div>

              {/* Affected Service & Location */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Affected service</label>
                  <select
                    name="affected_service"
                    className="input select"
                    value={formData.affected_service}
                    onChange={handleChange}
                  >
                    <option value="">Select service</option>
                    <option value="Web Application">Web Application</option>
                    <option value="API">API</option>
                    <option value="Database">Database</option>
                    <option value="Email">Email</option>
                    <option value="VPN">VPN</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Location / Department</label>
                  <input
                    type="text"
                    name="location"
                    className="input"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g., Engineering — Floor 4"
                  />
                </div>
              </div>

              {/* Reporter & Email */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    Reported by <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    name="reporter_name"
                    className="input"
                    value={formData.reporter_name}
                    onChange={handleChange}
                    placeholder="Your name"
                  />
                  {errors.reporter_name && <span className="text-danger" style={{ fontSize: 'var(--font-size-md)' }}>{errors.reporter_name}</span>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">Contact email</label>
                  <input
                    type="email"
                    name="reporter_email"
                    className="input"
                    value={formData.reporter_email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              {/* Attachments */}
              <div className="form-group">
                <label className="form-label">
                  Attachments <span className="optional">(optional)</span>
                </label>
                <div className="file-upload">
                  <div className="file-upload-text">📎 Drop files here or click to upload</div>
                  <div className="file-upload-hint">PNG, JPG, PDF up to 10MB</div>
                </div>
              </div>

              {/* SLA Info */}
              {formData.priority && (
                <div className="alert alert-info">
                  ℹ {SLA_INFO[formData.priority as TicketPriority]}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="form-footer" style={{ padding: 'var(--spacing-4)', borderTop: '1px solid var(--color-border)' }}>
              <Link to="/requests" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit request →'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default RaiseRequest;
