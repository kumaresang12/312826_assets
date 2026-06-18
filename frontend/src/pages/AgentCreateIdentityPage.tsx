import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, create_agent } from '../api-client';
import type { AgentCreateRequest } from '../types';
import { useAgentCreationWizard, AgentCreationWizardState } from '../contexts/AgentCreationWizardContext';

const WIZARD_STEPS = [
  { label: 'Identity', active: true },
  { label: 'Instructions', active: false },
  { label: 'Intelligence', active: false },
  { label: 'Knowledge', active: false },
  { label: 'Test & Preview', active: false },
  { label: 'Publish', active: false }
];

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
  const { state: wizardState, setState: setWizardState } = useAgentCreationWizard();
  const [name, setName] = useState<string>(wizardState.identity?.name || '');
  const [description, setDescription] = useState<string>(wizardState.identity?.description || '');
  const [icon, setIcon] = useState<string | null>(wizardState.identity?.icon || null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value);
  };

  const handleIconSelect = (iconId: string) => {
    setIcon(iconId);
  };

  const handleNext = async () => {
    if (!name.trim()) {
      setError('Agent name is required');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const payload: AgentCreateRequest = {
        name: name.trim(),
        description: description.trim() || null,
        icon: icon || null
      };
      const response = await create_agent(payload);
      setWizardState((prev: AgentCreationWizardState) => ({
        ...prev,
        agentId: response.id,
        identity: { name: name.trim(), description: description.trim(), icon },
        currentStep: 2
      }));
      navigate('/agents/create/instructions');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate('/');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  return (
    <Layout>
      <div className="wizard-page-container">
        <style>{`
          .wizard-page-container {
            display: flex;
            min-height: calc(100vh - var(--topbar-height));
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            position: relative;
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            margin: var(--space-4);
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
          }
          .wizard-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            width: 5%;
            background: linear-gradient(153deg, #46AFB8, #D9A439);
            border-radius: 888px;
          }
          .wizard-progress-text {
            font-size: var(--font-size-xs);
            color: #74777A;
            letter-spacing: -0.1px;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
            margin-top: var(--space-4);
            border-top: 1px solid var(--color-border);
            padding-top: var(--space-4);
          }
          .wizard-step {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .wizard-step-indicator {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            border: 2px solid #46AFB8;
            flex-shrink: 0;
          }
          .wizard-step-indicator.inactive {
            border: 1px solid var(--color-border);
          }
          .wizard-step-label {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.inactive {
            font-weight: var(--font-weight-regular);
            color: #74777A;
          }
          .wizard-main {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: var(--space-4);
            padding-left: 0;
          }
          .wizard-content {
            flex: 1;
            display: flex;
            gap: var(--space-6);
          }
          .wizard-form-area {
            flex: 1;
            max-width: 771px;
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-header-title {
            font-size: var(--font-size-2xl);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            margin-bottom: var(--space-2);
          }
          .wizard-header-subtitle {
            font-size: var(--font-size-md);
            color: #74777A;
            line-height: 100%;
          }
          .wizard-form {
            display: flex;
            flex-direction: column;
            gap: var(--space-6);
          }
          .form-field {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .form-label {
            font-size: var(--font-size-sm);
            color: #74777A;
            letter-spacing: -0.12px;
            display: flex;
            align-items: center;
            gap: var(--space-1);
          }
          .form-label-info {
            width: 15px;
            height: 15px;
          }
          .form-input {
            height: 40px;
            padding: 0 var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-family: var(--font-family-primary);
            color: #1D163D;
            outline: none;
            transition: border-color 0.2s ease;
          }
          .form-input::placeholder {
            color: rgba(116, 119, 122, 0.5);
            letter-spacing: -0.28px;
          }
          .form-input:focus {
            border-color: #46AFB8;
          }
          .form-textarea {
            height: 113px;
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-family: var(--font-family-primary);
            color: #1D163D;
            outline: none;
            resize: none;
            transition: border-color 0.2s ease;
          }
          .form-textarea::placeholder {
            color: rgba(116, 119, 122, 0.5);
            letter-spacing: -0.28px;
          }
          .form-textarea:focus {
            border-color: #46AFB8;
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
            transition: border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .icon-option:hover {
            border-color: #46AFB8;
          }
          .icon-option.selected {
            border-color: #46AFB8;
            box-shadow: 0 0 0 2px rgba(70, 175, 184, 0.2);
          }
          .icon-option img {
            width: 24px;
            height: 24px;
            object-fit: contain;
          }
          .wizard-chat-preview {
            width: 353px;
            min-width: 353px;
          }
          .chat-preview-content {
            font-size: var(--font-size-md);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.15px;
          }
          .chat-preview-actions {
            display: flex;
            align-items: center;
            gap: var(--space-4);
            margin-top: var(--space-6);
          }
          .chat-preview-action {
            display: flex;
            align-items: center;
            gap: var(--space-1);
          }
          .chat-preview-action img {
            width: 16px;
            height: 16px;
          }
          .chat-preview-action span {
            font-size: 11px;
            color: #74777A;
            line-height: 150%;
            letter-spacing: -0.12px;
          }
          .wizard-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-4) var(--space-6);
            background: #FFFEFE;
            border-radius: var(--radius-sm);
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin-top: var(--space-4);
          }
          .btn-previous {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid #46AFB8;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-previous:hover {
            background: #F5F8F8;
          }
          .btn-next {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            padding: var(--space-3) var(--space-4);
            min-width: 120px;
            background: #46AFB8;
            border: none;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #FFFFFF;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-next:hover:not(:disabled) {
            background: #3D9BA3;
          }
          .btn-next:disabled {
            opacity: 0.7;
            cursor: not-allowed;
          }
          .error-banner {
            padding: var(--space-3) var(--space-4);
            background: #FEF2F2;
            border: 1px solid #FCA5A5;
            border-radius: 6px;
            color: #DC2626;
            margin-bottom: var(--space-4);
          }
          .tab-bar {
            display: flex;
            align-items: center;
            border-bottom: 1px solid var(--color-border);
            margin-bottom: var(--space-4);
            position: relative;
          }
          .tab-item {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-3);
            font-size: var(--font-size-sm);
            color: #1D163D;
            cursor: pointer;
            border: none;
            background: none;
            position: relative;
          }
          .tab-item.active::after {
            content: '';
            position: absolute;
            bottom: -1px;
            left: 0;
            right: 0;
            height: 2px;
            background: linear-gradient(90deg, #1D163D, #FFFFFF);
          }
          .tab-close {
            width: 16px;
            height: 16px;
            cursor: pointer;
          }
          .tab-add {
            width: 14px;
            height: 14px;
            margin-left: var(--space-2);
            cursor: pointer;
          }
          .tooltip {
            position: absolute;
            top: 100%;
            left: 104px;
            margin-top: var(--space-1);
            padding: var(--space-2) var(--space-3);
            background: #FFFFFF;
            border: 1px solid #74777A;
            border-radius: 4px;
            box-shadow: 0 4px 10px 0 rgba(0, 0, 0, 0.09);
            z-index: 10;
          }
          .tooltip-text {
            font-size: 11px;
            color: #74777A;
            line-height: 16px;
            letter-spacing: -0.22px;
            max-width: 155px;
          }
        `}</style>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <span className="wizard-sidebar-title">Create Agent</span>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill"></div>
            </div>
            <span className="wizard-progress-text">5% completed</span>
          </div>
          <div className="wizard-steps">
            {WIZARD_STEPS.map((step, idx) => (
              <div key={step.label} className="wizard-step">
                <div className={`wizard-step-indicator ${idx === 0 ? '' : 'inactive'}`}></div>
                <span className={`wizard-step-label ${idx === 0 ? '' : 'inactive'}`}>{step.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="wizard-main">
          <div className="tab-bar">
            <button className="tab-item active">
              <span>Agent creation</span>
              <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Close" className="tab-close" onClick={handleClose} />
            </button>
            <img src={`${BASE}/icons/plus.svg`} alt="Add" className="tab-add" />
          </div>
          <div className="wizard-content">
            <div className="wizard-form-area">
              <div className="wizard-header">
                <h1 className="wizard-header-title">Create Your Agent Identity</h1>
                <p className="wizard-header-subtitle">Start with the basics - what to call this agent and how to identify it across your workspace</p>
              </div>
              {error && (
                <div className="error-banner" role="alert">{error}</div>
              )}
              <div className="wizard-form">
                <div className="form-field">
                  <label className="form-label">Agent Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Research Assistant, Data Analyst..."
                    value={name}
                    onChange={handleNameChange}
                  />
                </div>
                <div className="form-field" style={{ position: 'relative' }}>
                  <label className="form-label">
                    Agent Description
                    <img src={`${BASE}/icons/info-circle.svg`} alt="Info" className="form-label-info" />
                  </label>
                  <textarea
                    className="form-textarea"
                    placeholder="Describe what your agent does..."
                    value={description}
                    onChange={handleDescriptionChange}
                  />
                  <div className="tooltip">
                    <span className="tooltip-text">This helps users understand your agent's purpose</span>
                  </div>
                </div>
                <div className="form-field">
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
              </div>
            </div>
            <div className="wizard-chat-preview">
              <p className="chat-preview-content">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="chat-preview-actions">
                <div className="chat-preview-action">
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" />
                  <span>2s</span>
                </div>
                <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/container-6.svg`} alt="More" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              </div>
            </div>
          </div>
          <div className="wizard-footer">
            <button type="button" className="btn-previous" onClick={handlePrevious}>
              Previous
            </button>
            <button type="button" className="btn-next" onClick={handleNext} disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}