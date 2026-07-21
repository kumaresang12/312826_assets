import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCategories, createTicket } from '../api-client';
import type { Category, Priority, TicketCreate } from '../types';

const SLA_TARGETS: Record<Priority, { response: number; resolution: number }> = {
  'Critical': { response: 4, resolution: 8 },
  'High': { response: 8, resolution: 24 },
  'Medium': { response: 24, resolution: 48 },
  'Low': { response: 48, resolution: 72 },
};

function RaiseRequest() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState<TicketCreate>({
    title: '',
    category_id: '',
    priority: 'Medium',
    description: '',
    reporter_name: '',
    reporter_email: '',
    affected_service: '',
    location: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    getCategories()
      .then(data => {
        setCategories(data);
        if (data.length > 0) {
          setFormData(prev => ({ ...prev, category_id: data[0].id }));
        }
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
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

  const handleSubmit = async () => {
    if (!validate()) return;
    
    setSubmitting(true);
    try {
      await createTicket(formData);
      navigate('/requests');
    } catch (error) {
      console.error('Failed to create ticket:', error);
      setSubmitting(false);
    }
  };

  const handleChange = (field: keyof TicketCreate, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }
  };

  const slaTarget = SLA_TARGETS[formData.priority];

  if (loading) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <>
      <header className="page-header">
        <div className="page-breadcrumb">
          <Link to="/requests">Requests</Link>
          <span> / </span>
          <strong>Raise New Request</strong>
        </div>
      </header>

      <div className="form-container" style={{ maxWidth: '880px' }}>
        <div className="form-header">
          <h2 className="form-title">New Service Request</h2>
          <p className="form-subtitle">Fill in the details below. Fields marked * are required.</p>
        </div>

        <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
          <label className="form-label">Request title *</label>
          <input
            type="text"
            className="form-input"
            placeholder="Enter request title"
            value={formData.title}
            onChange={e => handleChange('title', e.target.value)}
            style={{ borderColor: errors.title ? 'var(--color-error)' : undefined }}
          />
          {errors.title && <span style={{ color: 'var(--color-error)', fontSize: '12px' }}>{errors.title}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Category *</label>
            <select
              className="form-select"
              value={formData.category_id}
              onChange={e => handleChange('category_id', e.target.value)}
            >
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority *</label>
            <select
              className="form-select"
              value={formData.priority}
              onChange={e => handleChange('priority', e.target.value as Priority)}
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
          <label className="form-label">Description *</label>
          <textarea
            className="form-textarea"
            placeholder="Describe your request in detail..."
            value={formData.description}
            onChange={e => {
              if (e.target.value.length <= 1000) {
                handleChange('description', e.target.value);
              }
            }}
            style={{ borderColor: errors.description ? 'var(--color-error)' : undefined }}
          />
          <div className="char-count">{formData.description.length} / 1000</div>
          {errors.description && <span style={{ color: 'var(--color-error)', fontSize: '12px' }}>{errors.description}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Affected service</label>
            <select
              className="form-select"
              value={formData.affected_service}
              onChange={e => handleChange('affected_service', e.target.value)}
            >
              <option value="">Select service...</option>
              <option value="Web Application">Web Application</option>
              <option value="API">API</option>
              <option value="Email">Email</option>
              <option value="Network">Network</option>
              <option value="Database">Database</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Location / Department</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Engineering — Floor 4"
              value={formData.location || ''}
              onChange={e => handleChange('location', e.target.value)}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Reported by *</label>
            <input
              type="text"
              className="form-input"
              placeholder="Your name"
              value={formData.reporter_name}
              onChange={e => handleChange('reporter_name', e.target.value)}
              style={{ borderColor: errors.reporter_name ? 'var(--color-error)' : undefined }}
            />
            {errors.reporter_name && <span style={{ color: 'var(--color-error)', fontSize: '12px' }}>{errors.reporter_name}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Contact email</label>
            <input
              type="email"
              className="form-input"
              placeholder="your@email.com"
              value={formData.reporter_email || ''}
              onChange={e => handleChange('reporter_email', e.target.value)}
            />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
          <label className="form-label">Attachments <span style={{ color: 'var(--color-gray-400)' }}>(optional)</span></label>
          <div className="file-upload">
            <div className="file-upload-text">📎 Drop files here or click to upload</div>
            <div className="file-upload-hint">PNG, JPG, PDF up to 10MB</div>
          </div>
        </div>

        <div className="sla-info">
          ℹ {formData.priority} priority — SLA target: {slaTarget.response} hours response, {slaTarget.resolution} hours resolution
        </div>

        <div className="form-footer">
          <Link to="/requests" className="btn btn-secondary btn-lg">
            Cancel
          </Link>
          <button 
            className="btn btn-primary btn-lg"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit request →'}
          </button>
        </div>
      </div>
    </>
  );
}

export default RaiseRequest;
