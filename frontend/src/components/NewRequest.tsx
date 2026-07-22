/**
 * New Request Form Component
 * Allows users to create new service requests
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, ArrowLeft, Upload } from 'lucide-react';
import type { Category, Agent, Priority, User, ServiceRequestCreate } from '../types';
import { getCategories, getAgents, createRequest } from '../api-client';

interface NewRequestProps {
  user: User;
}

interface FormData {
  title: string;
  description: string;
  category: string;
  sub_category: string;
  priority: Priority;
  due_date: string;
  assignee_id: string;
}

const initialFormData: FormData = {
  title: '',
  description: '',
  category: '',
  sub_category: '',
  priority: 'Medium',
  due_date: '',
  assignee_id: '',
};

export default function NewRequest({ user }: NewRequestProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [subCategories, setSubCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [success, setSuccess] = useState<{ show: boolean; ticketId: string }>({ show: false, ticketId: '' });

  useEffect(() => {
    loadFormData();
  }, []);

  useEffect(() => {
    // Update subcategories when category changes
    const selectedCategory = categories.find(c => c.name === formData.category);
    if (selectedCategory) {
      setSubCategories(selectedCategory.sub_categories.map(s => s.name));
      if (!selectedCategory.sub_categories.find(s => s.name === formData.sub_category)) {
        setFormData(prev => ({ ...prev, sub_category: '' }));
      }
    } else {
      setSubCategories([]);
    }
  }, [formData.category, categories]);

  const loadFormData = async () => {
    setLoading(true);
    try {
      const [catData, agentData] = await Promise.all([
        getCategories(),
        getAgents(),
      ]);
      setCategories(catData);
      setAgents(agentData);
    } catch (error) {
      console.error('Failed to load form data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length > 200) {
      newErrors.title = 'Title must be 200 characters or less';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.length > 5000) {
      newErrors.description = 'Description must be 5000 characters or less';
    }

    if (!formData.category) {
      newErrors.category = 'Category is required';
    }

    if (!formData.sub_category) {
      newErrors.sub_category = 'Sub-category is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setSubmitting(true);
    try {
      const requestData: ServiceRequestCreate = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        sub_category: formData.sub_category,
        priority: formData.priority,
        due_date: formData.due_date || null,
        assignee_id: formData.assignee_id || null,
      };

      const result = await createRequest(requestData, user.id);
      setSuccess({ show: true, ticketId: result.id });
    } catch (error) {
      console.error('Failed to create request:', error);
      setErrors({ title: error instanceof Error ? error.message : 'Failed to create request' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData(initialFormData);
    setSuccess({ show: false, ticketId: '' });
  };

  const canAssign = user.role === 'agent' || user.role === 'admin';

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
        <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  if (success.show) {
    return (
      <div className="card">
        <div className="success-container">
          <div className="success-icon">
            <CheckCircle size={40} />
          </div>
          <h2 className="success-title">Success!</h2>
          <p className="success-message">Your request has been submitted.</p>
          <p className="success-ticket-id">Ticket ID: {success.ticketId}</p>
          <div className="success-actions">
            <Link to={`/requests/${success.ticketId}`} className="btn btn-primary">
              View Ticket
            </Link>
            <button className="btn btn-secondary" onClick={handleReset}>
              Create Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link 
        to={user.role === 'employee' ? '/my-requests' : '/requests'} 
        className="back-link"
      >
        <ArrowLeft size={18} />
        Back to {user.role === 'employee' ? 'My Requests' : 'All Requests'}
      </Link>

      <div className="page-header">
        <div>
          <h1 className="page-title">Create New Service Request</h1>
          <p className="page-subtitle">Fill out the form below to submit a new service request</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label required" htmlFor="title">
                Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                className={`form-input ${errors.title ? 'error' : ''}`}
                placeholder="Brief description of your issue"
                value={formData.title}
                onChange={handleChange}
                disabled={submitting}
                maxLength={200}
              />
              {errors.title && <p className="form-error">{errors.title}</p>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label required" htmlFor="category">
                  Category
                </label>
                <select
                  id="category"
                  name="category"
                  className={`form-select ${errors.category ? 'error' : ''}`}
                  value={formData.category}
                  onChange={handleChange}
                  disabled={submitting}
                >
                  <option value="">Select a category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
                {errors.category && <p className="form-error">{errors.category}</p>}
              </div>

              <div className="form-group">
                <label className="form-label required" htmlFor="sub_category">
                  Sub-Category
                </label>
                <select
                  id="sub_category"
                  name="sub_category"
                  className={`form-select ${errors.sub_category ? 'error' : ''}`}
                  value={formData.sub_category}
                  onChange={handleChange}
                  disabled={submitting || !formData.category}
                >
                  <option value="">Select a sub-category</option>
                  {subCategories.map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
                {errors.sub_category && <p className="form-error">{errors.sub_category}</p>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label required" htmlFor="priority">
                  Priority
                </label>
                <select
                  id="priority"
                  name="priority"
                  className="form-select"
                  value={formData.priority}
                  onChange={handleChange}
                  disabled={submitting}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="due_date">
                  Due Date
                </label>
                <input
                  type="date"
                  id="due_date"
                  name="due_date"
                  className="form-input"
                  value={formData.due_date}
                  onChange={handleChange}
                  disabled={submitting}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label required" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                className={`form-textarea ${errors.description ? 'error' : ''}`}
                placeholder="Detailed description of your request..."
                value={formData.description}
                onChange={handleChange}
                disabled={submitting}
                maxLength={5000}
              />
              {errors.description && <p className="form-error">{errors.description}</p>}
              <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-1)' }}>
                {formData.description.length}/5000 characters
              </p>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="attachments">
                Attachments
              </label>
              <div style={{
                border: '2px dashed var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--space-6)',
                textAlign: 'center',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
              }}>
                <Upload size={24} style={{ marginBottom: 'var(--space-2)' }} />
                <p>Drag files here or click to browse</p>
                <p style={{ fontSize: 'var(--font-size-xs)', marginTop: 'var(--space-1)' }}>
                  Max 5 files, 10MB each (jpg, png, pdf, doc)
                </p>
              </div>
            </div>

            {canAssign && (
              <div className="form-group">
                <label className="form-label" htmlFor="assignee_id">
                  Assign To
                </label>
                <select
                  id="assignee_id"
                  name="assignee_id"
                  className="form-select"
                  value={formData.assignee_id}
                  onChange={handleChange}
                  disabled={submitting}
                >
                  <option value="">Auto-assign</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-actions">
              <Link 
                to={user.role === 'employee' ? '/my-requests' : '/requests'} 
                className="btn btn-secondary"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span className="loading-spinner" />
                    Submitting...
                  </>
                ) : (
                  'Submit Request'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
