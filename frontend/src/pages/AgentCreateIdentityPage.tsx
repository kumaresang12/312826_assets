import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE } from '../api-client';

const WIZARD_STEPS = [
  { key: 'identity', label: 'Identity' },
  { key: 'instructions', label: 'Instructions' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'knowledge', label: 'Knowledge' },
  { key: 'preview', label: 'Test & Preview' },
  { key: 'publish', label: 'Publish' },
];

const ICON_OPTIONS = [
  { id: 'robot', src: `${BASE}/icons/agent-creation-8.svg` },
  { id: 'chat', src: `${BASE}/icons/agent-creation-9.svg` },
  { id: 'heart', src: `${BASE}/icons/agent-creation-10.svg` },
  { id: 'bolt', src: `${BASE}/icons/agent-creation-11.svg` },
  { id: 'chart', src: `${BASE}/icons/agent-creation-12.svg` },
  { id: 'star', src: `${BASE}/icons/rain-cloud.svg` },
];

export default function AgentCreateIdentityPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [icon, setIcon] = useState<string | null>(null);

  useEffect(() => {
    if (state.identity) {
      setName(state.identity.name);
      setDescription(state.identity.description);
      setIcon(state.identity.icon);
    }
  }, []);

  const handleInputChange = (field: 'name' | 'description', value: string) => {
    if (field === 'name') setName(value);
    if (field === 'description') setDescription(value);
  };

  const handleIconSelect = (iconId: string) => {
    setIcon(iconId === icon ? null : iconId);
  };

  const handleNext = () => {
    setState((prev) => ({
      ...prev,
      identity: { name, description, icon },
    }));
    navigate('/agents/create/instructions');
  };

  const handlePrevious = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  const progress = (1 / 6) * 100;

  return (
    <Layout>
      <div className="wizard-page">
        <div className="wizard-layout">
          <aside className="wizard-sidebar">
            <div className="wizard-sidebar-header">
              <span className="wizard-sidebar-title">Create Agent</span>
              <div className="wizard-progress-bar">
                <div className="wizard-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <span className="wizard-progress-text">5% completed</span>
            </div>
            <div className="wizard-divider" />
            <nav className="wizard-stepper">
              {WIZARD_STEPS.map((step, idx) => (
                <div key={step.key} className={`wizard-step ${idx === 0 ? 'active' : ''}`}>
                  <div className={`wizard-step-circle ${idx === 0 ? 'active' : ''}`} />
                  <span className={`wizard-step-label ${idx === 0 ? 'active' : ''}`}>{step.label}</span>
                </div>
              ))}
            </nav>
          </aside>
          <main className="wizard-content">
            <div className="wizard-content-header">
              <div className="wizard-tab">
                <span className="wizard-tab-text">Agent creation</span>
                <button className="wizard-tab-close" onClick={handleClose}>
                  <img src={`${BASE}/icons/agent-creation-6.svg`} alt="close" style={{ width: 16, height: 16 }} />
                </button>
              </div>
              <button className="wizard-add-tab">
                <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 14, height: 14 }} />
              </button>
            </div>
            <div className="wizard-form-area">
              <div className="wizard-form-header">
                <h1 className="wizard-form-title">Create Your Agent Identity</h1>
                <p className="wizard-form-subtitle">Start with the basics - what to call this agent and how to identify it across your workspace</p>
              </div>
              <div className="wizard-form">
                <div className="form-field">
                  <label className="form-label">Agent Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Research Assistant, Data Analyst..."
                    value={name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">
                    Agent Description
                    <img src={`${BASE}/icons/info-circle.svg`} alt="info" className="form-label-icon" />
                  </label>
                  <textarea
                    className="form-textarea"
                    placeholder="Describe what your agent does..."
                    value={description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Select Agent Icon</label>
                  <div className="icon-selector">
                    {ICON_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        className={`icon-option ${icon === opt.id ? 'selected' : ''}`}
                        onClick={() => handleIconSelect(opt.id)}
                      >
                        <img src={opt.src} alt={opt.id} style={{ width: 24, height: 24 }} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="wizard-footer">
              <button className="btn-secondary" onClick={handlePrevious}>Previous</button>
              <button className="btn-primary" onClick={handleNext} disabled={!name.trim()}>Next</button>
            </div>
          </main>
          <aside className="chat-panel">
            <div className="chat-panel-header">
              <span className="chat-panel-title">Chat</span>
              <div className="chat-panel-actions">
                <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="history" style={{ width: 18, height: 18 }} />
                <img src={`${BASE}/icons/agent-creation-7.svg`} alt="expand" style={{ width: 11, height: 11 }} />
              </div>
            </div>
            <div className="chat-panel-content">
              <div className="chat-message">
                <p className="chat-message-text">
                  Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
                </p>
                <div className="chat-message-meta">
                  <span className="chat-message-time">
                    <img src={`${BASE}/icons/clock.svg`} alt="clock" style={{ width: 16, height: 16 }} />
                    2s
                  </span>
                  <button className="chat-action-btn">
                    <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 16, height: 16 }} />
                  </button>
                  <button className="chat-action-btn">
                    <img src={`${BASE}/icons/thumbs-up.svg`} alt="thumbs up" style={{ width: 16, height: 16 }} />
                  </button>
                  <button className="chat-action-btn">
                    <img src={`${BASE}/icons/thumbs-down.svg`} alt="thumbs down" style={{ width: 16, height: 16 }} />
                  </button>
                  <button className="chat-action-btn">
                    <img src={`${BASE}/icons/container-6.svg`} alt="more" style={{ width: 16, height: 16 }} />
                  </button>
                </div>
              </div>
            </div>
            <div className="chat-panel-input">
              <textarea className="chat-input" placeholder="Type here" rows={2} />
              <div className="chat-input-actions">
                <div className="chat-input-left">
                  <div className="chat-select">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="chat-select">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                </div>
                <div className="chat-input-right">
                  <button className="chat-input-btn">
                    <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="chat-input-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="chat-input-btn send">
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
        <style>{`
          .wizard-page {
            position: relative;
            min-height: 100%;
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          }
          .wizard-layout {
            display: flex;
            min-height: calc(100vh - var(--topbar-height));
            padding-top: var(--space-4);
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            margin-left: var(--space-4);
            padding: var(--space-4);
            display: flex;
            flex-direction: column;
            height: fit-content;
          }
          .wizard-sidebar-header {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .wizard-sidebar-title {
            font-size: 14px;
            font-weight: 500;
            color: var(--color-accent);
            letter-spacing: -0.14px;
          }
          .wizard-progress-bar {
            width: 100%;
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            background: linear-gradient(153deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
            border-radius: 888px;
            transition: width 0.3s ease;
          }
          .wizard-progress-text {
            font-size: 10px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.1px;
          }
          .wizard-divider {
            height: 1px;
            background: var(--color-border);
            margin: var(--space-4) 0;
          }
          .wizard-stepper {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
          }
          .wizard-step {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .wizard-step-circle {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            border: 1px solid var(--color-border);
            flex-shrink: 0;
          }
          .wizard-step-circle.active {
            border: 2px solid var(--color-teal-start);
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
          .wizard-content {
            flex: 1;
            display: flex;
            flex-direction: column;
            margin: 0 var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 0;
            overflow: hidden;
          }
          .wizard-content-header {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-4);
            border-bottom: 1px solid var(--color-border);
            background: #FFFFFF;
          }
          .wizard-tab {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-3);
            background: #FFFFFF;
            border-radius: 4px;
          }
          .wizard-tab-text {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-accent);
            letter-spacing: -0.12px;
          }
          .wizard-tab-close {
            background: none;
            border: none;
            cursor: pointer;
            padding: 0;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .wizard-add-tab {
            background: none;
            border: none;
            cursor: pointer;
            padding: var(--space-1);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .wizard-form-area {
            flex: 1;
            padding: var(--space-8) var(--space-6);
            overflow-y: auto;
          }
          .wizard-form-header {
            margin-bottom: var(--space-8);
          }
          .wizard-form-title {
            font-size: 18px;
            font-weight: 500;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .wizard-form-subtitle {
            font-size: 14px;
            font-weight: 400;
            color: var(--color-primary);
          }
          .wizard-form {
            display: flex;
            flex-direction: column;
            gap: var(--space-6);
            max-width: 771px;
          }
          .form-field {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .form-label {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.12px;
            display: flex;
            align-items: center;
            gap: var(--space-1);
          }
          .form-label-icon {
            width: 15px;
            height: 15px;
          }
          .form-input {
            height: 40px;
            padding: 0 var(--space-4);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            background: #FFFFFF;
            outline: none;
            letter-spacing: -0.28px;
          }
          .form-input::placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .form-input:focus {
            border-color: var(--color-teal-start);
          }
          .form-textarea {
            padding: var(--space-3) var(--space-4);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            background: #FFFFFF;
            outline: none;
            resize: vertical;
            min-height: 113px;
            font-family: var(--font-inter);
            letter-spacing: -0.28px;
            line-height: 23px;
          }
          .form-textarea::placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .form-textarea:focus {
            border-color: var(--color-teal-start);
          }
          .icon-selector {
            display: flex;
            gap: var(--space-3);
          }
          .icon-option {
            width: 54px;
            height: 54px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            cursor: pointer;
            transition: border-color 0.15s, background 0.15s;
          }
          .icon-option:hover {
            border-color: var(--color-teal-start);
          }
          .icon-option.selected {
            border-color: var(--color-teal-start);
            background: rgba(70, 175, 184, 0.1);
          }
          .wizard-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-4) var(--space-4);
            background: #FFFEFE;
            border-radius: 8px;
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin: var(--space-4);
          }
          .btn-primary {
            height: 40px;
            padding: 0 var(--space-4);
            min-width: 120px;
            background: var(--color-teal-start);
            color: #FFFFFF;
            border: none;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: opacity 0.15s;
          }
          .btn-primary:hover:not(:disabled) {
            opacity: 0.9;
          }
          .btn-primary:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .btn-secondary {
            height: 40px;
            padding: 0 var(--space-4);
            min-width: 96px;
            background: #FFFFFF;
            color: var(--color-accent);
            border: 1px solid var(--color-teal-start);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: background 0.15s;
          }
          .btn-secondary:hover {
            background: rgba(70, 175, 184, 0.05);
          }
          .chat-panel {
            width: 409px;
            min-width: 409px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            display: flex;
            flex-direction: column;
            margin-right: var(--space-4);
          }
          .chat-panel-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-3) var(--space-4);
            border-bottom: 1px solid var(--color-border);
          }
          .chat-panel-title {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-accent);
            letter-spacing: -0.12px;
          }
          .chat-panel-actions {
            display: flex;
            align-items: center;
            gap: var(--space-3);
          }
          .chat-panel-content {
            flex: 1;
            padding: var(--space-4);
            overflow-y: auto;
          }
          .chat-message {
            display: flex;
            flex-direction: column;
            gap: var(--space-4);
          }
          .chat-message-text {
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            line-height: 150%;
            letter-spacing: -0.15px;
          }
          .chat-message-meta {
            display: flex;
            align-items: center;
            gap: var(--space-4);
          }
          .chat-message-time {
            display: flex;
            align-items: center;
            gap: var(--space-1);
            font-size: 11px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.12px;
          }
          .chat-action-btn {
            background: none;
            border: none;
            cursor: pointer;
            padding: 0;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .chat-panel-input {
            padding: var(--space-3);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            margin: var(--space-3);
            display: flex;
            flex-direction: column;
            gap: var(--space-3);
          }
          .chat-input {
            border: none;
            outline: none;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            resize: none;
            font-family: var(--font-inter);
            letter-spacing: -0.35px;
          }
          .chat-input::placeholder {
            color: var(--color-primary);
          }
          .chat-input-actions {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .chat-input-left {
            display: flex;
            gap: var(--space-2);
          }
          .chat-select {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-1) var(--space-3);
            background: var(--color-light);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.28px;
            cursor: pointer;
          }
          .chat-input-right {
            display: flex;
            gap: var(--space-2);
          }
          .chat-input-btn {
            width: 30px;
            height: 30px;
            border: 1px solid var(--color-border);
            border-radius: 58px;
            background: none;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: background 0.15s;
          }
          .chat-input-btn:hover {
            background: rgba(0, 0, 0, 0.03);
          }
          .chat-input-btn.send {
            background: none;
          }
        `}</style>
      </div>
    </Layout>
  );
}