import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  X,
  FileText,
  CheckCircle,
  ChevronDown,
} from 'lucide-react';
import type { User, Category, ServiceRequestCreate, RequestPriority } from '../types';
import { getCategories, createRequest, getUsers } from '../api-client';

interface NewRequestProps {
  user: User;
}

interface FormErrors {
  title?: string;
  category?: string;
  subCategory?: string;
  priority?: string;
  description?: string;
  dueDate?: string;
}

interface UploadedFile {
  id: string;
  name: string;
  size: number;
}

const CATEGORY_SUBCATEGORIES: Record<string, string[]> = {
  'IT Support': ['Hardware Issue', 'Software Installation', 'Network/Connectivity', 'Email/Communication', 'Other IT'],
  'HR Services': ['Payroll Inquiry', 'Benefits Question', 'Time Off Request', 'Policy Question', 'Other HR'],
  'Facilities': ['Maintenance Request', 'Room Booking', 'Access/Security', 'Supplies Request', 'Other Facilities'],
  'General': ['General Inquiry', 'Feedback/Suggestion'],
};

const PRIORITY_OPTIONS: { value: RequestPriority; label: string; sla: string }[] = [
  { value: 'critical', label: 'Critical', sla: 'Response: 1h, Resolution: 4h' },
  { value: 'high', label: 'High', sla: 'Response: 4h, Resolution: 24h' },
  { value: 'medium', label: 'Medium', sla: 'Response: 8h, Resolution: 48h' },
  { value: 'low', label: 'Low', sla: 'Response: 24h, Resolution: 72h' },
];

