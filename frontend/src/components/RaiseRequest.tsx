import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, Info } from 'lucide-react';
import { createRequest, getCategories } from '../api-client';
import type { Category, RequestCreate, PriorityLevel } from '../types';

const SLA_INFO: Record<PriorityLevel, string> = {
  critical: 'Critical priority — SLA target: 4 hours response, 8 hours resolution',
  high: 'High priority — SLA target: 8 hours response, 24 hours resolution',
  medium: 'Medium priority — SLA target: 12 hours response, 48 hours resolution',
  low: 'Low priority — SLA target: 24 hours response, 72 hours resolution',
};

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<RequestCreate>({
    title: '',
    description: '',
    category_id: '',
    priority: 'medium',
    reporter_name: '',
    reporter_email: '',
    reporter_department: '',
    affected_service: '',
    location: '',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const cats = await getCategories();
        setCategories(cats);
      } catch (error) {
        console.error('Failed to load form data:', error);
      }
    };
    loadData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const request = await createRequest(formData);
      navigate(`/requests/${request.id}/assign`);
    } catch (error) {
      console.error('Failed to create request:', error);
      alert('Failed to create request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isValid = formData.title && formData.description && formData.category_id && formData.priority && formData.reporter_name;

  return (
    <div className="main-content">
      {/* Header */}
      <header className="page-header">
        <div className="page-header-breadcrumb">
          <Link to="/">Requests</Link>
          <span className="separator">/</span>
          <span className="current">Raise New Request</span>
        </div>
      </header>

      {/* Form */}
      <form onSubmit={handleSubmit} className="form-card">
        <div className="form-card-header">
          <h2 className="form-card-title">New Service Request</h2>
          <p className="form-card-description">
            Fill in the details below. Fields marked * are required.
          </p>
        </div>

        <div className="form-card-body">
          {/* Title */}
          <div className="form-group">
            <label className="form-label">
              Request title <span className="required">*</span>
            </label>
            <input
              type="text"
              name="title"
              className="form-input"
              value={formData.title}
              onChange={handleChange}
              placeholder="Brief description of the issue"
              required
            />
          </div>

          {/* Category & Priority */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Category <span className="required">*</span>
              </label>
              <select
                name="category_id"
                className="form-select"
                value={formData.category_id}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">
                Priority <span className="required">*</span>
              </label>
              <select
                name="priority"
                className="form-select"
                value={formData.priority}
                onChange={handleChange}
                required
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">
              Description <span className="required">*</span>
            </label>
            <textarea
              name="description"
              className="form-textarea"
              value={formData.description}
              onChange={handleChange}
              placeholder="Detailed description of the issue..."
              maxLength={1000}
              required
            />
            <p className="form-help">{formData.description.length} / 1000</p>
          </div>

          {/* Affected Service & Location */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Affected service</label>
              <select
                name="affected_service"
                className="form-select"
                value={formData.affected_service}
                onChange={handleChange}
              >
                <option value="">Select service</option>
                <option value="Web Application">Web Application</option>
                <option value="API">API</option>
                <option value="Email System">Email System</option>
                <option value="VPN Service">VPN Service</option>
                <option value="Print Services">Print Services</option>
                <option value="Database">Database</option>
                <option value="Other">Other</option>
              </select>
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

          {/* Reporter & Email */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Reported by <span className="required">*</span>
              </label>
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
                name="reporter_email"
                className="form-input"
                value={formData.reporter_email}
                onChange={handleChange}
                placeholder="your@email.com"
              />
            </div>
          </div>

          {/* File Upload Zone */}
          <div className="form-group">
            <label className="form-label">
              Attachments <span style={{ color: 'var(--color-gray-400)' }}>(optional)</span>
            </label>
            <div className="file-upload-zone">
              <Upload size={24} className="icon" />
              <p className="text">📎 Drop files here or click to upload</p>
              <p className="hint">PNG, JPG, PDF up to 10MB</p>
            </div>
          </div>

          {/* SLA Info */}
          <div className="info-box">
            <Info size={16} />
            <span>ℹ {SLA_INFO[formData.priority as PriorityLevel]}</span>
          </div>
        </div>

        <div className="form-card-footer">
          <Link to="/" className="btn btn-secondary">Cancel</Link>
          <button 
            type="submit" 
            className="btn btn-primary btn-lg"
            disabled={!isValid || loading}
          >
            {loading ? 'Submitting...' : 'Submit request →'}
          </button>
        </div>
      </form>
    </div>
  );
}
