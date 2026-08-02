import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Info, Paperclip } from 'lucide-react';
import { createTicket, getCategories } from '../api-client';
import type { Category, PriorityLevel, TicketCreate } from '../types';

interface FormData {
  title: string;
  category_id: string;
  priority: PriorityLevel;
  description: string;
  affected_service: string;
  location: string;
  reported_by_name: string;
  reported_by_email: string;
}

const INITIAL_FORM_DATA: FormData = {
  title: '',
  category_id: '',
  priority: 'Medium',
  description: '',
  affected_service: '',
  location: '',
  reported_by_name: '',
  reported_by_email: '',
};

const SLA_TARGETS: Record<PriorityLevel, { response: number; resolution: number }> = {
  Critical: { response: 4, resolution: 8 },
  High: { response: 8, resolution: 24 },
  Medium: { response: 24, resolution: 48 },
  Low: { response: 48, resolution: 72 },
};

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  useEffect(() => {
    getCategories().then(cats => {
      setCategories(cats);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error when user types
    if (errors[name as keyof FormData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Request title is required';
    }
    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
    }
    if (!formData.priority) {
      newErrors.priority = 'Priority is required';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }
    if (!formData.reported_by_name.trim()) {
      newErrors.reported_by_name = 'Reporter name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setSubmitting(true);
    try {
      const ticketData: TicketCreate = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category_id: formData.category_id,
        priority: formData.priority,
        reported_by_name: formData.reported_by_name.trim(),
        reported_by_email: formData.reported_by_email.trim() || null,
        affected_service: formData.affected_service.trim() || null,
        location: formData.location.trim() || null,
      };

      await createTicket(ticketData);
      navigate('/');
    } catch (err) {
      console.error('Failed to create ticket:', err);
      setSubmitting(false);
    }
  };

  const slaTarget = SLA_TARGETS[formData.priority];
  const descriptionLength = formData.description.length;
  const maxDescriptionLength = 1000;

  if (loading) {
    return (
      <>
        <header className="main-header">
          <div className="main-header-breadcrumb">
            <Link to="/">Requests</Link>
            <span>/</span>
            <strong>Raise New Request</strong>
          </div>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p>Loading...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="main-header">
        <div className="main-header-breadcrumb">
          <Link to="/">Requests</Link>
          <span>/</span>
          <strong>Raise New Request</strong>
        </div>
      </header>

      <div className="raise-request-page">
        <div className="card raise-request-card">
          <div className="form-header">
            <h2>New Service Request</h2>
            <p>Fill in the details below. Fields marked * are required.</p>
          </div>

          <div className="form-body">
            {/* Title */}
            <div className="form-group">
              <label className="form-label">Request title *</label>
              <input
                type="text"
                name="title"
                className="form-input"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter request title"
                style={{ borderColor: errors.title ? 'var(--color-critical)' : undefined }}
              />
              {errors.title && <span className="text-danger" style={{ fontSize: '12px' }}>{errors.title}</span>}
            </div>

            {/* Category and Priority */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  name="category_id"
                  className="form-select"
                  value={formData.category_id}
                  onChange={handleChange}
                  style={{ borderColor: errors.category_id ? 'var(--color-critical)' : undefined }}
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                {errors.category_id && <span className="text-danger" style={{ fontSize: '12px' }}>{errors.category_id}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  name="priority"
                  className="form-select"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea
                name="description"
                className="form-textarea"
                value={formData.description}
                onChange={(e) => {
                  if (e.target.value.length <= maxDescriptionLength) {
                    handleChange(e);
                  }
                }}
                placeholder="Describe the issue or request in detail..."
                style={{ borderColor: errors.description ? 'var(--color-critical)' : undefined }}
              />
              <div className="character-count">
                {descriptionLength} / {maxDescriptionLength}
              </div>
              {errors.description && <span className="text-danger" style={{ fontSize: '12px' }}>{errors.description}</span>}
            </div>

            {/* Affected service and Location */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Affected service</label>
                <input
                  type="text"
                  name="affected_service"
                  className="form-input"
                  value={formData.affected_service}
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
                  value={formData.location}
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
                  name="reported_by_name"
                  className="form-input"
                  value={formData.reported_by_name}
                  onChange={handleChange}
                  placeholder="Reporter name"
                  style={{ borderColor: errors.reported_by_name ? 'var(--color-critical)' : undefined }}
                />
                {errors.reported_by_name && <span className="text-danger" style={{ fontSize: '12px' }}>{errors.reported_by_name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Contact email</label>
                <input
                  type="email"
                  name="reported_by_email"
                  className="form-input"
                  value={formData.reported_by_email}
                  onChange={handleChange}
                  placeholder="email@company.com"
                />
              </div>
            </div>

            {/* Attachments */}
            <div className="form-group">
              <label className="form-label">Attachments <span className="text-muted">(optional)</span></label>
              <div className="dropzone">
                <div className="dropzone-text">
                  <Paperclip size={16} style={{ marginRight: '8px', display: 'inline' }} />
                  Drop files here or click to upload
                </div>
                <div className="dropzone-hint">PNG, JPG, PDF up to 10MB</div>
              </div>
            </div>

            {/* SLA Info */}
            <div className="sla-info">
              <Info size={16} />
              <span>
                {formData.priority} priority — SLA target: {slaTarget.response} hours response, {slaTarget.resolution} hours resolution
              </span>
            </div>
          </div>

          <div className="form-footer">
            <Link to="/" className="btn btn-secondary">
              Cancel
            </Link>
            <button 
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit request →'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
