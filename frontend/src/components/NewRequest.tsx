import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import { createRequest, getCategories } from '../api-client';
import type { Category, Priority, ServiceRequestCreate } from '../types';

const PRIORITIES: { value: Priority; label: string; description: string }[] = [
  { value: 'low', label: 'Low', description: 'General inquiry, no urgency' },
  { value: 'medium', label: 'Medium', description: 'Standard request, normal queue' },
  { value: 'high', label: 'High', description: 'Urgent issue, needs attention soon' },
  { value: 'critical', label: 'Critical', description: 'Business critical, immediate attention' },
];

interface FormData {
  title: string;
  description: string;
  category_id: string;
  subcategory_id: string;
  priority: Priority;
}

interface FormErrors {
  title?: string;
  description?: string;
  category_id?: string;
}

export default function NewRequest() {
  const navigate = useNavigate();
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    category_id: '',
    subcategory_id: '',
    priority: 'medium',
  });
  
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Set<string>>(new Set());

  // Load categories
  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const data = await getCategories(undefined, true);
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoadingCategories(false);
    }
  }

  // Get parent and child categories
  const parentCategories = categories.filter(c => !c.parent_id);
  const subcategories = categories.filter(c => c.parent_id === formData.category_id);

  // Validation
  function validate(data: FormData): FormErrors {
    const errs: FormErrors = {};
    
    if (!data.title.trim()) {
      errs.title = 'Title is required';
    } else if (data.title.trim().length < 10) {
      errs.title = 'Title must be at least 10 characters';
    } else if (data.title.trim().length > 200) {
      errs.title = 'Title must be less than 200 characters';
    }

    if (!data.description.trim()) {
      errs.description = 'Description is required';
    } else if (data.description.trim().length < 50) {
      errs.description = 'Description must be at least 50 characters';
    } else if (data.description.trim().length > 5000) {
      errs.description = 'Description must be less than 5000 characters';
    }

    if (!data.category_id) {
      errs.category_id = 'Category is required';
    }

    return errs;
  }

  function handleChange(field: keyof FormData, value: string) {
    const newData = { ...formData, [field]: value };
    
    // Reset subcategory if category changes
    if (field === 'category_id') {
      newData.subcategory_id = '';
    }
    
    setFormData(newData);
    
    // Validate on change if field was touched
    if (touched.has(field)) {
      setErrors(validate(newData));
    }
  }

  function handleBlur(field: string) {
    setTouched(new Set([...touched, field]));
    setErrors(validate(formData));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    // Mark all fields as touched
    setTouched(new Set(['title', 'description', 'category_id']));
    
    // Validate
    const validationErrors = validate(formData);
    setErrors(validationErrors);
    
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const requestData: ServiceRequestCreate = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category_id: formData.category_id,
        subcategory_id: formData.subcategory_id || undefined,
        priority: formData.priority,
      };

      const created = await createRequest(requestData);
      setSuccess(true);
      
      // Redirect after short delay
      setTimeout(() => {
        navigate(`/requests/${created.id}`);
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create request');
    } finally {
      setLoading(false);
    }
  }

  // Get selected category for displaying help text
  const selectedCategory = categories.find(c => c.id === formData.category_id);

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-ghost" onClick={() => navigate(-1)}>
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="page-title">New Service Request</h1>
              <p className="page-subtitle">Submit a new request for assistance</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card new-request-form">
        <div className="card-body">
          {success ? (
            <div className="empty-state">
              <CheckCircle size={64} style={{ color: 'var(--color-success-500)' }} />
              <p className="empty-state-title">Request Created Successfully!</p>
              <p className="empty-state-description">
                Your service request has been submitted. You will be redirected to the request details.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="toast error" style={{ marginBottom: '24px' }}>
                  <AlertCircle size={20} />
                  <span>{error}</span>
                </div>
              )}

              {/* Title */}
              <div className="form-group">
                <label className="form-label required">Request Title</label>
                <input
                  type="text"
                  className={`form-input ${errors.title && touched.has('title') ? 'error' : ''}`}
                  placeholder="Brief summary of your request"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  onBlur={() => handleBlur('title')}
                  maxLength={200}
                />
                {errors.title && touched.has('title') && (
                  <span className="form-error">{errors.title}</span>
                )}
                <span className="form-helper">{formData.title.length}/200 characters</span>
              </div>

              {/* Category and Subcategory */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Category</label>
                  <select
                    className={`form-select ${errors.category_id && touched.has('category_id') ? 'error' : ''}`}
                    value={formData.category_id}
                    onChange={(e) => handleChange('category_id', e.target.value)}
                    onBlur={() => handleBlur('category_id')}
                    disabled={loadingCategories}
                  >
                    <option value="">Select a category...</option>
                    {parentCategories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                  {errors.category_id && touched.has('category_id') && (
                    <span className="form-error">{errors.category_id}</span>
                  )}
                  {selectedCategory?.description && (
                    <span className="form-helper">{selectedCategory.description}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Subcategory</label>
                  <select
                    className="form-select"
                    value={formData.subcategory_id}
                    onChange={(e) => handleChange('subcategory_id', e.target.value)}
                    disabled={!formData.category_id || subcategories.length === 0}
                  >
                    <option value="">Select a subcategory (optional)...</option>
                    {subcategories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Priority */}
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <div className="priority-options">
                  {PRIORITIES.map(p => (
                    <div
                      key={p.value}
                      className={`priority-option ${formData.priority === p.value ? 'selected' : ''}`}
                      onClick={() => handleChange('priority', p.value)}
                    >
                      <span className={`priority-badge ${p.value}`}>{p.label}</span>
                      <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '4px' }}>
                        {p.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea
                  className={`form-textarea ${errors.description && touched.has('description') ? 'error' : ''}`}
                  placeholder="Please provide detailed information about your request. Include any relevant context, error messages, or steps to reproduce the issue."
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  onBlur={() => handleBlur('description')}
                  rows={6}
                  maxLength={5000}
                />
                {errors.description && touched.has('description') && (
                  <span className="form-error">{errors.description}</span>
                )}
                <span className="form-helper">
                  {formData.description.length}/5000 characters (minimum 50)
                </span>
              </div>

              {/* File Upload (UI only - not implemented) */}
              <div className="form-group">
                <label className="form-label">Attachments</label>
                <div className="file-upload-area">
                  <Upload className="file-upload-icon" />
                  <p className="file-upload-text">
                    <strong>Click to upload</strong> or drag and drop
                  </p>
                  <p className="form-helper" style={{ margin: 0 }}>
                    PNG, JPG, PDF, DOC up to 10MB each (max 5 files)
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => navigate(-1)}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? <div className="spinner" /> : 'Submit Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
