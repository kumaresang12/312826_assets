import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_agent, publish_agent } from '../api-client';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import type { AgentResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', completed: true },
  { label: 'Intelligence', completed: true },
  { label: 'Knowledge', completed: true },
  { label: 'Test & Preview', completed: true },
  { label: 'Publish', active: true }
];

export default function AgentCreatePublishPage() {
  const navigate = useNavigate();
  const { state: wizardState, setState: setWizardState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isPublished, setIsPublished] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAgent = async () => {
      if (!wizardState.agentId) return;
      try {
        const response = await get_agent(wizardState.agentId);
        setAgent(response);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    fetchAgent();
  }, [wizardState.agentId]);

  const handlePublish = async () => {
    if (!wizardState.agentId || isPublishing) return;
    setIsPublishing(true);
    setError(null);
    try {
      await publish_agent(wizardState.agentId);
      setIsPublished(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleEditSection = (route: string) => {
    navigate(route);
  };

  const handleCreateAnother = () => {
    setWizardState({
      agentId: null,
      identity: null,
      instructions: null,
      intelligence: null,
      knowledge: null,
      currentStep: 1
    });
    navigate('/agents/create');
  };

  const handlePrevious = () => {
    navigate('/agents/create/preview');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  const handleGoHome = () => {
    navigate('/');
  };

  const agentName = agent?.name || wizardState.identity?.name || 'Research Assistant';
  const agentDescription = agent?.description || wizardState.identity?.description || 'A Research Assistant agent that gathers, analyzes, and synthesizes information ...';
  const instructionTemplate = agent?.instruction_template || wizardState.instructions?.template || 'Custom Template';
  const instructionContent = agent?.instructions || wizardState.instructions?.content || 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...';
  const modelName = agent?.model || wizardState.intelligence?.model || 'GPT-5.4';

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
            letter-spacing: -0.14px;
          }
          .wizard-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            width: 97%;
            background: linear-gradient(153deg, #46AFB8, #D9A439);
            border-radius: 888px;
          }
          .wizard-progress-text {
            font-size: var(--font-size-xs);
            color: #74777A;
            letter-spacing: -0.10px;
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
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .wizard-step-indicator.completed {
            background: #46AFB8;
          }
          .wizard-step-indicator.active {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.inactive {
            border: 1px solid var(--color-border);
            background: transparent;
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
          .review-summary {
            display: flex;
            flex-direction: column;
            gap: var(--space-4);
          }
          .summary-card {
            background: #FFFFFF;
            border-radius: var(--radius-sm);
            padding: var(--space-4);
          }
          .summary-card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: var(--space-3);
            border-bottom: 1px solid var(--color-border);
            margin-bottom: var(--space-3);
          }
          .summary-card-title {
            font-size: var(--font-size-lg);
            font-weight: var(--font-weight-medium);
            color: #1F2937;
            line-height: 24px;
            letter-spacing: -0.31px;
          }
          .edit-btn {
            display: flex;
            align-items: center;
            gap: var(--space-1);
            background: none;
            border: none;
            cursor: pointer;
            padding: 0;
          }
          .edit-btn img {
            width: 14px;
            height: 14px;
          }
          .edit-btn span {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            line-height: 20px;
            letter-spacing: -0.15px;
          }
          .edit-btn:hover span {
            color: #46AFB8;
          }
          .summary-card-content {
            display: flex;
            align-items: flex-start;
            gap: var(--space-4);
          }
          .agent-icon-wrapper {
            width: 40px;
            height: 40px;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            display: flex;
            align-items: center;
            justify-content: center;
            background: #FFFFFF;
            flex-shrink: 0;
          }
          .agent-icon-wrapper img {
            width: 24px;
            height: 24px;
            border-radius: 28px;
            object-fit: cover;
          }
          .agent-info {
            display: flex;
            flex-direction: column;
            gap: 0;
          }
          .agent-name {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            line-height: 24px;
            letter-spacing: -0.31px;
          }
          .agent-description {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-regular);
            color: #74777A;
            line-height: 20px;
            letter-spacing: -0.15px;
          }
          .instructions-content {
            display: flex;
            flex-direction: column;
            gap: var(--space-1);
          }
          .instructions-template {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            line-height: 24px;
            letter-spacing: -0.31px;
          }
          .instructions-text {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-regular);
            color: #74777A;
            line-height: 23px;
            letter-spacing: -0.28px;
          }
          .model-content {
            display: flex;
            flex-direction: column;
            gap: var(--space-1);
          }
          .model-name {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-regular);
            color: #1D163D;
            line-height: 100%;
            letter-spacing: -0.14px;
          }
          .model-description {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-regular);
            color: #74777A;
            line-height: 100%;
            letter-spacing: -0.14px;
          }
          .model-row {
            display: flex;
            align-items: center;
            gap: var(--space-4);
          }
          .recommended-badge {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: 3px var(--space-2);
            background: #FFFFFF;
            border: 1px solid #C3DDED;
            border-radius: 3px;
          }
          .recommended-dot {
            width: 5px;
            height: 5px;
            background: #46AFB8;
            border-radius: 50%;
          }
          .recommended-text {
            font-size: var(--font-size-xs);
            font-weight: var(--font-weight-regular);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.10px;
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
          .chat-preview-content strong {
            font-weight: var(--font-weight-semibold);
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
            padding: var(--space-3) var(--space-6);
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
            border: 1px solid #DFE7E8;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #1D163D;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-previous:hover {
            background: #F5F8F8;
          }
          .btn-publish {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            padding: var(--space-3) var(--space-4);
            min-width: 134px;
            background: #46AFB8;
            border: none;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #FFFFFF;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-publish:hover:not(:disabled) {
            background: #3D9BA3;
          }
          .btn-publish:disabled {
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
          .check-icon {
            width: 10px;
            height: 10px;
          }
          .success-modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
          }
          .success-modal {
            background: #FFFFFF;
            border-radius: var(--radius-lg);
            padding: var(--space-8);
            max-width: 400px;
            width: 90%;
            text-align: center;
          }
          .success-icon {
            width: 64px;
            height: 64px;
            background: linear-gradient(153deg, #46AFB8, #D9A439);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto var(--space-4);
          }
          .success-icon img {
            width: 32px;
            height: 32px;
            filter: brightness(0) invert(1);
          }
          .success-title {
            font-size: var(--font-size-2xl);
            font-weight: var(--font-weight-semibold);
            color: #1D163D;
            margin-bottom: var(--space-2);
          }
          .success-message {
            font-size: var(--font-size-md);
            color: #74777A;
            margin-bottom: var(--space-6);
            line-height: 150%;
          }
          .success-actions {
            display: flex;
            flex-direction: column;
            gap: var(--space-3);
          }
          .btn-go-home {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: var(--space-3) var(--space-4);
            background: #46AFB8;
            border: none;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #FFFFFF;
            cursor: pointer;
            width: 100%;
          }
          .btn-go-home:hover {
            background: #3D9BA3;
          }
          .btn-create-another {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #1D163D;
            cursor: pointer;
            width: 100%;
          }
          .btn-create-another:hover {
            background: #F5F8F8;
          }
        `}</style>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <span className="wizard-sidebar-title">Create Agent</span>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill"></div>
            </div>
            <span className="wizard-progress-text">97% completed</span>
          </div>
          <div className="wizard-steps">
            {WIZARD_STEPS.map((step) => (
              <div key={step.label} className="wizard-step">
                <div className={`wizard-step-indicator ${step.completed ? 'completed' : step.active ? 'active' : 'inactive'}`}>
                  {step.completed && (
                    <img src={`${BASE}/icons/check.svg`} alt="" className="check-icon" />
                  )}
                </div>
                <span className={`wizard-step-label`}>{step.label}</span>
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
                <h1 className="wizard-header-title">Review & Publish</h1>
                <p className="wizard-header-subtitle">Everything looks good? Hit publish to deploy your agent to the workspace.</p>
              </div>
              {error && (
                <div className="error-banner" role="alert">{error}</div>
              )}
              <div className="review-summary">
                <div className="summary-card">
                  <div className="summary-card-header">
                    <span className="summary-card-title">Identity</span>
                    <button className="edit-btn" onClick={() => handleEditSection('/agents/create')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="summary-card-content">
                    <div className="agent-icon-wrapper">
                      <img src={`${BASE}/icons/agent-creation-86.svg`} alt="" />
                    </div>
                    <div className="agent-info">
                      <span className="agent-name">{agentName}</span>
                      <span className="agent-description">{agentDescription}</span>
                    </div>
                  </div>
                </div>
                <div className="summary-card">
                  <div className="summary-card-header">
                    <span className="summary-card-title">Instructions</span>
                    <button className="edit-btn" onClick={() => handleEditSection('/agents/create/instructions')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="instructions-content">
                    <span className="instructions-template">{instructionTemplate}</span>
                    <span className="instructions-text">{instructionContent}</span>
                  </div>
                </div>
                <div className="summary-card">
                  <div className="summary-card-header">
                    <span className="summary-card-title">Intelligence Model</span>
                    <button className="edit-btn" onClick={() => handleEditSection('/agents/create/intelligence')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="model-content">
                    <div className="model-row">
                      <span className="model-name">{modelName}</span>
                      <div className="recommended-badge">
                        <div className="recommended-dot"></div>
                        <span className="recommended-text">Recommended</span>
                      </div>
                    </div>
                    <span className="model-description">Most capable model for complex reasoning</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="wizard-chat-preview">
              <p className="chat-preview-content">
                Your agent has been successfully created and is ready to use.
                <br /><br />
                <strong>Identity:</strong> {agentName}
                <br /><br />
                <strong>Description:</strong> {agentDescription}
                <br /><br />
                <strong>Instructions:</strong> {instructionTemplate}
                <br />
                {instructionContent}
                <br /><br />
                <strong>Intelligence Model:</strong> {modelName} (Recommended) – Most capable model for complex reasoning
                <br /><br />
                <strong>Knowledge & Connectors:</strong> Google Drive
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
            <button type="button" className="btn-publish" onClick={handlePublish} disabled={isPublishing}>
              {isPublishing ? 'Publishing…' : 'Publish Agent'}
            </button>
          </div>
        </div>
        {isPublished && (
          <div className="success-modal-overlay">
            <div className="success-modal">
              <div className="success-icon">
                <img src={`${BASE}/icons/check.svg`} alt="" />
              </div>
              <h2 className="success-title">Agent Published!</h2>
              <p className="success-message">
                Your agent "{agentName}" has been successfully published and is now available in the workspace.
              </p>
              <div className="success-actions">
                <button className="btn-go-home" onClick={handleGoHome}>
                  Go to Dashboard
                </button>
                <button className="btn-create-another" onClick={handleCreateAnother}>
                  Create Another Agent
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}