import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { create_agent, BASE } from '../api-client';
import type { AgentCreateRequest } from '../types';

const ICON_OPTIONS = [
  { id: 'robot', src: `${BASE}/icons/agent-creation-8.svg` },
  { id: 'chat', src: `${BASE}/icons/agent-creation-9.svg` },
  { id: 'heart', src: `${BASE}/icons/agent-creation-10.svg` },
  { id: 'bolt', src: `${BASE}/icons/agent-creation-11.svg` },
  { id: 'chart', src: `${BASE}/icons/agent-creation-12.svg` },
  { id: 'star', src: `${BASE}/icons/rain-cloud.svg` },
];

const WIZARD_STEPS = [
  { key: 'identity', label: 'Identity' },
  { key: 'instructions', label: 'Instructions' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'knowledge', label: 'Knowledge' },
  { key: 'preview', label: 'Test & Preview' },
  { key: 'publish', label: 'Publish' },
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
      setErrors((prev) => ({ ...prev, name: '' }));
    }
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value);
  };

  const handleIconSelect = (iconId: string) => {
    setIcon(iconId);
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
      const requestData: AgentCreateRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        icon: icon || undefined,
      };
      const response = await create_agent(requestData);
      setState((prev) => ({
        ...prev,
        agentId: response.id,
        identity: { name: name.trim(), description: description.trim(), icon },
        currentStep: 2,
      }));
      navigate('/agents/create/instructions');
    } catch (err) {
      setErrors({ submit: (err as Error).message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (window.confirm('Discard agent creation?')) {
      navigate('/');
    }
  };

  const progressPercent = 5;

  return (
    <Layout>
      <style>{`
        .identity-page {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          min-height: calc(100vh - 72px);
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          position: relative;
        }
        .identity-page::before {
          content: '';
          position: absolute;
          top: -356px;
          left: 647px;
          width: 496px;
          height: 496px;
          background: rgba(239, 236, 229, 0.54);
          filter: blur(300px);
          pointer-events: none;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-sidebar-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 100%;
          letter-spacing: -0.14px;
        }
        .progress-container {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .progress-bar-bg {
          width: 166px;
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
        }
        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .progress-text {
          font-size: var(--font-size-xs);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          letter-spacing: -0.1px;
        }
        .wizard-steps-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          padding-top: var(--space-4);
          border-top: 1px solid var(--color-border);
        }
        .wizard-step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 2px solid var(--color-border);
          flex-shrink: 0;
        }
        .step-indicator.active {
          border-color: #46AFB8;
        }
        .step-indicator.completed {
          border-color: #46AFB8;
          background: #46AFB8;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .step-label.active {
          font-weight: var(--font-weight-medium);
          color: #1D163D;
        }
        .wizard-main {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .wizard-header {
          margin-bottom: var(--space-8);
        }
        .wizard-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 100%;
          margin-bottom: var(--space-2);
        }
        .wizard-subtitle {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          line-height: 100%;
        }
        .form-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
          max-width: 771px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .form-label {
          font-size: var(--font-size-sm);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          letter-spacing: -0.12px;
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .required-asterisk {
          color: #74777A;
        }
        .form-input {
          width: 100%;
          height: 40px;
          padding: 0 15px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          background: #FFFFFF;
          font-size: var(--font-size-md);
          font-family: var(--font-family);
          color: #1D163D;
          outline: none;
          transition: border-color 0.2s;
        }
        .form-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
          letter-spacing: -0.28px;
        }
        .form-input:focus {
          border-color: #46AFB8;
        }
        .form-input.error {
          border-color: #E74C3C;
        }
        .form-textarea {
          width: 100%;
          height: 113px;
          padding: 13px 16px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          background: #FFFFFF;
          font-size: var(--font-size-md);
          font-family: var(--font-family);
          color: #1D163D;
          outline: none;
          resize: none;
          transition: border-color 0.2s;
        }
        .form-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
          letter-spacing: -0.28px;
        }
        .form-textarea:focus {
          border-color: #46AFB8;
        }
        .description-label-wrap {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          position: relative;
        }
        .info-icon {
          width: 15px;
          height: 15px;
          cursor: help;
        }
        .error-message {
          font-size: var(--font-size-sm);
          color: #E74C3C;
          margin-top: var(--space-1);
        }
        .icon-grid {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
        }
        .icon-option {
          width: 54px;
          height: 54px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
        }
        .icon-option:hover {
          border-color: #46AFB8;
        }
        .icon-option.selected {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.1);
        }
        .icon-option img {
          width: 24px;
          height: 24px;
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: 240px;
          right: 0;
          height: 73px;
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-4);
          z-index: 100;
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          height: 40px;
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-previous:hover {
          background: rgba(70, 175, 184, 0.1);
        }
        .btn-next {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          min-width: 120px;
          height: 40px;
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .btn-next:hover {
          opacity: 0.9;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .close-tab {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          position: absolute;
          top: var(--space-4);
          right: var(--space-4);
        }
        .tab-label {
          font-size: var(--font-size-sm);
          color: #1D163D;
          letter-spacing: -0.12px;
        }
        .close-btn {
          width: 16px;
          height: 16px;
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .close-btn img {
          width: 7px;
          height: 7px;
        }
        .content-wrapper {
          padding-bottom: 100px;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .chat-hint {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.15px;
        }
        .chat-actions {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .chat-action-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-action-item img {
          width: 16px;
          height: 16px;
        }
        .chat-action-item span {
          font-size: 11px;
          font-weight: var(--font-weight-regular);
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.12px;
        }
      `}</style>
      <div className="identity-page">
        <div className="close-tab">
          <span className="tab-label">Agent creation</span>
          <button className="close-btn" onClick={handleClose} aria-label="Close">
            <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Close" />
          </button>
        </div>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <span className="wizard-sidebar-title">Create Agent</span>
            <div className="progress-container">
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
              </div>
              <span className="progress-text">{progressPercent}% completed</span>
            </div>
          </div>
          <div className="wizard-steps-list">
            {WIZARD_STEPS.map((step, idx) => (
              <div key={step.key} className="wizard-step-item">
                <div
                  className={`step-indicator ${idx === 0 ? 'active' : ''} ${idx < 0 ? 'completed' : ''}`}
                />
                <span className={`step-label ${idx === 0 ? 'active' : ''}`}>{step.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="wizard-main">
          <div className="content-wrapper">
            <div className="wizard-header">
              <h1 className="wizard-title">Create Your Agent Identity</h1>
              <p className="wizard-subtitle">
                Start with the basics - what to call this agent and how to identify it across your workspace
              </p>
            </div>
            <div className="form-section">
              <div className="form-group">
                <label className="form-label">
                  Agent Name <span className="required-asterisk">*</span>
                </label>
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  placeholder="e.g., Research Assistant, Data Analyst..."
                  value={name}
                  onChange={handleNameChange}
                />
                {errors.name && <span className="error-message">{errors.name}</span>}
              </div>
              <div className="form-group">
                <div className="description-label-wrap">
                  <label className="form-label">Agent Description</label>
                  <img src={`${BASE}/icons/info-circle.svg`} alt="Info" className="info-icon" />
                </div>
                <textarea
                  className="form-textarea"
                  placeholder="Describe what your agent does..."
                  value={description}
                  onChange={handleDescriptionChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Select Agent Icon</label>
                <div className="icon-grid">
                  {ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`icon-option ${icon === opt.id ? 'selected' : ''}`}
                      onClick={() => handleIconSelect(opt.id)}
                    >
                      <img src={opt.src} alt={opt.id} />
                    </button>
                  ))}
                </div>
              </div>
              {errors.submit && <span className="error-message">{errors.submit}</span>}
            </div>
          </div>
        </div>
        <div className="chat-panel">
          <p className="chat-hint">
            Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior,
            knowledge, and capabilities to get consistent, goal-driven results
          </p>
          <div className="chat-actions">
            <div className="chat-action-item">
              <img src={`${BASE}/icons/clock.svg`} alt="Time" />
              <span>2s</span>
            </div>
            <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16 }} />
            <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16 }} />
            <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16 }} />
            <img src={`${BASE}/icons/container-6.svg`} alt="More" style={{ width: 16, height: 16 }} />
          </div>
        </div>
        <div className="wizard-footer">
          <button className="btn-previous" onClick={() => navigate('/')}>
            Previous
          </button>
          <button className="btn-next" onClick={handleNext} disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Next'}
          </button>
        </div>
      </div>
    </Layout>
  );
}