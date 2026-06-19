import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { create_agent, BASE } from '../api-client';
import type { AgentCreateRequest } from '../types';
import './AgentCreateIdentityPage.css';

const ICON_OPTIONS = [
  { id: 'robot', src: `${BASE}/icons/agent-creation-8.svg` },
  { id: 'chat', src: `${BASE}/icons/agent-creation-9.svg` },
  { id: 'heart', src: `${BASE}/icons/agent-creation-10.svg` },
  { id: 'bolt', src: `${BASE}/icons/agent-creation-11.svg` },
  { id: 'chart', src: `${BASE}/icons/agent-creation-12.svg` },
  { id: 'star', src: `${BASE}/icons/rain-cloud.svg` }
];

export default function AgentCreateIdentityPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [icon, setIcon] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (state.identity) {
      setName(state.identity.name || '');
      setDescription(state.identity.description || '');
      setIcon(state.identity.icon || null);
    }
  }, [state.identity]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (errors.name) {
      setErrors(prev => ({ ...prev, name: '' }));
    }
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value);
  };

  const handleIconSelect = (selectedIcon: string) => {
    setIcon(selectedIcon);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = 'Agent name is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const payload: AgentCreateRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        icon: icon || undefined
      };
      const response = await create_agent(payload);
      setState(prev => ({
        ...prev,
        agentId: response.id,
        identity: {
          name: response.name,
          description: response.description || '',
          icon: response.icon || ''
        }
      }));
      navigate('/agents/create/instructions');
    } catch (err) {
      setErrors({ submit: (err as Error).message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  return (
    <Layout>
      <div className="identity-page">
        <div className="identity-bg">
          <div className="identity-ellipse identity-ellipse-1" />
          <div className="identity-ellipse identity-ellipse-2" />
          <div className="identity-ellipse identity-ellipse-3" />
          <div className="identity-ellipse identity-ellipse-4" />
          <div className="identity-ellipse identity-ellipse-5" />
        </div>
        <div className="identity-container">
          <div className="identity-sidebar">
            <div className="identity-sidebar-header">
              <h2 className="identity-sidebar-title">Create Agent</h2>
              <div className="progress-bar">
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: '5%' }} />
                </div>
              </div>
              <span className="progress-text">5% completed</span>
            </div>
            <div className="identity-sidebar-divider" />
            <nav className="wizard-steps-nav">
              <div className="wizard-step-item active">
                <span className="wizard-step-circle active" />
                <span className="wizard-step-label active">Identity</span>
              </div>
              <div className="wizard-step-item">
                <span className="wizard-step-circle" />
                <span className="wizard-step-label">Instructions</span>
              </div>
              <div className="wizard-step-item">
                <span className="wizard-step-circle" />
                <span className="wizard-step-label">Intelligence</span>
              </div>
              <div className="wizard-step-item">
                <span className="wizard-step-circle" />
                <span className="wizard-step-label">Knowledge</span>
              </div>
              <div className="wizard-step-item">
                <span className="wizard-step-circle" />
                <span className="wizard-step-label">Test & Preview</span>
              </div>
              <div className="wizard-step-item">
                <span className="wizard-step-circle" />
                <span className="wizard-step-label">Publish</span>
              </div>
            </nav>
          </div>
          <div className="identity-main">
            <div className="identity-header">
              <h1 className="identity-title">Create Your Agent Identity</h1>
              <p className="identity-subtitle">
                Start with the basics - what to call this agent and how to identify it across your workspace
              </p>
            </div>
            <form className="wizard-form" onSubmit={e => { e.preventDefault(); handleNext(); }}>
              <div className="form-field">
                <label className="form-label">
                  Agent Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  placeholder="e.g., Research Assistant, Data Analyst..."
                  value={name}
                  onChange={handleNameChange}
                  disabled={isSubmitting}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-field">
                <label className="form-label">
                  Agent Description
                  <span className="form-label-tooltip">
                    <img src={`${BASE}/icons/info-circle.svg`} alt="Info" className="info-icon" />
                    <span className="tooltip-content">This helps users understand your agent's purpose</span>
                  </span>
                </label>
                <textarea
                  className="form-textarea"
                  placeholder="Describe what your agent does..."
                  value={description}
                  onChange={handleDescriptionChange}
                  disabled={isSubmitting}
                  rows={4}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Select Agent Icon</label>
                <div className="icon-picker">
                  {ICON_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`icon-option ${icon === opt.id ? 'selected' : ''}`}
                      onClick={() => handleIconSelect(opt.id)}
                      disabled={isSubmitting}
                    >
                      <img src={opt.src} alt={opt.id} className="icon-option-img" />
                    </button>
                  ))}
                </div>
              </div>
              {errors.submit && <div className="form-error submit-error">{errors.submit}</div>}
            </form>
          </div>
        </div>
        <div className="wizard-nav">
          <button type="button" className="btn-secondary" onClick={handlePrevious} disabled={isSubmitting}>
            Previous
          </button>
          <button type="button" className="btn-primary" onClick={handleNext} disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Next'}
          </button>
        </div>
      </div>
    </Layout>
  );
}