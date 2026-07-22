import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Upload } from 'lucide-react';
import { getCategories, getAgents, createRequest } from '../api-client';
import type { Category, User, RequestPriority, Request } from '../types';

interface NewRequestProps {
  user: User;
}

interface FormData {
  title: string;
  description: string;
  category_id: string;
  sub_category_id: string;
  priority: RequestPriority;
  preferred_due_date: string;
  preferred_assignee_id: string;
}

export default function NewRequest({ user }: NewRequestProps) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<Request | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    category_id: '',
    sub_category_id: '',
    priority: 'medium',
    preferred_due_date: '',
    preferred_assignee_id: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [categoriesData, agentsData] = await Promise.all([
          getCategories(),
          getAgents(),
        ]);
        setCategories(categoriesData.filter((c) => c.is_active));
        setAgents(agentsData.filter((a) => a.is_active));
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const selectedCategory = categories.find((c) => c.id === formData.category_id);
  const subCategories = selectedCategory?.sub_categories.filter((s) => s.is_active) || [];

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      // Reset sub-category when category changes
      if (name === 'category_id') {
        updated.sub_category_id = '';
      }
      return updated;
    });
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title || formData.title.length < 10) {
      newErrors.title = 'Title must be at least 10 characters';
    }
    if (!formData.description) {
      newErrors.description = 'Description is required';
    }
    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    setSubmitting(true);
    try {
      const request = await createRequest(
        {
          title: formData.title,
          description: formData.description,
          category_id: formData.category_id,
          sub_category_id: formData.sub_category_id || undefined,
          priority: formData.priority,
          preferred_due_date: formData.preferred_due_date || undefined,
          preferred_assignee_id: formData.preferred_assignee_id || undefined,
        },
        user.id
      );
      setSuccess(request);
    } catch (error) {
      console.error('Failed to create request:', error);
      setErrors({ submit: error instanceof Error ? error.message : 'Failed to create request' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      title: '',
      description: '',
      category_id: '',
      sub_category_id: '',
      priority: 'medium',
      preferred_due_date: '',
      preferred_assignee_id: '',
    });
    setSuccess(null);
    setErrors({});
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <span className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  if (success) {
    return (
      <div className="card" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-12)' }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'var(--color-success-100)',
              color: 'var(--color-success-600)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto var(--space-4)',
            }}
          >
            <CheckCircle size={40} />
          </div>
          <h2 style={{ marginBottom: 'var(--space-2)' }}>Request Submitted!</h2>
          <p className="text-secondary" style={{ marginBottom: 'var(--space-4)' }}>
            Your request has been successfully created.
          </p>
          <div
            style={{
              padding: 'var(--space-4)',
              background: 'var(--color-surface-secondary)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--space-6)',
            }}
          >
            <div className="text-sm text-secondary" style={{ marginBottom: 'var(--space-1)' }}>
              Ticket ID
            </div>
            <div
              style={{
                fontFamily: 'monospace',
                fontSize: 'var(--font-size-xl)',
                fontWeight: 'var(--font-weight-bold)',
              }}
            >
              {success.ticket_id}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center' }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate(`/requests/${success.id}`)}
            >
              View Request
            </button>
            <button className="btn btn-secondary" onClick={handleReset}>
              Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: 800, margin: '0 auto' }}>
      <div className="card-header">
        <h3 className="card-title">Submit New Request</h3>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card-body">
          {errors.submit && (
            <div className="login-error" style={{ marginBottom: 'var(--space-4)' }}>
              {errors.submit}
            </div>
          )}

          <div className="form-group">
            <label className="form-label required">Title</label>
            <input
              type="text"
              name="title"
              className={`form-input ${errors.title ? 'error' : ''}`}
              value={formData.title}
              onChange={handleChange}
              placeholder="Brief description of your request"
              maxLength={200}
            />
            {errors.title && <div className="form-error">{errors.title}</div>}
            <div className="form-hint">{formData.title.length}/200 characters</div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label required">Category</label>
              <select
                name="category_id"
                className={`form-select ${errors.category_id ? 'error' : ''}`}
                value={formData.category_id}
                onChange={handleChange}
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category_id && <div className="form-error">{errors.category_id}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Sub-Category</label>
              <select
                name="sub_category_id"
                className="form-select"
                value={formData.sub_category_id}
                onChange={handleChange}
                disabled={!formData.category_id || subCategories.length === 0}
              >
                <option value="">Select sub-category</option>
                {subCategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label required">Priority</label>
            <div className="radio-group">
              {(['low', 'medium', 'high', 'critical'] as const).map((priority) => (
                <label key={priority} className="form-check">
                  <input
                    type="radio"
                    name="priority"
                    className="form-check-input"
                    value={priority}
                    checked={formData.priority === priority}
                    onChange={handleChange}
                  />
                  <span className="form-check-label" style={{ textTransform: 'capitalize' }}>
                    {priority}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label required">Description</label>
            <textarea
              name="description"
              className={`form-textarea ${errors.description ? 'error' : ''}`}
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide detailed information about your request..."
              rows={6}
              maxLength={5000}
            />
            {errors.description && <div className="form-error">{errors.description}</div>}
            <div className="form-hint">{formData.description.length}/5000 characters</div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Preferred Due Date</label>
              <input
                type="date"
                name="preferred_due_date"
                className="form-input"
                value={formData.preferred_due_date}
                onChange={handleChange}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {(user.role === 'agent' || user.role === 'admin') && (
              <div className="form-group">
                <label className="form-label">Preferred Assignee</label>
                <select
                  name="preferred_assignee_id"
                  className="form-select"
                  value={formData.preferred_assignee_id}
                  onChange={handleChange}
                >
                  <option value="">Auto-assign</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Attachments</label>
            <div
              style={{
                border: '2px dashed var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--space-6)',
                textAlign: 'center',
                color: 'var(--color-text-tertiary)',
              }}
            >
              <Upload size={32} style={{ marginBottom: 'var(--space-2)' }} />
              <p style={{ margin: 0 }}>Drag and drop files here or click to browse</p>
              <p className="text-xs" style={{ margin: 'var(--space-2) 0 0' }}>
                Max 5 files, 10MB each. Supported: PDF, DOC, XLS, PNG, JPG, GIF
              </p>
            </div>
          </div>
        </div>

        <div className="card-footer">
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
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="spinner" />
                Submitting...
              </>
            ) : (
              'Submit Request'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
