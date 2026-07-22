import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Upload, X } from 'lucide-react';
import { createRequest, getCategories, getUsers } from '../api-client';
import type { User, Category, Priority, RequestCreate } from '../types';

interface NewRequestFormProps {
  user: User;
}

interface FormData {
  title: string;
  description: string;
  category_id: string;
  priority: Priority;
  due_date: string;
  assignee_id: string;
}

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export default function NewRequestForm({ user }: NewRequestFormProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    category_id: '',
    priority: 'medium',
    due_date: '',
    assignee_id: '',
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [cats, users] = await Promise.all([
          getCategories(),
          getUsers('agent'),
        ]);
        setCategories(cats);
        setAgents(users);
      } catch (err) {
        console.error('Failed to load form data:', err);
      }
    };
    loadData();
  }, []);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
    } else if (formData.title.length > 200) {
      newErrors.title = 'Title must be less than 200 characters';
    }

    if (formData.description.length < 20) {
      newErrors.description = 'Description must be at least 20 characters';
    } else if (formData.description.length > 5000) {
      newErrors.description = 'Description must be less than 5000 characters';
    }

    if (!formData.category_id) {
      newErrors.category_id = 'Please select a category';
    }

    if (formData.due_date) {
      const dueDate = new Date(formData.due_date);
      if (dueDate <= new Date()) {
        newErrors.due_date = 'Due date must be in the future';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError(null);

    try {
      const requestData: RequestCreate = {
        title: formData.title,
        description: formData.description,
        category_id: formData.category_id,
        priority: formData.priority,
      };

      if (formData.due_date) {
        requestData.due_date = new Date(formData.due_date).toISOString();
      }

      if (formData.assignee_id) {
        requestData.assignee_id = formData.assignee_id;
      }

      const newRequest = await createRequest(requestData, user.id);
      setSuccess(newRequest.ticket_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const validFiles = newFiles.filter((f) => f.size <= 25 * 1024 * 1024);
      setFiles((prev) => [...prev, ...validFiles].slice(0, 5));
    }
  };

  const handleFileRemove = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateAnother = () => {
    setSuccess(null);
    setFormData({
      title: '',
      description: '',
      category_id: '',
      priority: 'medium',
      due_date: '',
      assignee_id: '',
    });
    setFiles([]);
  };

  if (success) {
    return (
      <div className="card" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="card-body text-center" style={{ padding: 'var(--spacing-10)' }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'var(--color-success-100)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto var(--spacing-4)',
            }}
          >
            <CheckCircle size={40} color="var(--color-success-600)" />
          </div>
          <h2 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--spacing-2)' }}>
            Request Created Successfully!
          </h2>
          <p className="text-muted" style={{ marginBottom: 'var(--spacing-6)' }}>
            Your ticket ID is: <strong>{success}</strong>
          </p>
          <div className="flex gap-3" style={{ justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={handleCreateAnother}>
              Create Another
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/my-requests')}
            >
              View My Requests
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Build category tree
  const rootCategories = categories.filter((c) => !c.parent_id);
  const subCategories = categories.filter((c) => c.parent_id);

  return (
    <div className="card" style={{ maxWidth: 800, margin: '0 auto' }}>
      <div className="card-header">
        <h2 className="card-title">Create New Request</h2>
      </div>
      <div className="card-body">
        {error && (
          <div className="login-error mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label form-label-required" htmlFor="title">
              Title
            </label>
            <input
              id="title"
              type="text"
              className={`form-input ${errors.title ? 'error' : ''}`}
              placeholder="Brief summary of your request"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              disabled={loading}
            />
            {errors.title && <p className="form-error">{errors.title}</p>}
            <p className="form-hint">{formData.title.length}/200 characters</p>
          </div>

          <div className="settings-form-row">
            <div className="form-group">
              <label className="form-label form-label-required" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                className={`form-select ${errors.category_id ? 'error' : ''}`}
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                disabled={loading}
              >
                <option value="">Select a category</option>
                {rootCategories.map((cat) => (
                  <optgroup key={cat.id} label={cat.name}>
                    <option value={cat.id}>{cat.name}</option>
                    {subCategories
                      .filter((sub) => sub.parent_id === cat.id)
                      .map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          &nbsp;&nbsp;{sub.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              {errors.category_id && <p className="form-error">{errors.category_id}</p>}
            </div>

            <div className="form-group">
              <label className="form-label form-label-required" htmlFor="priority">
                Priority
              </label>
              <select
                id="priority"
                className="form-select"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                disabled={loading}
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label form-label-required" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              className={`form-textarea ${errors.description ? 'error' : ''}`}
              placeholder="Provide detailed information about your request"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              disabled={loading}
              rows={6}
            />
            {errors.description && <p className="form-error">{errors.description}</p>}
            <p className="form-hint">{formData.description.length}/5000 characters</p>
          </div>

          <div className="settings-form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="due_date">
                Due Date (optional)
              </label>
              <input
                id="due_date"
                type="date"
                className={`form-input ${errors.due_date ? 'error' : ''}`}
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                disabled={loading}
                min={new Date().toISOString().split('T')[0]}
              />
              {errors.due_date && <p className="form-error">{errors.due_date}</p>}
            </div>

            {(user.role === 'agent' || user.role === 'admin') && (
              <div className="form-group">
                <label className="form-label" htmlFor="assignee">
                  Assignee (optional)
                </label>
                <select
                  id="assignee"
                  className="form-select"
                  value={formData.assignee_id}
                  onChange={(e) => setFormData({ ...formData, assignee_id: e.target.value })}
                  disabled={loading}
                >
                  <option value="">Auto-assign</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.first_name} {agent.last_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Attachments (optional)</label>
            <div
              style={{
                border: '2px dashed var(--color-gray-300)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--spacing-6)',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'border-color var(--transition-fast)',
              }}
              onClick={() => document.getElementById('file-input')?.click()}
            >
              <Upload size={32} color="var(--color-gray-400)" />
              <p style={{ marginTop: 'var(--spacing-2)', color: 'var(--color-gray-600)' }}>
                Click to upload files
              </p>
              <p className="form-hint">Max 5 files, 25MB each</p>
              <input
                id="file-input"
                type="file"
                multiple
                style={{ display: 'none' }}
                onChange={handleFileAdd}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.txt,.csv"
              />
            </div>
            {files.length > 0 && (
              <div style={{ marginTop: 'var(--spacing-3)' }}>
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex-between"
                    style={{
                      padding: 'var(--spacing-2)',
                      background: 'var(--color-gray-50)',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    <span style={{ fontSize: 'var(--font-size-sm)' }}>{file.name}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm"
                      onClick={() => handleFileRemove(index)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3" style={{ justifyContent: 'flex-end', marginTop: 'var(--spacing-6)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(-1)}
              disabled={loading}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" style={{ width: 16, height: 16 }} />
                  Creating...
                </>
              ) : (
                'Submit Request'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
