import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { publish_agent, BASE } from '../api-client';

const WIZARD_STEPS = [
  { key: 'identity', label: 'Identity', route: '/agents/create' },
  { key: 'instructions', label: 'Instructions', route: '/agents/create/instructions' },
  { key: 'intelligence', label: 'Intelligence', route: '/agents/create/intelligence' },
  { key: 'knowledge', label: 'Knowledge', route: '/agents/create/knowledge' },
  { key: 'preview', label: 'Test & Preview', route: '/agents/create/preview' },
  { key: 'publish', label: 'Publish', route: '/agents/create/publish' },
];

export default function AgentCreatePublishPage() {
  const navigate = useNavigate();
  const { state } = useAgentCreationWizard();
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isPublished, setIsPublished] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const handleEditSection = (route: string) => {
    navigate(route);
  };

  const handlePublish = async () => {
    if (!state.draftAgentId) {
      setPublishError('No agent draft found. Please complete the previous steps.');
      return;
    }
    setIsPublishing(true);
    setPublishError(null);
    try {
      await publish_agent(state.draftAgentId);
      setIsPublished(true);
    } catch (e) {
      setPublishError((e as Error).message);
    } finally {
      setIsPublishing(false);
    }
  };

  const completedSteps = [
    !!state.identity,
    !!state.instructions,
    !!state.intelligence,
    !!state.knowledge,
    true,
    false,
  ];
  const completedCount = completedSteps.filter(Boolean).length;
  const progressPercent = Math.round((completedCount / WIZARD_STEPS.length) * 100);

  if (isPublished) {
    return (
      <Layout>
        <div className="wizard-layout">
          <aside className="wizard-sidebar">
            <div className="wizard-sidebar-header">
              <h2 className="wizard-title">Create Agent</h2>
              <span className="wizard-progress-text">100% completed</span>
            </div>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill" style={{ width: '100%' }} />
            </div>
            <nav className="wizard-steps">
              {WIZARD_STEPS.map((step, idx) => (
                <div key={step.key} className="wizard-step completed">
                  <div className="wizard-step-indicator completed">
                    <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="wizard-step-label">{step.label}</span>
                </div>
              ))}
            </nav>
          </aside>
          <main className="review-content">
            <div className="publish-success">
              <div className="publish-success-icon">
                <img src={`${BASE}/icons/check.svg`} alt="success" style={{ width: 48, height: 48 }} />
              </div>
              <h1 className="publish-success-title">Agent Published Successfully!</h1>
              <p className="publish-success-text">
                Your agent "{state.identity?.name || 'Agent'}" is now live and available in the workspace.
              </p>
              <button className="publish-success-btn" onClick={() => navigate('/marketplace')}>
                Go to Marketplace
              </button>
            </div>
          </main>
          <aside className="chat-panel">
            <div className="chat-panel-header">
              <span className="chat-panel-title">Chat</span>
              <div className="chat-panel-icons">
                <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="history" style={{ width: 18, height: 18 }} />
                <img src={`${BASE}/icons/agent-creation-90.svg`} alt="expand" style={{ width: 11, height: 11 }} />
              </div>
            </div>
            <div className="chat-panel-body">
              <p className="chat-panel-message">
                Your agent has been successfully created and is ready to use.
              </p>
            </div>
            <div className="chat-panel-input-wrapper">
              <input type="text" placeholder="Type here" className="chat-panel-input" />
              <div className="chat-panel-input-actions">
                <div className="chat-panel-dropdowns">
                  <div className="chat-panel-dropdown">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="chat-panel-dropdown">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                </div>
                <div className="chat-panel-action-btns">
                  <button className="chat-panel-action-btn">
                    <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="chat-panel-action-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="chat-panel-action-btn">
                    <img src={`${BASE}/icons/arrow-3-8.svg`} alt="send" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <style>{`
        .wizard-layout {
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
          border-radius: 8px;
          margin: var(--space-4);
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-title {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          letter-spacing: -0.14px;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.1px;
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .wizard-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          padding-top: var(--space-4);
          border-top: 1px solid var(--color-border);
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
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .wizard-step-indicator.completed {
          background: #46AFB8;
          border-color: #46AFB8;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .review-content {
          flex: 1;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
          max-width: 800px;
        }
        .review-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .review-title {
          font-size: 18px;
          font-weight: 500;
          color: #1D163D;
          line-height: 100%;
        }
        .review-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 100%;
        }
        .summary-cards {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .summary-card {
          background: #FFFFFF;
          border-radius: 8px;
          padding: var(--space-3) var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }
        .summary-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: var(--space-3);
          border-bottom: 1px solid var(--color-border);
        }
        .summary-card-title {
          font-size: 16px;
          font-weight: 500;
          color: #1F2937;
          line-height: 24px;
          letter-spacing: -0.31px;
        }
        .summary-card-edit {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
        }
        .summary-card-edit-text {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 20px;
          letter-spacing: -0.15px;
        }
        .summary-card-body {
          display: flex;
          align-items: flex-start;
          gap: var(--space-4);
        }
        .summary-card-icon {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }
        .summary-card-icon img {
          width: 24px;
          height: 24px;
          border-radius: 28px;
        }
        .summary-card-info {
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .summary-card-name {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 24px;
          letter-spacing: -0.31px;
        }
        .summary-card-desc {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 20px;
          letter-spacing: -0.15px;
        }
        .summary-card-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .summary-card-label {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 24px;
          letter-spacing: -0.31px;
        }
        .summary-card-value {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 23px;
          letter-spacing: -0.28px;
        }
        .model-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .model-info {
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .model-name {
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 100%;
          letter-spacing: -0.14px;
        }
        .model-desc {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 100%;
          letter-spacing: -0.14px;
          margin-top: var(--space-1);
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
          border-radius: 50%;
          background: #46AFB8;
        }
        .recommended-text {
          font-size: 10px;
          font-weight: 400;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.1px;
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: auto;
          position: sticky;
          bottom: 0;
        }
        .wizard-btn-prev {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          cursor: pointer;
          transition: background 0.15s;
        }
        .wizard-btn-prev:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .wizard-btn-publish {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #FFFFFF;
          cursor: pointer;
          transition: background 0.15s;
          min-width: 134px;
        }
        .wizard-btn-publish:hover:not(:disabled) {
          background: #3a9da5;
        }
        .wizard-btn-publish:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .error-banner {
          background: #FEE2E2;
          border: 1px solid #F87171;
          border-radius: 8px;
          padding: var(--space-3) var(--space-4);
          color: #B91C1C;
          font-size: 14px;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border-left: 1px solid var(--color-border);
          display: flex;
          flex-direction: column;
        }
        .chat-panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
        }
        .chat-panel-title {
          font-size: 12px;
          font-weight: 400;
          color: #1D163D;
          line-height: 20px;
          letter-spacing: -0.12px;
        }
        .chat-panel-icons {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .chat-panel-body {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-message {
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.15px;
        }
        .chat-panel-message strong {
          font-weight: 600;
        }
        .chat-panel-input-wrapper {
          padding: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-3);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .chat-panel-input {
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 20px;
          letter-spacing: -0.35px;
        }
        .chat-panel-input::placeholder {
          color: #74777A;
        }
        .chat-panel-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .chat-panel-dropdowns {
          display: flex;
          gap: var(--space-2);
        }
        .chat-panel-dropdown {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: var(--space-1) var(--space-3);
          background: #F5F8F8;
          border-radius: 8px;
          cursor: pointer;
        }
        .chat-panel-dropdown span {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 21px;
          letter-spacing: -0.28px;
        }
        .chat-panel-action-btns {
          display: flex;
          gap: var(--space-2);
        }
        .chat-panel-action-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .chat-feedback {
          display: flex;
          align-items: center;
          gap: var(--space-4);
          padding: var(--space-3) 0;
        }
        .chat-feedback-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-feedback-item span {
          font-size: 11px;
          font-weight: 400;
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.12px;
        }
        .publish-success {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: var(--space-16);
          gap: var(--space-4);
        }
        .publish-success-icon {
          width: 96px;
          height: 96px;
          border-radius: 50%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .publish-success-title {
          font-size: 24px;
          font-weight: 500;
          color: #1D163D;
        }
        .publish-success-text {
          font-size: 16px;
          color: #74777A;
          max-width: 400px;
        }
        .publish-success-btn {
          margin-top: var(--space-4);
          padding: var(--space-3) var(--space-6);
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          color: #FFFFFF;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
        }
      `}</style>
      <div className="wizard-layout">
        <aside className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <h2 className="wizard-title">Create Agent</h2>
            <span className="wizard-progress-text">{progressPercent}% completed</span>
          </div>
          <div className="wizard-progress-bar">
            <div className="wizard-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <nav className="wizard-steps">
            {WIZARD_STEPS.map((step, idx) => {
              const isCompleted = completedSteps[idx];
              const isCurrent = idx === 5;
              return (
                <div key={step.key} className={`wizard-step${isCompleted ? ' completed' : ''}`}>
                  <div className={`wizard-step-indicator${isCompleted ? ' completed' : ''}`}>
                    {isCompleted && (
                      <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 7, height: 5 }} />
                    )}
                  </div>
                  <span className="wizard-step-label">{step.label}</span>
                </div>
              );
            })}
          </nav>
        </aside>
        <main className="review-content">
          <div className="review-header">
            <h1 className="review-title">Review & Publish</h1>
            <p className="review-subtitle">Everything looks good? Hit publish to deploy your agent to the workspace.</p>
          </div>
          {publishError && <div className="error-banner">{publishError}</div>}
          <div className="summary-cards">
            <div className="summary-card">
              <div className="summary-card-header">
                <span className="summary-card-title">Identity</span>
                <button className="summary-card-edit" onClick={() => handleEditSection('/agents/create')}>
                  <img src={`${BASE}/icons/button-30.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                  <span className="summary-card-edit-text">Edit</span>
                </button>
              </div>
              <div className="summary-card-body">
                <div className="summary-card-icon">
                  {state.identity?.icon ? (
                    <img src={state.identity.icon} alt="agent" />
                  ) : (
                    <div style={{ width: 24, height: 24, background: '#DFE7E8', borderRadius: 28 }} />
                  )}
                </div>
                <div className="summary-card-info">
                  <span className="summary-card-name">{state.identity?.name || 'Research Assistant'}</span>
                  <span className="summary-card-desc">
                    {state.identity?.description
                      ? state.identity.description.length > 70
                        ? state.identity.description.slice(0, 70) + '...'
                        : state.identity.description
                      : 'A Research Assistant agent that gathers, analyzes, and synthesizes information ...'}
                  </span>
                </div>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-card-header">
                <span className="summary-card-title">Instructions</span>
                <button className="summary-card-edit" onClick={() => handleEditSection('/agents/create/instructions')}>
                  <img src={`${BASE}/icons/button-30.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                  <span className="summary-card-edit-text">Edit</span>
                </button>
              </div>
              <div className="summary-card-content">
                <span className="summary-card-label">{state.instructions?.template || 'Custom Template'}</span>
                <span className="summary-card-value">
                  {state.instructions?.content
                    ? state.instructions.content.length > 100
                      ? state.instructions.content.slice(0, 100) + '...'
                      : state.instructions.content
                    : 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...'}
                </span>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-card-header">
                <span className="summary-card-title">Intelligence Model</span>
                <button className="summary-card-edit" onClick={() => handleEditSection('/agents/create/intelligence')}>
                  <img src={`${BASE}/icons/button-30.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                  <span className="summary-card-edit-text">Edit</span>
                </button>
              </div>
              <div className="model-row">
                <div className="model-info">
                  <span className="model-name">{state.intelligence?.model || 'GPT-5.4'}</span>
                  <span className="model-desc">Most capable model for complex reasoning</span>
                </div>
                {(state.intelligence?.model === 'GPT-5.4' || !state.intelligence?.model) && (
                  <div className="recommended-badge">
                    <div className="recommended-dot" />
                    <span className="recommended-text">Recommended</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="wizard-footer">
            <button className="wizard-btn-prev" onClick={() => navigate('/agents/create/preview')}>
              Previous
            </button>
            <button
              className="wizard-btn-publish"
              onClick={handlePublish}
              disabled={isPublishing}
            >
              {isPublishing ? 'Publishing...' : 'Publish Agent'}
            </button>
          </div>
        </main>
        <aside className="chat-panel">
          <div className="chat-panel-header">
            <span className="chat-panel-title">Chat</span>
            <div className="chat-panel-icons">
              <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="history" style={{ width: 18, height: 18 }} />
              <img src={`${BASE}/icons/agent-creation-90.svg`} alt="expand" style={{ width: 11, height: 11 }} />
            </div>
          </div>
          <div className="chat-panel-body">
            <p className="chat-panel-message">
              Your agent has been successfully created and is ready to use.
              <br /><br />
              <strong>Identity:</strong> {state.identity?.name || 'Research Assistant'}
              <br /><br />
              <strong>Description:</strong> {state.identity?.description || 'A Research Assistant agent that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights'}
              <br /><br />
              <strong>Instructions:</strong> {state.instructions?.template || 'Custom Template'}
              <br />
              {state.instructions?.content || 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights'}
              <br /><br />
              <strong>Intelligence Model:</strong> {state.intelligence?.model || 'GPT-5.4'} (Recommended) – Most capable model for complex reasoning
              <br /><br />
              <strong>Knowledge & Connectors:</strong> {state.knowledge?.files?.length ? `${state.knowledge.files.length} files` : 'Google Drive'}
            </p>
            <div className="chat-feedback">
              <div className="chat-feedback-item">
                <img src={`${BASE}/icons/clock.svg`} alt="time" style={{ width: 16, height: 16 }} />
                <span>2s</span>
              </div>
              <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-up.svg`} alt="thumbs up" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-down.svg`} alt="thumbs down" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/container-6.svg`} alt="more" style={{ width: 16, height: 16, cursor: 'pointer' }} />
            </div>
          </div>
          <div className="chat-panel-input-wrapper">
            <input type="text" placeholder="Type here" className="chat-panel-input" />
            <div className="chat-panel-input-actions">
              <div className="chat-panel-dropdowns">
                <div className="chat-panel-dropdown">
                  <span>Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </div>
                <div className="chat-panel-dropdown">
                  <span>Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="chat-panel-action-btns">
                <button className="chat-panel-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 18, height: 18 }} />
                </button>
                <button className="chat-panel-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 18, height: 18 }} />
                </button>
                <button className="chat-panel-action-btn">
                  <img src={`${BASE}/icons/arrow-3-8.svg`} alt="send" style={{ width: 12, height: 12 }} />
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </Layout>
  );
}