export default function NewRequest({ user }: NewRequestProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdRequestId, setCreatedRequestId] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    subCategory: '',
    priority: 'medium' as RequestPriority,
    description: '',
    dueDate: '',
    assigneeId: '',
  });

  const canAssign = user.role === 'agent' || user.role === 'admin';

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [cats, usersData] = await Promise.all([
          getCategories(),
          canAssign ? getUsers('agent') : Promise.resolve([]),
        ]);
        setCategories(cats);
        setAgents(usersData);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [canAssign]);

  const getSubCategories = () => {
    if (!formData.category) return [];
    return CATEGORY_SUBCATEGORIES[formData.category] || [];
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title || formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
    } else if (formData.title.length > 100) {
      newErrors.title = 'Title must be less than 100 characters';
    }

    if (!formData.category) {
      newErrors.category = 'Please select a category';
    }

    if (!formData.subCategory) {
      newErrors.subCategory = 'Please select a sub-category';
    }

    if (!formData.priority) {
      newErrors.priority = 'Please select a priority';
    }

    if (!formData.description || formData.description.length < 20) {
      newErrors.description = 'Description must be at least 20 characters';
    } else if (formData.description.length > 2000) {
      newErrors.description = 'Description must be less than 2000 characters';
    }

    if (formData.dueDate) {
      const dueDate = new Date(formData.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (dueDate < today) {
        newErrors.dueDate = 'Due date must be in the future';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const requestData: ServiceRequestCreate = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        sub_category: formData.subCategory,
        priority: formData.priority,
        due_date: formData.dueDate || null,
        assignee_id: formData.assigneeId || null,
      };

      const created = await createRequest(requestData);
      setCreatedRequestId(created.id);
      setIsSuccess(true);
    } catch (error) {
      console.error('Failed to create request:', error);
      setErrors({ title: 'Failed to create request. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      // Reset sub-category when category changes
      if (field === 'category') {
        updated.subCategory = '';
      }
      return updated;
    });
    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    handleFiles(files);
  };

  const handleFiles = (files: File[]) => {
    const validExtensions = ['pdf', 'doc', 'docx', 'jpg', 'png', 'xlsx'];
    const maxSize = 10 * 1024 * 1024; // 10MB
    const maxFiles = 5;

    const newFiles: UploadedFile[] = [];
    
    for (const file of files) {
      if (uploadedFiles.length + newFiles.length >= maxFiles) break;
      
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ext || !validExtensions.includes(ext)) continue;
      if (file.size > maxSize) continue;

      newFiles.push({
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: file.size,
      });
    }

    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const resetForm = () => {
    setFormData({
      title: '',
      category: '',
      subCategory: '',
      priority: 'medium',
      description: '',
      dueDate: '',
      assigneeId: '',
    });
    setUploadedFiles([]);
    setErrors({});
    setIsSuccess(false);
    setCreatedRequestId(null);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (isSuccess && createdRequestId) {
    return (
      <div className="card" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="success-state">
          <div className="success-icon">
            <CheckCircle size={40} />
          </div>
          <h2 className="success-title">Request Submitted Successfully!</h2>
          <p className="success-message">Your ticket ID is:</p>
          <p className="success-ticket-id">{createdRequestId}</p>
          <div className="success-actions">
            <Link to={`/requests/${createdRequestId}`} className="btn btn-primary">
              View Request
            </Link>
            <button className="btn btn-secondary" onClick={resetForm}>
              Create Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">New Service Request</h1>
      </div>

      <div className="card" style={{ maxWidth: 800 }}>
        <form onSubmit={handleSubmit}>
          {/* Title */}
          <div className="form-group">
            <label htmlFor="title" className="form-label required">
              Title
            </label>
            <input
              type="text"
              id="title"
              className={`form-input ${errors.title ? 'error' : ''}`}
              placeholder="Brief description of your request"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              disabled={isSubmitting}
            />
            {errors.title && <div className="form-error">{errors.title}</div>}
          </div>

          {/* Category & Sub-category */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label htmlFor="category" className="form-label required">
                Category
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  id="category"
                  className={`form-select ${errors.category ? 'error' : ''}`}
                  value={formData.category}
                  onChange={(e) => handleChange('category', e.target.value)}
                  disabled={isSubmitting}
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-gray-400)',
                    pointerEvents: 'none',
                  }}
                />
              </div>
              {errors.category && <div className="form-error">{errors.category}</div>}
            </div>

            <div className="form-group">
              <label htmlFor="subCategory" className="form-label required">
                Sub-category
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  id="subCategory"
                  className={`form-select ${errors.subCategory ? 'error' : ''}`}
                  value={formData.subCategory}
                  onChange={(e) => handleChange('subCategory', e.target.value)}
                  disabled={isSubmitting || !formData.category}
                >
                  <option value="">Select a sub-category</option>
                  {getSubCategories().map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-gray-400)',
                    pointerEvents: 'none',
                  }}
                />
              </div>
              {errors.subCategory && <div className="form-error">{errors.subCategory}</div>}
            </div>
          </div>

          {/* Priority & Due Date */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label htmlFor="priority" className="form-label required">
                Priority
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  id="priority"
                  className={`form-select ${errors.priority ? 'error' : ''}`}
                  value={formData.priority}
                  onChange={(e) => handleChange('priority', e.target.value)}
                  disabled={isSubmitting}
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} - {opt.sla}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-gray-400)',
                    pointerEvents: 'none',
                  }}
                />
              </div>
              {errors.priority && <div className="form-error">{errors.priority}</div>}
            </div>

            <div className="form-group">
              <label htmlFor="dueDate" className="form-label">
                Due Date
              </label>
              <input
                type="date"
                id="dueDate"
                className={`form-input ${errors.dueDate ? 'error' : ''}`}
                value={formData.dueDate}
                onChange={(e) => handleChange('dueDate', e.target.value)}
                disabled={isSubmitting}
                min={new Date().toISOString().split('T')[0]}
              />
              {errors.dueDate && <div className="form-error">{errors.dueDate}</div>}
            </div>
          </div>

          {/* Assignee (Agent/Admin only) */}
          {canAssign && (
            <div className="form-group">
              <label htmlFor="assignee" className="form-label">
                Assign To
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  id="assignee"
                  className="form-select"
                  value={formData.assigneeId}
                  onChange={(e) => handleChange('assigneeId', e.target.value)}
                  disabled={isSubmitting}
                >
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-gray-400)',
                    pointerEvents: 'none',
                  }}
                />
              </div>
            </div>
          )}

          {/* Description */}
          <div className="form-group">
            <label htmlFor="description" className="form-label required">
              Description
            </label>
            <textarea
              id="description"
              className={`form-textarea ${errors.description ? 'error' : ''}`}
              placeholder="Please provide detailed information about your request..."
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              disabled={isSubmitting}
            />
            <div className="form-hint">
              {formData.description.length}/2000 characters
            </div>
            {errors.description && <div className="form-error">{errors.description}</div>}
          </div>

          {/* File Attachments */}
          <div className="form-group">
            <label className="form-label">Attachments</label>
            <div
              className={`file-upload-zone ${isDragging ? 'dragging' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={48} className="file-upload-icon" />
              <p className="file-upload-text">
                <strong>Click to upload</strong> or drag and drop
              </p>
              <p className="file-upload-hint">
                PDF, DOC, DOCX, JPG, PNG, XLSX (max 10MB each, up to 5 files)
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.jpg,.png,.xlsx"
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />

            {uploadedFiles.length > 0 && (
              <div className="uploaded-files">
                {uploadedFiles.map((file) => (
                  <div key={file.id} className="uploaded-file">
                    <FileText size={20} style={{ color: 'var(--color-primary-600)' }} />
                    <div className="uploaded-file-info">
                      <div className="uploaded-file-name">{file.name}</div>
                      <div className="uploaded-file-size">{formatFileSize(file.size)}</div>
                    </div>
                    <button
                      type="button"
                      className="uploaded-file-remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(file.id);
                      }}
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
            <Link to="/requests" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <div className="spinner" />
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
  );
}
