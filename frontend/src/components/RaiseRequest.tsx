import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChevronRight, Upload, Clock } from 'lucide-react';
import { createRequest, getEmployees } from '../api-client';
import type { Category, Priority, Employee } from '../types';

const CATEGORIES: Category[] = [
  'Infrastructure',
  'Email / Comms',
  'Network',
  'Hardware',
  'Onboarding',
  'Software',
  'Facilities',
];

const PRIORITIES: Priority[] = ['Critical', 'High', 'Medium', 'Low'];

const SLA_INFO: Record<Priority, { response: string; resolution: string }> = {
  'Critical': { response: '1 hour', resolution: '4 hours' },
  'High': { response: '2 hours', resolution: '8 hours' },
  'Medium': { response: '4 hours', resolution: '24 hours' },
  'Low': { response: '8 hours', resolution: '48 hours' },
};

interface FormData {
  title: string;
  category: Category | '';
  priority: Priority | '';
  description: string;
  reported_by_id: string;
  affected_service: string;
  location: string;
  contact_email: string;
}

interface FormErrors {
  title?: string;
  category?: string;
  priority?: string;
  description?: string;
  reported_by_id?: string;
}

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  
  const [formData, setFormData] = useState<FormData>({
    title: '',
    category: '',
    priority: '',
    description: '',
    reported_by_id: '',
    affected_service: '',
    location: '',
    contact_email: '',
  });
  
  useEffect(() => {
    loadEmployees();
  }, []);
  
  const loadEmployees = async () => {
    try {
      const data = await getEmployees({ limit: 100 });
      setEmployees(data.items);
      // Default to first employee
      if (data.items.length > 0) {
        setFormData(prev => ({ ...prev, reported_by_id: data.items[0].id }));
      }
    } catch (error) {
      console.error('Failed to load employees:', error);
    }
  };
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error on change
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };
  
  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Request title is required';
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
    if (!formData.reported_by_id) {
      newErrors.reported_by_id = 'Reporter is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    try {
      setSubmitting(true);
      await createRequest({
        title: formData.title,
        category: formData.category as Category,
        priority: formData.priority as Priority,
        description: formData.description,
        reported_by_id: formData.reported_by_id,
        affected_service: formData.affected_service || undefined,
        location: formData.location || undefined,
        contact_email: formData.contact_email || undefined,
      });
      navigate('/requests');
    } catch (error) {
      console.error('Failed to create request:', error);
    } finally {
      setSubmitting(false);
    }
  };
  
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };
  
  const selectedEmployee = employees.find(e => e.id === formData.reported_by_id);
  
  return (
    <div>
      {/* Breadcrumbs */}
      <nav className="breadcrumbs">
        <span className="breadcrumb-item">
          <Link to="/requests">Requests</Link>
        </span>
        <span className="breadcrumb-separator"><ChevronRight size={14} /></span>
        <span className="breadcrumb-item active">New Service Request</span>
      </nav>
      
      <div className="page-header">
        <h1 className="page-title">New Service Request</h1>
        <p className="page-subtitle">Fields marked with * are required</p>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
              {/* Left Column */}
              <div>
                <div className="form-group">
                  <label className="form-label">
                    Request title <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    className={`form-input ${errors.title ? 'error' : ''}`}
                    placeholder="Brief description of the issue"
                    value={formData.title}
                    onChange={handleChange}
                  />
                  {errors.title && <p className="form-error">{errors.title}</p>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Category <span className="required">*</span>
                  </label>
                  <select
                    name="category"
                    className={`form-input form-select ${errors.category ? 'error' : ''}`}
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option value="">Select a category</option>
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  {errors.category && <p className="form-error">{errors.category}</p>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Priority <span className="required">*</span>
                  </label>
                  <select
                    name="priority"
                    className={`form-input form-select ${errors.priority ? 'error' : ''}`}
                    value={formData.priority}
                    onChange={handleChange}
                  >
                    <option value="">Select priority</option>
                    {PRIORITIES.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  {errors.priority && <p className="form-error">{errors.priority}</p>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Description <span className="required">*</span>
                  </label>
                  <textarea
                    name="description"
                    className={`form-input form-textarea ${errors.description ? 'error' : ''}`}
                    placeholder="Provide detailed information about the issue..."
                    value={formData.description}
                    onChange={handleChange}
                    maxLength={1000}
                  />
                  <div className="char-counter">{formData.description.length} / 1000</div>
                  {errors.description && <p className="form-error">{errors.description}</p>}
                </div>
              </div>
              
              {/* Right Column */}
              <div>
                <div className="form-group">
                  <label className="form-label">
                    Reported by <span className="required">*</span>
                  </label>
                  <select
                    name="reported_by_id"
                    className={`form-input form-select ${errors.reported_by_id ? 'error' : ''}`}
                    value={formData.reported_by_id}
                    onChange={handleChange}
                  >
                    <option value="">Select reporter</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name}</option>
                    ))}
                  </select>
                  {selectedEmployee && (
                    <div className="flex items-center gap-2 mt-2">
                      <div className="sidebar-user-avatar" style={{ width: '32px', height: '32px', fontSize: 'var(--font-size-xs)' }}>
                        {getInitials(selectedEmployee.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-sm)' }}>
                          {selectedEmployee.name}
                        </div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                          {selectedEmployee.email}
                        </div>
                      </div>
                    </div>
                  )}
                  {errors.reported_by_id && <p className="form-error">{errors.reported_by_id}</p>}
                </div>
                
                <div className="form-group">
                  <label className="form-label">Affected service</label>
                  <input
                    type="text"
                    name="affected_service"
                    className="form-input"
                    placeholder="e.g., Email, VPN, Database"
                    value={formData.affected_service}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Location / Department</label>
                  <input
                    type="text"
                    name="location"
                    className="form-input"
                    placeholder="e.g., Building A, Floor 3"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Contact email</label>
                  <input
                    type="email"
                    name="contact_email"
                    className="form-input"
                    placeholder="email@example.com"
                    value={formData.contact_email}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Attachments</label>
                  <div className="file-upload-zone">
                    <Upload className="file-upload-icon" />
                    <p className="file-upload-text">
                      <strong>Drop files here</strong> or click to upload
                    </p>
                    <p className="file-upload-hint">PNG, JPG, PDF up to 10MB</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* SLA Info */}
            {formData.priority && (
              <div className="sla-box" style={{ marginTop: 'var(--space-4)' }}>
                <div className="sla-box-title">
                  <Clock size={18} />
                  SLA Target
                </div>
                <div className="sla-box-content">
                  {formData.priority} priority — Response: {SLA_INFO[formData.priority as Priority].response}, 
                  Resolution: {SLA_INFO[formData.priority as Priority].resolution}
                </div>
              </div>
            )}
          </div>
          
          <div className="card-footer">
            <div className="flex justify-between">
              <Link to="/requests" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="loading-spinner" style={{ width: '16px', height: '16px' }} />
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit request
                    <ChevronRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
