import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle } from 'lucide-react';
import { getCategories, getSubcategories, createRequest } from '../api-client';
import type { User, Category, Subcategory, RequestPriority, RequestCreate } from '../types';

interface NewRequestPageProps {
  user: User;
}

export default function NewRequestPage({ user }: NewRequestPageProps) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [filteredSubcategories, setFilteredSubcategories] = useState<Subcategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successTicketId, setSuccessTicketId] = useState('');

  const [formData, setFormData] = useState<RequestCreate>({
    category_id: '',
    subcategory_id: null,
    subject: '',
    description: '',
    priority: 'medium',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, subs] = await Promise.all([
          getCategories('active'),
          getSubcategories({ status: 'active' }),
        ]);
        setCategories(cats);
        setSubcategories(subs);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load form data');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (formData.category_id) {
      const filtered = subcategories.filter(
        (sub) => sub.category_id === formData.category_id
      );
      setFilteredSubcategories(filtered);
      // Reset subcategory if it's not in the filtered list
      if (formData.subcategory_id && !filtered.some(s => s.id === formData.subcategory_id)) {
        setFormData((prev) => ({ ...prev, subcategory_id: null }));
      }
    } else {
      setFilteredSubcategories([]);
    }
  }, [formData.category_id, subcategories, formData.subcategory_id]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.category_id) {
      errors.category_id = 'Please select a category';
    }

    if (!formData.subject.trim()) {
      errors.subject = 'Subject is required';
    } else if (formData.subject.length < 5) {
      errors.subject = 'Subject must be at least 5 characters';
    } else if (formData.subject.length > 100) {
      errors.subject = 'Subject must be less than 100 characters';
    }

    if (!formData.description.trim()) {
      errors.description = 'Description is required';
    } else if (formData.description.length < 20) {
      errors.description = 'Description must be at least 20 characters';
    } else if (formData.description.length > 2000) {
      errors.description = 'Description must be less than 2000 characters';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const result = await createRequest(formData, user.id);
      setSuccessTicketId(result.ticket_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (
    field: keyof RequestCreate,
    value: string | null
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  if (isLoading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  if (successTicketId) {
    return (
      <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="card-body">
          <div className="empty-state">
            <div
              className="empty-state-icon"
              style={{
                backgroundColor: 'var(--color-success-50)',
                color: 'var(--color-success-600)',
              }}
            >
              <CheckCircle size={32} />
            </div>
            <h3 className="empty-state-title">Request Submitted Successfully!</h3>
            <p className="empty-state-description">
              Your request has been submitted. Your ticket ID is:
            </p>
            <p
              style={{
                fontSize: 'var(--font-size-2xl)',
                fontWeight: 'var(--font-weight-bold)',
                color: 'var(--color-primary-600)',
                marginBottom: 'var(--spacing-6)',
              }}
            >
              {successTicketId}
            </p>
            <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
              <button
                className="btn btn-primary"
                onClick={() => navigate('/requests')}
              >
                View My Requests
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSuccessTicketId('');
                  setFormData({
                    category_id: '',
                    subcategory_id: null,
                    subject: '',
                    description: '',
                    priority: 'medium',
                  });
                }}
              >
                Submit Another
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="card-header">
        <h2 className="card-title">Submit New Service Request</h2>
        <p className="card-subtitle">
          Fill out the form below to submit a new HR service request
        </p>
      </div>
      <div className="card-body">
        {error && (
          <div
            className="login-error"
            style={{ marginBottom: 'var(--spacing-4)' }}
          >
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label required" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                className={`form-select ${formErrors.category_id ? 'error' : ''}`}
                value={formData.category_id}
                onChange={(e) => handleInputChange('category_id', e.target.value)}
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {formErrors.category_id && (
                <p className="form-error">{formErrors.category_id}</p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="subcategory">
                Subcategory
              </label>
              <select
                id="subcategory"
                className="form-select"
                value={formData.subcategory_id || ''}
                onChange={(e) =>
                  handleInputChange(
                    'subcategory_id',
                    e.target.value || null
                  )
                }
                disabled={!formData.category_id}
              >
                <option value="">Select a subcategory (optional)</option>
                {filteredSubcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label required" htmlFor="subject">
              Subject
            </label>
            <input
              type="text"
              id="subject"
              className={`form-input ${formErrors.subject ? 'error' : ''}`}
              placeholder="Brief summary of your request"
              value={formData.subject}
              onChange={(e) => handleInputChange('subject', e.target.value)}
              maxLength={100}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              {formErrors.subject ? (
                <p className="form-error">{formErrors.subject}</p>
              ) : (
                <span />
              )}
              <p className="form-hint">{formData.subject.length}/100</p>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label required" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              className={`form-textarea ${formErrors.description ? 'error' : ''}`}
              placeholder="Please provide detailed information about your request..."
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              maxLength={2000}
              rows={6}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              {formErrors.description ? (
                <p className="form-error">{formErrors.description}</p>
              ) : (
                <span />
              )}
              <p className="form-hint">{formData.description.length}/2000</p>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label required" htmlFor="priority">
              Priority
            </label>
            <select
              id="priority"
              className="form-select"
              value={formData.priority}
              onChange={(e) =>
                handleInputChange('priority', e.target.value as RequestPriority)
              }
            >
              <option value="low">Low - Non-urgent inquiry</option>
              <option value="medium">Medium - Standard request</option>
              <option value="high">High - Urgent, requires immediate attention</option>
            </select>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 'var(--spacing-3)',
              marginTop: 'var(--spacing-6)',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(-1)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
