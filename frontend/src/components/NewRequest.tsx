import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import type { Category, RequestCreate, RequestPriority } from '../types';
import { listCategories, createRequest } from '../api-client';

export default function NewRequest() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<RequestCreate>({
    subject: '',
    description: '',
    category_id: '',
    priority: 'medium',
  });

  useEffect(() => {
    listCategories(true).then(setCategories).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const request = await createRequest(formData);
      navigate(`/requests/${request.id}`, { 
        state: { message: 'Request created successfully!' } 
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev: RequestCreate) => ({ ...prev, [name]: value }));
  };

  const priorities: { value: RequestPriority; label: string; description: string }[] = [
    { value: 'low', label: 'Low', description: 'No immediate impact' },
    { value: 'medium', label: 'Medium', description: 'Some impact on work' },
    { value: 'high', label: 'High', description: 'Significant impact' },
    { value: 'critical', label: 'Critical', description: 'Business critical' },
  ];

  const isValid = formData.subject.length >= 5 && 
                  formData.description.length >= 10 && 
                  formData.category_id !== '';

  return (
    <>
      <div className="page-header">
        <div>
          <button 
            onClick={() => navigate(-1)} 
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 'var(--spacing-2)' }}
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <h1 className="page-title">New Request</h1>
          <p className="page-subtitle">Submit a new service request</p>
        </div>
      </div>

      <div className="page-content">
        <div className="card" style={{ maxWidth: '800px' }}>
          <form onSubmit={handleSubmit}>
            <div className="card-body">
              {error && (
                <div style={{
                  padding: 'var(--spacing-4)',
                  background: 'var(--color-danger-50)',
                  border: '1px solid var(--color-danger-200)',
                  borderRadius: 'var(--radius-lg)',
                  color: 'var(--color-danger-700)',
                  marginBottom: 'var(--spacing-4)',
                }}>
                  {error}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="subject" className="form-label form-label-required">
                  Subject
                </label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  className="form-input"
                  placeholder="Brief description of your request"
                  value={formData.subject}
                  onChange={handleChange}
                  minLength={5}
                  maxLength={200}
                  required
                />
                <p className="form-helper">
                  {formData.subject.length}/200 characters (minimum 5)
                </p>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="category_id" className="form-label form-label-required">
                    Category
                  </label>
                  <select
                    id="category_id"
                    name="category_id"
                    className="form-select"
                    value={formData.category_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat: Category) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="priority" className="form-label form-label-required">
                    Priority
                  </label>
                  <select
                    id="priority"
                    name="priority"
                    className="form-select"
                    value={formData.priority}
                    onChange={handleChange}
                    required
                  >
                    {priorities.map((p: { value: RequestPriority; label: string; description: string }) => (
                      <option key={p.value} value={p.value}>
                        {p.label} - {p.description}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="description" className="form-label form-label-required">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  className="form-textarea"
                  placeholder="Provide detailed information about your request. Include any relevant context, steps to reproduce (if applicable), and expected outcome."
                  value={formData.description}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={5000}
                  required
                  style={{ minHeight: '200px' }}
                />
                <p className="form-helper">
                  {formData.description.length}/5000 characters (minimum 10)
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="due_date" className="form-label">
                  Requested Due Date (Optional)
                </label>
                <input
                  type="date"
                  id="due_date"
                  name="due_date"
                  className="form-input"
                  value={formData.due_date || ''}
                  onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]}
                  style={{ maxWidth: '250px' }}
                />
                <p className="form-helper">
                  Leave blank to use default SLA timelines
                </p>
              </div>
            </div>

            <div className="card-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-3)' }}>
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
                disabled={loading || !isValid}
              >
                {loading ? (
                  <>
                    <span className="loading-spinner" style={{ width: '16px', height: '16px' }}></span>
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Submit Request
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
