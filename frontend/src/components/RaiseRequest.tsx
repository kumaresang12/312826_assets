import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, X, AlertCircle, Clock } from 'lucide-react';
import type { Category, Priority, User, TicketCreate } from '../types';
import { getCategories, getPriorities, getUsers, createTicket } from '../api-client';

interface FormData {
  title: string;
  category_id: string;
  priority_id: string;
  description: string;
  reporter_id: string;
  affected_service: string;
  location: string;
  contact_email: string;
}

const MAX_DESCRIPTION_LENGTH = 1000;

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [priorities, setPriorities] = useState<Priority[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  const [formData, setFormData] = useState<FormData>({
    title: '',
    category_id: '',
    priority_id: '',
    description: '',
    reporter_id: '',
    affected_service: '',
    location: '',
    contact_email: '',
  });

  const [attachments, setAttachments] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [categoriesData, prioritiesData, usersData] = await Promise.all([
          getCategories(),
          getPriorities(),
          getUsers(),
        ]);
        setCategories(categoriesData);
        setPriorities(prioritiesData);
        setUsers(usersData);
        
        // Set default reporter to first user
        if (usersData.length > 0) {
          setFormData(prev => ({ ...prev, reporter_id: usersData[0].id }));
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const selectedPriority = priorities.find(p => p.id === formData.priority_id);
  const selectedReporter = users.find(u => u.id === formData.reporter_id);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error when user types
    if (errors[name as keyof FormData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }

  function validateForm(): boolean {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
    }
    if (!formData.priority_id) {
      newErrors.priority_id = 'Priority is required';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }
    if (!formData.reporter_id) {
      newErrors.reporter_id = 'Reporter is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const ticketData: TicketCreate = {
        title: formData.title,
        description: formData.description,
        reporter_id: formData.reporter_id,
        category_id: formData.category_id,
        priority_id: formData.priority_id,
        affected_service: formData.affected_service || undefined,
        location: formData.location || undefined,
        contact_email: formData.contact_email || undefined,
      };

      const ticket = await createTicket(ticketData);
      navigate(`/requests/${ticket.id}`);
    } catch (error) {
      console.error('Failed to create ticket:', error);
      alert('Failed to create ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleDrag(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  }

  function handleFiles(files: FileList) {
    const validTypes = ['image/png', 'image/jpeg', 'application/pdf'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    const validFiles = Array.from(files).filter(file => {
      if (!validTypes.includes(file.type)) {
        alert(`Invalid file type: ${file.name}. Only PNG, JPG, and PDF are allowed.`);
        return false;
      }
      if (file.size > maxSize) {
        alert(`File too large: ${file.name}. Maximum size is 10MB.`);
        return false;
      }
      return true;
    });

    setAttachments(prev => [...prev, ...validFiles]);
  }

  function removeAttachment(index: number) {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  }

  function getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span className="breadcrumb-separator">/</span>
            <Link to="/requests">Requests</Link>
            <span className="breadcrumb-separator">/</span>
            <span>New Request</span>
          </div>
          <h1 className="page-title">Raise a Request</h1>
        </div>
      </div>

      <div className="page-content">
        <form onSubmit={handleSubmit}>
          <div className="two-column-layout">
            {/* Main Form */}
            <div className="main-column">
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">Request Details</h2>
                </div>
                <div className="card-body">
                  {/* Title */}
                  <div className="form-group">
                    <label className="form-label form-label-required">Request Title</label>
                    <input
                      type="text"
                      name="title"
                      className="form-input"
                      placeholder="Brief summary of your issue"
                      value={formData.title}
                      onChange={handleChange}
                    />
                    {errors.title && <div className="form-error">{errors.title}</div>}
                  </div>

                  {/* Category & Priority */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                    <div className="form-group">
                      <label className="form-label form-label-required">Category</label>
                      <select
                        name="category_id"
                        className="form-select"
                        value={formData.category_id}
                        onChange={handleChange}
                      >
                        <option value="">Select category</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      {errors.category_id && <div className="form-error">{errors.category_id}</div>}
                    </div>

                    <div className="form-group">
                      <label className="form-label form-label-required">Priority</label>
                      <select
                        name="priority_id"
                        className="form-select"
                        value={formData.priority_id}
                        onChange={handleChange}
                      >
                        <option value="">Select priority</option>
                        {priorities.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      {errors.priority_id && <div className="form-error">{errors.priority_id}</div>}
                    </div>
                  </div>

                  {/* Description */}
                  <div className="form-group">
                    <label className="form-label form-label-required">Description</label>
                    <textarea
                      name="description"
                      className="form-textarea"
                      placeholder="Provide details about your issue or request..."
                      value={formData.description}
                      onChange={handleChange}
                      maxLength={MAX_DESCRIPTION_LENGTH}
                      rows={6}
                    />
                    <div className="char-counter">
                      {formData.description.length} / {MAX_DESCRIPTION_LENGTH}
                    </div>
                    {errors.description && <div className="form-error">{errors.description}</div>}
                  </div>

                  {/* Reporter */}
                  <div className="form-group">
                    <label className="form-label form-label-required">Reported by</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      {selectedReporter && (
                        <div className="user-avatar" style={{ width: '36px', height: '36px' }}>
                          {getInitials(selectedReporter.name)}
                        </div>
                      )}
                      <select
                        name="reporter_id"
                        className="form-select"
                        value={formData.reporter_id}
                        onChange={handleChange}
                        style={{ flex: 1 }}
                      >
                        <option value="">Select reporter</option>
                        {users.map(u => (
                          <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                      </select>
                    </div>
                    {errors.reporter_id && <div className="form-error">{errors.reporter_id}</div>}
                  </div>

                  {/* Optional Fields */}
                  <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
                    <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                      Additional Information (Optional)
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                      <div className="form-group">
                        <label className="form-label">Affected Service</label>
                        <input
                          type="text"
                          name="affected_service"
                          className="form-input"
                          placeholder="e.g., Email, VPN, etc."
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
                          placeholder="e.g., Floor 3, Finance"
                          value={formData.location}
                          onChange={handleChange}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Contact Email</label>
                      <input
                        type="email"
                        name="contact_email"
                        className="form-input"
                        placeholder="Your email address"
                        value={formData.contact_email}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  {/* Attachments */}
                  <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
                    <label className="form-label">Attachments</label>
                    <div
                      className={`file-upload-zone ${dragActive ? 'dragging' : ''}`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                      onClick={() => document.getElementById('file-input')?.click()}
                    >
                      <Upload className="file-upload-icon" />
                      <div className="file-upload-text">
                        <strong>Click to upload</strong> or drag and drop
                      </div>
                      <div className="file-upload-hint">PNG, JPG, PDF up to 10MB</div>
                    </div>
                    <input
                      id="file-input"
                      type="file"
                      accept=".png,.jpg,.jpeg,.pdf"
                      multiple
                      onChange={handleFileInput}
                      style={{ display: 'none' }}
                    />

                    {/* Attachment List */}
                    {attachments.length > 0 && (
                      <div style={{ marginTop: 'var(--space-3)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                        {attachments.map((file, index) => (
                          <div key={index} style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: 'var(--space-2) var(--space-3)',
                            backgroundColor: 'var(--color-gray-50)',
                            borderRadius: 'var(--radius-md)',
                          }}>
                            <span style={{ fontSize: 'var(--font-size-sm)' }}>{file.name}</span>
                            <button
                              type="button"
                              onClick={() => removeAttachment(index)}
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: 'var(--space-1)',
                                color: 'var(--color-gray-500)',
                                cursor: 'pointer',
                              }}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Side Column */}
            <div className="side-column">
              {/* SLA Info */}
              {selectedPriority && (
                <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
                  <div className="card-header">
                    <h3 className="card-title">SLA Information</h3>
                  </div>
                  <div className="card-body">
                    <div className="alert alert-info" style={{ marginBottom: 'var(--space-4)' }}>
                      <AlertCircle className="alert-icon" />
                      <div className="alert-content">
                        <div className="alert-title">{selectedPriority.name} priority</div>
                        <div className="alert-message">
                          SLA target: {selectedPriority.response_hours}h response, {selectedPriority.resolution_hours}h resolution
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                          <Clock size={16} />
                          Response time
                        </span>
                        <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>
                          {selectedPriority.response_hours} hours
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                          <Clock size={16} />
                          Resolution time
                        </span>
                        <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>
                          {selectedPriority.resolution_hours} hours
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="card">
                <div className="card-body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    <button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      disabled={submitting}
                      style={{ width: '100%' }}
                    >
                      {submitting ? 'Submitting...' : 'Submit request →'}
                    </button>
                    <Link
                      to="/requests"
                      className="btn btn-secondary"
                      style={{ width: '100%', textAlign: 'center' }}
                    >
                      Cancel
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
