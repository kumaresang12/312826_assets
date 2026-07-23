import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, ArrowLeft } from 'lucide-react';
import { getCategories, getAgents, createRequest } from '../api-client';
import type { User, Category, ServiceRequestCreate, RequestPriority } from '../types';

interface NewRequestFormProps {
  user: User;
}

export default function NewRequestForm({ user }: NewRequestFormProps) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState('');
  const [createdRequestId, setCreatedRequestId] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState<ServiceRequestCreate>({
    title: '',
    description: '',
    category_id: '',
    sub_category_id: '',
    priority: 'Medium',
    due_date: undefined,
    assignee_id: undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadFormData();
  }, []);

  const loadFormData = async () => {
    try {
      setIsLoading(true);
      const [categoriesData, agentsData] = await Promise.all([
        getCategories(),
        getAgents(),
      ]);
      setCategories(categoriesData);
      setAgents(agentsData);
    } catch (err) {
      console.error('Failed to load form data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedCategory = categories.find((c) => c.id === formData.category_id);
  const subCategories = selectedCategory?.sub_categories || [];

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title || formData.title.length < 10) {
      newErrors.title = 'Title must be at least 10 characters';
    }
    if (formData.title.length > 200) {
      newErrors.title = 'Title must be less than 200 characters';
    }
    if (!formData.description || formData.description.length < 50) {
      newErrors.description = 'Description must be at least 50 characters';
    }
    if (formData.description.length > 5000) {
      newErrors.description = 'Description must be less than 5000 characters';
    }
    if (!formData.category_id) {
      newErrors.category_id = 'Please select a category';
    }
    if (!formData.sub_category_id) {
      newErrors.sub_category_id = 'Please select a sub-category';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createRequest(formData, user.id);
      setCreatedTicketId(result.ticket_id);
      setCreatedRequestId(result.id);
      setShowSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCategoryChange = (categoryId: string) => {
    setFormData({
      ...formData,
      category_id: categoryId,
      sub_category_id: '',
    });
    setErrors({ ...errors, category_id: '', sub_category_id: '' });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category_id: '',
      sub_category_id: '',
      priority: 'Medium',
      due_date: undefined,
      assignee_id: undefined,
    });
    setErrors({});
    setShowSuccess(false);
    setCreatedTicketId('');
    setCreatedRequestId('');
  };

  if (isLoading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div style={{ maxWidth: '500px', margin: '0 auto', paddingTop: 'var(--spacing-12)' }}>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
            <div style={{
              width: '64px',
              height: '64px',
              background: 'var(--color-success-100)',
              borderRadius: 'var(--radius-full)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto var(--spacing-4)',
            }}>
              <CheckCircle size={32} color="var(--color-success-600)" />
            </div>
            <h2 style={{ 
              fontSize: 'var(--font-size-xl)', 
              fontWeight: 'var(--font-weight-semibold)',
              marginBottom: 'var(--spacing-2)',
            }}>
              Request Submitted Successfully!
            </h2>
            <p style={{ 
              color: 'var(--color-slate-500)', 
              marginBottom: 'var(--spacing-4)',
              fontSize: 'var(--font-size-sm)',
            }}>
              Your request has been created and our team will review it shortly.
            </p>
            <div style={{
              background: 'var(--color-slate-100)',
              padding: 'var(--spacing-3)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--spacing-6)',
            }}>
              <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-slate-500)' }}>
                Ticket ID:
              </span>
              <span style={{ 
                display: 'block',
                fontSize: 'var(--font-size-lg)',
                fontWeight: 'var(--font-weight-bold)',
                fontFamily: 'monospace',
                color: 'var(--color-slate-800)',
              }}>
                {createdTicketId}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'center' }}>
              <button className="btn btn-secondary" onClick={resetForm}>
                Submit Another
              </button>
              <button 
                className="btn btn-primary" 
                onClick={() => navigate(`/requests/${createdRequestId}`)}
              >
                View Request
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <button 
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(-1)}
            style={{ marginBottom: 'var(--spacing-2)' }}
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <h1 className="page-title">New Service Request</h1>
          <p className="page-subtitle">
            Fill out the form below to submit a new service request to our IT team.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '800px' }}>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="login-error" style={{ marginBottom: 'var(--spacing-4)' }}>
                {error}
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 'var(--spacing-5)' }}>
              <label className="form-label required" htmlFor="title">
                Title
              </label>
              <input
                id="title"
                type="text"
                className={`form-input ${errors.title ? 'error' : ''}`}
                placeholder="Brief description of your request"
                value={formData.title}
                onChange={(e) => {
                  setFormData({ ...formData, title: e.target.value });
                  if (errors.title) setErrors({ ...errors, title: '' });
                }}
                maxLength={200}
              />
              {errors.title && <span className="form-error">{errors.title}</span>}
              <span className="form-hint">{formData.title.length}/200 characters</span>
            </div>

            <div className="form-row" style={{ marginBottom: 'var(--spacing-5)' }}>
              <div className="form-group">
                <label className="form-label required" htmlFor="category">
                  Category
                </label>
                <select
                  id="category"
                  className={`form-input form-select ${errors.category_id ? 'error' : ''}`}
                  value={formData.category_id}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.category_id && <span className="form-error">{errors.category_id}</span>}
              </div>

              <div className="form-group">
                <label className="form-label required" htmlFor="subCategory">
                  Sub-Category
                </label>
                <select
                  id="subCategory"
                  className={`form-input form-select ${errors.sub_category_id ? 'error' : ''}`}
                  value={formData.sub_category_id}
                  onChange={(e) => {
                    setFormData({ ...formData, sub_category_id: e.target.value });
                    if (errors.sub_category_id) setErrors({ ...errors, sub_category_id: '' });
                  }}
                  disabled={!formData.category_id}
                >
                  <option value="">Select sub-category</option>
                  {subCategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
                {errors.sub_category_id && <span className="form-error">{errors.sub_category_id}</span>}
              </div>
            </div>

            <div className="form-row" style={{ marginBottom: 'var(--spacing-5)' }}>
              <div className="form-group">
                <label className="form-label required" htmlFor="priority">
                  Priority
                </label>
                <select
                  id="priority"
                  className="form-input form-select"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as RequestPriority })}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="dueDate">
                  Due Date (Optional)
                </label>
                <input
                  id="dueDate"
                  type="date"
                  className="form-input"
                  value={formData.due_date || ''}
                  min={new Date().toISOString().split('T')[0]}
                  max={new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value || undefined })}
                />
              </div>
            </div>

            {(user.role === 'Agent' || user.role === 'Admin') && (
              <div className="form-group" style={{ marginBottom: 'var(--spacing-5)' }}>
                <label className="form-label" htmlFor="assignee">
                  Assign To (Optional)
                </label>
                <select
                  id="assignee"
                  className="form-input form-select"
                  value={formData.assignee_id || ''}
                  onChange={(e) => setFormData({ ...formData, assignee_id: e.target.value || undefined })}
                >
                  <option value="">Auto-assign</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name} ({agent.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 'var(--spacing-6)' }}>
              <label className="form-label required" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                className={`form-input form-textarea ${errors.description ? 'error' : ''}`}
                placeholder="Provide a detailed description of your request. Include any relevant information that will help us resolve it faster."
                value={formData.description}
                onChange={(e) => {
                  setFormData({ ...formData, description: e.target.value });
                  if (errors.description) setErrors({ ...errors, description: '' });
                }}
                rows={6}
                maxLength={5000}
              />
              {errors.description && <span className="form-error">{errors.description}</span>}
              <span className="form-hint">{formData.description.length}/5000 characters (minimum 50)</span>
            </div>

            <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate(-1)}
                disabled={isSubmitting}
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
    </div>
  );
}
