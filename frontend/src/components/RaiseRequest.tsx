import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createTicket, getUsers, getSLAConfig } from '../api-client';
import type { User, TicketCategory, TicketPriority, TicketCreate, SLAConfig } from '../types';

const CATEGORIES: TicketCategory[] = [
  'Infrastructure',
  'Network',
  'Software',
  'Hardware',
  'Onboarding',
  'Facilities',
  'Email / Comms',
];

const PRIORITIES: TicketPriority[] = ['critical', 'high', 'medium', 'low'];

const SERVICES = [
  'Web Application',
  'API',
  'Database',
  'Email Server',
  'File Storage',
  'VPN',
  'Other',
];

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [slaConfig, setSlaConfig] = useState<SLAConfig | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<TicketCreate>({
    title: '',
    description: '',
    category: 'Infrastructure',
    priority: 'medium',
    reporter_id: '',
    affected_service: '',
    location: '',
    contact_email: '',
  });

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (formData.priority) {
      loadSLAConfig(formData.priority);
    }
  }, [formData.priority]);

  const loadUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
      if (data.length > 0) {
        const defaultUser = data.find(u => u.name === 'Sarah Lin') || data[0];
        setFormData(prev => ({
          ...prev,
          reporter_id: defaultUser.id,
          contact_email: defaultUser.email,
        }));
      }
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  };

  const loadSLAConfig = async (priority: TicketPriority) => {
    try {
      const config = await getSLAConfig(priority);
      setSlaConfig(config);
    } catch (error) {
      console.error('Failed to load SLA config:', error);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Update contact email when reporter changes
    if (name === 'reporter_id') {
      const user = users.find(u => u.id === value);
      if (user) {
        setFormData(prev => ({ ...prev, contact_email: user.email }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createTicket(formData);
      navigate('/requests');
    } catch (error) {
      console.error('Failed to create ticket:', error);
      alert('Failed to create ticket. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityLabel = (priority: string) => {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  };

  const selectedUser = users.find(u => u.id === formData.reporter_id);
  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <>
      <header className="page-header">
        <div className="breadcrumb">
          <Link to="/requests" className="breadcrumb-item">Requests</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-item active">Raise New Request</span>
        </div>
      </header>

      <div className="page-content">
        <form onSubmit={handleSubmit}>
          <div className="form-card" style={{ maxWidth: 880, margin: '16px auto' }}>
            <div className="form-header">
              <h2 className="form-title">New Service Request</h2>
              <p className="form-subtitle">Fill in the details below. Fields marked * are required.</p>
            </div>

            <div className="form-group">
              <label className="form-label">Request title *</label>
              <input
                type="text"
                name="title"
                className="form-input"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Brief description of the issue"
                maxLength={200}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  name="category"
                  className="form-select"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  name="priority"
                  className="form-select"
                  value={formData.priority}
                  onChange={handleInputChange}
                  required
                >
                  {PRIORITIES.map(p => (
                    <option key={p} value={p}>{getPriorityLabel(p)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea
                name="description"
                className="form-textarea"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Provide detailed information about the issue"
                maxLength={1000}
                required
              />
              <div className="form-char-count">{formData.description.length} / 1000</div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Affected service</label>
                <select
                  name="affected_service"
                  className="form-select"
                  value={formData.affected_service}
                  onChange={handleInputChange}
                >
                  <option value="">Select a service</option>
                  {SERVICES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Location / Department</label>
                <input
                  type="text"
                  name="location"
                  className="form-input"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g., Engineering — Floor 4"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Reported by *</label>
                <div className="form-input" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {selectedUser && (
                    <span className="avatar avatar-sm avatar-primary">
                      {getInitials(selectedUser.name)}
                    </span>
                  )}
                  <select
                    name="reporter_id"
                    style={{ border: 'none', flex: 1, outline: 'none', background: 'transparent', fontSize: 'inherit' }}
                    value={formData.reporter_id}
                    onChange={handleInputChange}
                    required
                  >
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Contact email</label>
                <input
                  type="email"
                  name="contact_email"
                  className="form-input"
                  value={formData.contact_email}
                  onChange={handleInputChange}
                  placeholder="email@company.com"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Attachments <span style={{ color: '#9CA3AF' }}>(optional)</span></label>
              <div className="file-upload">
                <div className="file-upload-text">📎 Drop files here or click to upload</div>
                <div className="file-upload-hint">PNG, JPG, PDF up to 10MB</div>
              </div>
            </div>

            {slaConfig && (
              <div className="form-info">
                ℹ {getPriorityLabel(formData.priority)} priority — SLA target: {slaConfig.response_hours} hours response, {slaConfig.resolution_hours} hours resolution
              </div>
            )}

            <div className="form-actions">
              <Link to="/requests" className="btn btn-secondary btn-lg">Cancel</Link>
              <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                {loading ? 'Submitting...' : 'Submit request →'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
