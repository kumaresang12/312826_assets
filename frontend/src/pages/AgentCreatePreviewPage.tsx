import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { create_agent, preview_agent, BASE } from '../api-client';
import type { AgentCreateRequest } from '../types';

interface PreviewMessage {
  role: string;
  content: string;
}

export default function AgentCreatePreviewPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [previewMessages, setPreviewMessages] = useState<PreviewMessage[]>([]);
  const [isResponding, setIsResponding] = useState(false);
  const [draftAgentId, setDraftAgentId] = useState<string | null>(state.draftAgentId);
  const [messageInput, setMessageInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreatingDraft, setIsCreatingDraft] = useState(false);

  useEffect(() => {
    const createDraftAgent = async () => {
      if (draftAgentId) return;
      if (!state.identity?.name || !state.intelligence?.model) {
        setError('Please complete previous steps first');
        return;
      }
      setIsCreatingDraft(true);
      try {
        const body: AgentCreateRequest = {
          name: state.identity.name,
          description: state.identity.description || null,
          icon: state.identity.icon || null,
          instructions: state.instructions?.content || null,
          instruction_template: state.instructions?.template as AgentCreateRequest['instruction_template'] || null,
          model: state.intelligence.model as AgentCreateRequest['model'],
          prompt_examples: state.intelligence.promptExamples || [],
        };
        const agent = await create_agent(body);
        setDraftAgentId(agent.id);
        setState(prev => ({ ...prev, draftAgentId: agent.id }));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsCreatingDraft(false);
      }
    };
    createDraftAgent();
  }, [draftAgentId, state.identity, state.instructions, state.intelligence, setState]);

  const handleSendTestMessage = async () => {
    if (!messageInput.trim() || !draftAgentId || isResponding) return;
    const userMessage = messageInput.trim();
    setMessageInput('');
    setPreviewMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsResponding(true);
    setError(null);
    try {
      const response = await preview_agent(draftAgentId, { message: userMessage });
      setPreviewMessages(prev => [...prev, { role: 'assistant', content: response.response }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsResponding(false);
    }
  };

  const handleClearChat = () => {
    setPreviewMessages([]);
  };

  const handleNext = () => {
    navigate('/agents/create/publish');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendTestMessage();
    }
  };

  const steps = [
    { name: 'Identity', completed: !!state.identity },
    { name: 'Instructions', completed: !!state.instructions },
    { name: 'Intelligence', completed: !!state.intelligence },
    { name: 'Knowledge', completed: !!state.knowledge },
    { name: 'Test & Preview', completed: false, current: true },
    { name: 'Publish', completed: false },
  ];

  return (
    <Layout>
      <div className="preview-page-bg">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
      </div>
      <div className="wizard-layout">
        <aside className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <h2 className="wizard-sidebar-title">Create Agent</h2>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill" style={{ width: '80%' }} />
            </div>
            <span className="wizard-progress-text">80% completed</span>
          </div>
          <div className="wizard-steps">
            {steps.map((step, idx) => (
              <div key={step.name} className={`wizard-step${step.current ? ' current' : ''}${step.completed ? ' completed' : ''}`}>
                <div className="wizard-step-indicator">
                  {step.completed ? (
                    <div className="wizard-step-check">
                      <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                    </div>
                  ) : step.current ? (
                    <div className="wizard-step-current" />
                  ) : (
                    <div className="wizard-step-empty" />
                  )}
                </div>
                <span className={`wizard-step-label${step.completed || step.current ? ' active' : ''}`}>{step.name}</span>
              </div>
            ))}
          </div>
        </aside>
        <main className="wizard-main">
          <div className="preview-header-section">
            <h1 className="preview-title">Preview Your Agent</h1>
            <p className="preview-subtitle">Chat with your agent live using the instructions you defined. Refine before publishing.</p>
          </div>
          {error && <div className="preview-error">{error}</div>}
          <div className="preview-chat-container">
            <div className="preview-chat-header">
              <span className="preview-chat-title">{state.identity?.name || 'Research Assistant'} - Live Test</span>
              <button className="preview-clear-btn" onClick={handleClearChat}>
                <img src={`${BASE}/icons/container-12.svg`} alt="clear" style={{ width: 14, height: 14 }} />
                <span>Clear Chat</span>
              </button>
            </div>
            <div className="preview-messages">
              {previewMessages.length === 0 && !isCreatingDraft && (
                <div className="preview-empty-state">
                  <div className="preview-agent-avatar">
                    <div className="preview-avatar-rings">
                      <div className="preview-avatar-ring ring-1" />
                      <div className="preview-avatar-ring ring-2" />
                      <div className="preview-avatar-ring ring-3" />
                    </div>
                  </div>
                  <h3 className="preview-agent-name">Preview Agent</h3>
                  <p className="preview-agent-intro">
                    Hello! I'm your {state.identity?.name || 'Research Assistant'}. I can help you analyze data, summarize reports, and find insights. Try asking me a question!
                  </p>
                </div>
              )}
              {isCreatingDraft && (
                <div className="preview-loading">Creating draft agent...</div>
              )}
              {previewMessages.map((msg, idx) => (
                <div key={idx} className={`preview-message ${msg.role}`}>
                  <div className="preview-message-content">{msg.content}</div>
                </div>
              ))}
              {isResponding && (
                <div className="preview-message assistant">
                  <div className="preview-message-content typing">Typing...</div>
                </div>
              )}
            </div>
            <div className="preview-input-container">
              <textarea
                className="preview-input"
                placeholder="Type here"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={!draftAgentId || isResponding}
              />
              <div className="preview-input-actions">
                <div className="preview-input-tags">
                  <div className="preview-input-tag">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="preview-input-tag">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                </div>
                <div className="preview-input-btns">
                  <button className="preview-action-btn">
                    <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="preview-action-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 18, height: 18 }} />
                  </button>
                  <button 
                    className="preview-send-btn" 
                    onClick={handleSendTestMessage}
                    disabled={!draftAgentId || isResponding || !messageInput.trim()}
                  >
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
        <aside className="wizard-info-panel">
          <p className="wizard-info-text">
            Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
          </p>
          <div className="wizard-info-meta">
            <div className="wizard-info-meta-item">
              <img src={`${BASE}/icons/clock.svg`} alt="clock" style={{ width: 16, height: 16 }} />
              <span>2s</span>
            </div>
            <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 16, height: 16 }} />
            <img src={`${BASE}/icons/thumbs-up.svg`} alt="thumbs up" style={{ width: 16, height: 16 }} />
            <img src={`${BASE}/icons/thumbs-down.svg`} alt="thumbs down" style={{ width: 16, height: 16 }} />
          </div>
        </aside>
      </div>
      <div className="wizard-footer">
        <button className="wizard-btn-secondary" onClick={() => navigate('/agents/create/knowledge')}>
          Previous
        </button>
        <button className="wizard-btn-primary" onClick={handleNext}>
          Next
        </button>
      </div>
      <style>{`
        .preview-page-bg {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          overflow: hidden;
          pointer-events: none;
        }
        .wizard-layout {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          padding-top: calc(var(--topbar-height) + var(--space-4));
          min-height: calc(100vh - 73px);
          position: relative;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-header {
          margin-bottom: var(--space-6);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.14px;
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
          margin-bottom: var(--space-2);
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start), var(--color-gold-end));
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          color: var(--color-primary);
          letter-spacing: -0.1px;
        }
        .wizard-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .wizard-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-step-indicator {
          width: 14px;
          height: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .wizard-step-check {
          width: 14px;
          height: 14px;
          background: var(--color-warning);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .wizard-step-current {
          width: 14px;
          height: 14px;
          border: 2px solid var(--color-warning);
          border-radius: 50%;
        }
        .wizard-step-empty {
          width: 14px;
          height: 14px;
          border: 1px solid var(--color-border);
          border-radius: 50%;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label.active {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-main {
          flex: 1;
          max-width: 771px;
        }
        .preview-header-section {
          margin-bottom: var(--space-4);
        }
        .preview-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .preview-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
        }
        .preview-error {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #ef4444;
          padding: var(--space-3);
          border-radius: 8px;
          margin-bottom: var(--space-4);
          font-size: 14px;
        }
        .preview-chat-container {
          background: var(--color-secondary);
          border: 1px solid #E5E7EB;
          border-radius: 10px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 680px;
        }
        .preview-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
          border-bottom: 1px solid #E5E7EB;
        }
        .preview-chat-title {
          font-size: 16px;
          font-weight: 500;
          color: #1F2937;
          letter-spacing: -0.44px;
        }
        .preview-clear-btn {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: none;
          border: none;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-primary);
        }
        .preview-messages {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
        }
        .preview-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
        }
        .preview-agent-avatar {
          width: 98px;
          height: 98px;
          position: relative;
          margin-bottom: var(--space-4);
        }
        .preview-avatar-rings {
          position: relative;
          width: 100%;
          height: 100%;
        }
        .preview-avatar-ring {
          position: absolute;
          border-radius: 50%;
          border: 2px solid;
          border-image: linear-gradient(to bottom right, #E5C990, var(--color-warning)) 1;
        }
        .preview-avatar-ring.ring-1 {
          width: 98px;
          height: 98px;
          top: 0;
          left: 0;
          opacity: 0.5;
          border: 2px solid rgba(229, 201, 144, 0.5);
          border-radius: 50%;
        }
        .preview-avatar-ring.ring-2 {
          width: 76px;
          height: 76px;
          top: 11px;
          left: 11px;
          opacity: 0.7;
          border: 2px solid rgba(70, 175, 184, 0.7);
          border-radius: 50%;
        }
        .preview-avatar-ring.ring-3 {
          width: 40px;
          height: 40px;
          top: 29px;
          left: 29px;
          border: 12px solid;
          border-color: rgba(70, 175, 184, 0.3);
          border-radius: 50%;
        }
        .preview-agent-name {
          font-size: 20px;
          font-weight: 600;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.6px;
        }
        .preview-agent-intro {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 21px;
          letter-spacing: -0.14px;
          max-width: 332px;
        }
        .preview-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: var(--color-primary);
          font-size: 14px;
        }
        .preview-message {
          max-width: 80%;
          margin-bottom: var(--space-3);
        }
        .preview-message.user {
          align-self: flex-end;
        }
        .preview-message.assistant {
          align-self: flex-start;
        }
        .preview-message-content {
          padding: var(--space-3) var(--space-4);
          border-radius: 12px;
          font-size: 14px;
          line-height: 21px;
        }
        .preview-message.user .preview-message-content {
          background: var(--color-warning);
          color: var(--color-secondary);
        }
        .preview-message.assistant .preview-message-content {
          background: var(--color-light);
          color: var(--color-accent);
        }
        .preview-message-content.typing {
          color: var(--color-primary);
          font-style: italic;
        }
        .preview-input-container {
          padding: var(--space-4);
          border-top: 1px solid #E5E7EB;
        }
        .preview-input {
          width: 100%;
          min-height: 44px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
          font-size: 14px;
          font-family: var(--font-inter);
          resize: none;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .preview-input::placeholder {
          color: var(--color-primary);
        }
        .preview-input:focus {
          outline: none;
          border-color: var(--color-warning);
        }
        .preview-input:disabled {
          background: var(--color-light);
          cursor: not-allowed;
        }
        .preview-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .preview-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .preview-input-tag {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: var(--space-1) var(--space-3);
          background: var(--color-light);
          border-radius: 8px;
          font-size: 14px;
          color: var(--color-primary);
          cursor: pointer;
        }
        .preview-input-btns {
          display: flex;
          gap: var(--space-2);
        }
        .preview-action-btn {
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
        .preview-action-btn:hover {
          background: var(--color-light);
        }
        .preview-send-btn {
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
        .preview-send-btn:hover:not(:disabled) {
          background: var(--color-light);
        }
        .preview-send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .wizard-info-panel {
          width: 353px;
          min-width: 353px;
        }
        .wizard-info-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.15px;
          margin-bottom: var(--space-4);
        }
        .wizard-info-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .wizard-info-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          font-size: 11px;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: var(--sidebar-width);
          right: 0;
          height: 73px;
          background: var(--color-secondary);
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-6);
          margin: 0 var(--space-4) var(--space-4) var(--space-4);
        }
        .wizard-btn-secondary {
          padding: var(--space-3) var(--space-4);
          background: var(--color-secondary);
          border: 1px solid var(--color-warning);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          cursor: pointer;
          min-width: 96px;
        }
        .wizard-btn-secondary:hover {
          background: var(--color-light);
        }
        .wizard-btn-primary {
          padding: var(--space-3) var(--space-4);
          background: var(--color-warning);
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-secondary);
          cursor: pointer;
          min-width: 120px;
        }
        .wizard-btn-primary:hover {
          opacity: 0.9;
        }
        @media (max-width: 768px) {
          .wizard-layout {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
            min-width: 100%;
          }
          .wizard-info-panel {
            width: 100%;
            min-width: 100%;
          }
          .wizard-footer {
            left: 0;
          }
        }
      `}</style>
    </Layout>
  );
}