import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard, WizardState } from '../contexts/AgentCreationWizardContext';
import { create_agent, BASE } from '../api-client';
import type { AgentCreate } from '../types';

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
  { id: 'lightning', src: `${BASE}/icons/agent-creation-11.svg` },
  { id: 'chart', src: `${BASE}/icons/agent-creation-12.svg` },
  { id: 'rain-cloud', src: `${BASE}/icons/rain-cloud.svg` }
];

export default function AgentCreateIdentityPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [name, setName] = useState(state.identity?.name || '');
  const [description, setDescription] = useState(state.identity?.description || '');
  const [icon, setIcon] = useState<string | null>(state.identity?.icon || null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = 'Agent name is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleIconSelect = (iconId: string) => {
    setIcon(iconId === icon ? null : iconId);
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const payload: AgentCreate = {
        name: name.trim(),
        description: description.trim() || null,
        icon: icon
      };
      const response = await create_agent(payload);
      setState((prev: WizardState) => ({
        ...prev,
        agentId: response.id,
        identity: { name: name.trim(), description: description.trim(), icon }
      }));
      navigate('/agents/create/instructions');
    } catch (e) {
      setErrors({ submit: (e as Error).message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  const handlePrevious = () => {
    navigate('/');
  };

  return (
    <Layout hideNav>
      <div className="wizard-page">
        <div className="wizard-bg-effects">
          <div className="wizard-bg-ellipse wizard-bg-ellipse-1" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-2" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-3" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-4" />
        </div>
        <div className="wizard-container">
          <div className="wizard-sidebar">
            <div className="wizard-sidebar-header">
              <span className="wizard-sidebar-title">Create Agent</span>
              <div className="wizard-progress-bar">
                <div className="wizard-progress-fill" style={{ width: '5%' }} />
              </div>
              <span className="wizard-progress-text">5% completed</span>
            </div>
            <div className="wizard-divider" />
            <div className="wizard-stepper">
              {WIZARD_STEPS.map((step, idx) => (
                <div key={step.label} className={`wizard-step ${idx === 0 ? 'wizard-step-active' : ''}`}>
                  <div className={`wizard-step-indicator ${idx === 0 ? 'wizard-step-indicator-active' : ''}`} />
                  <span className={`wizard-step-label ${idx === 0 ? 'wizard-step-label-active' : ''}`}>{step.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="wizard-main">
            <div className="wizard-header">
              <div className="wizard-header-content">
                <h1 className="wizard-title">Create Your Agent Identity</h1>
                <p className="wizard-subtitle">Start with the basics - what to call this agent and how to identify it across your workspace</p>
              </div>
              <button className="wizard-close-btn" onClick={handleClose} aria-label="Close">
                <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Close" style={{ width: 16, height: 16 }} />
              </button>
            </div>
            <div className="wizard-content">
              <div className="wizard-form-group">
                <label className="wizard-label">Agent Name *</label>
                <input
                  type="text"
                  className={`wizard-input ${errors.name ? 'wizard-input-error' : ''}`}
                  placeholder="e.g., Research Assistant, Data Analyst..."
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
                {errors.name && <span className="wizard-error">{errors.name}</span>}
              </div>
              <div className="wizard-form-group">
                <div className="wizard-label-row">
                  <label className="wizard-label">Agent Description</label>
                  <img src={`${BASE}/icons/info-circle.svg`} alt="Info" className="wizard-info-icon" />
                </div>
                <textarea
                  className="wizard-textarea"
                  placeholder="Describe what your agent does..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  rows={4}
                />
              </div>
              <div className="wizard-form-group">
                <label className="wizard-label">Select Agent Icon</label>
                <div className="icon-grid">
                  {ICON_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`icon-grid-item ${icon === opt.id ? 'icon-grid-item-selected' : ''}`}
                      onClick={() => handleIconSelect(opt.id)}
                    >
                      <img src={opt.src} alt={opt.id} style={{ width: 24, height: 24 }} />
                    </button>
                  ))}
                </div>
              </div>
              {errors.submit && <div className="wizard-error-banner">{errors.submit}</div>}
            </div>
            <div className="wizard-footer">
              <button className="wizard-btn wizard-btn-secondary" onClick={handlePrevious} disabled={isSubmitting}>
                Previous
              </button>
              <button className="wizard-btn wizard-btn-primary" onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Next'}
              </button>
            </div>
          </div>
          <div className="wizard-chat-panel">
            <div className="wizard-chat-header">
              <span className="wizard-chat-title">Chat</span>
              <div className="wizard-chat-actions">
                <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="History" style={{ width: 18, height: 18 }} />
                <img src={`${BASE}/icons/agent-creation-7.svg`} alt="Expand" style={{ width: 11, height: 11 }} />
              </div>
            </div>
            <div className="wizard-chat-content">
              <p className="wizard-chat-message">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="wizard-chat-meta">
                <div className="wizard-chat-meta-item">
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" style={{ width: 16, height: 16 }} />
                  <span>2s</span>
                </div>
                <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16 }} />
                <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16 }} />
                <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16 }} />
                <img src={`${BASE}/icons/container-6.svg`} alt="More" style={{ width: 16, height: 16 }} />
              </div>
            </div>
            <div className="wizard-chat-input-area">
              <input type="text" className="wizard-chat-input" placeholder="Type here" />
              <div className="wizard-chat-input-actions">
                <div className="wizard-chat-tags">
                  <div className="wizard-chat-tag">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="wizard-chat-tag">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" style={{ width: 18, height: 18 }} />
                  </div>
                </div>
                <div className="wizard-chat-btns">
                  <button className="wizard-chat-btn">
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="wizard-chat-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="wizard-chat-btn">
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .wizard-page {
          position: relative;
          min-height: calc(100vh - var(--topbar-height));
          background: #FFFFFF;
          overflow: hidden;
        }
        .wizard-bg-effects {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
          overflow: hidden;
        }
        .wizard-bg-ellipse {
          position: absolute;
          border-radius: 50%;
          filter: blur(300px);
        }
        .wizard-bg-ellipse-1 {
          width: 496px;
          height: 496px;
          right: -50px;
          bottom: -200px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          left: 300px;
          top: -400px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          left: -300px;
          top: 200px;
          background: rgba(239, 227, 203, 0.55);
        }
        .wizard-bg-ellipse-4 {
          width: 496px;
          height: 496px;
          left: -200px;
          top: -150px;
          background: rgba(123, 185, 190, 0.20);
        }
        .wizard-container {
          position: relative;
          z-index: 1;
          display: flex;
          max-width: 1400px;
          margin: 0 auto;
          padding: var(--space-6);
          gap: var(--space-4);
          min-height: calc(100vh - var(--topbar-height));
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
          margin-bottom: var(--space-4);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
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
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.1px;
        }
        .wizard-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-3) 0;
        }
        .wizard-stepper {
          display: flex;
          flex-direction: column;
          gap: 20px;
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
          border: 1px solid var(--color-border);
          flex-shrink: 0;
        }
        .wizard-step-indicator-active {
          border: 2px solid #46AFB8;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label-active {
          font-weight: 500;
          color: #1D163D;
        }
        .wizard-main {
          flex: 1;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          min-height: 0;
        }
        .wizard-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: var(--space-6);
          border-bottom: 1px solid var(--color-border);
        }
        .wizard-header-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: #1D163D;
          line-height: 100%;
          margin: 0;
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 100%;
          margin: 0;
        }
        .wizard-close-btn {
          width: 32px;
          height: 32px;
          border: none;
          background: transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
        }
        .wizard-close-btn:hover {
          background: rgba(0, 0, 0, 0.04);
        }
        .wizard-content {
          flex: 1;
          padding: var(--space-6);
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
          overflow-y: auto;
        }
        .wizard-form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-label-row {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .wizard-label {
          font-size: 12px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.12px;
        }
        .wizard-info-icon {
          width: 15px;
          height: 15px;
        }
        .wizard-input {
          height: 40px;
          padding: 0 15px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: #FFFFFF;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.28px;
          outline: none;
          transition: border-color 0.15s ease;
        }
        .wizard-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-input:focus {
          border-color: #46AFB8;
        }
        .wizard-input-error {
          border-color: #FC7950;
        }
        .wizard-textarea {
          padding: 13px 16px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: #FFFFFF;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.28px;
          outline: none;
          resize: vertical;
          min-height: 113px;
          font-family: var(--font-family-primary);
          line-height: 23px;
        }
        .wizard-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-textarea:focus {
          border-color: #46AFB8;
        }
        .wizard-error {
          font-size: 12px;
          color: #FC7950;
        }
        .wizard-error-banner {
          padding: var(--space-3);
          background: rgba(252, 121, 80, 0.1);
          border: 1px solid #FC7950;
          border-radius: 8px;
          color: #FC7950;
          font-size: 14px;
        }
        .icon-grid {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
        }
        .icon-grid-item {
          width: 54px;
          height: 54px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: border-color 0.15s ease, background 0.15s ease;
        }
        .icon-grid-item:hover {
          border-color: #46AFB8;
        }
        .icon-grid-item-selected {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.08);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          padding: var(--space-4) var(--space-6);
          border-top: 1px solid var(--color-border);
          background: #FFFEFE;
          border-radius: 0 0 8px 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
        }
        .wizard-btn {
          height: 40px;
          padding: 0 var(--space-4);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease, opacity 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 96px;
        }
        .wizard-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .wizard-btn-primary {
          background: #46AFB8;
          border: none;
          color: #FFFFFF;
        }
        .wizard-btn-primary:hover:not(:disabled) {
          background: #3a9ba3;
        }
        .wizard-btn-secondary {
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          color: #1D163D;
        }
        .wizard-btn-secondary:hover:not(:disabled) {
          background: rgba(70, 175, 184, 0.08);
        }
        .wizard-chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          display: flex;
          flex-direction: column;
        }
        .wizard-chat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
        }
        .wizard-chat-title {
          font-size: 12px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.12px;
        }
        .wizard-chat-actions {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .wizard-chat-content {
          flex: 1;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-chat-message {
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.15px;
          margin: 0;
        }
        .wizard-chat-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .wizard-chat-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .wizard-chat-meta-item span {
          font-size: 11px;
          font-weight: 400;
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.12px;
        }
        .wizard-chat-input-area {
          padding: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-chat-input {
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.35px;
          background: transparent;
        }
        .wizard-chat-input::placeholder {
          color: #74777A;
        }
        .wizard-chat-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .wizard-chat-tags {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-tag {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: 5px 12px;
          background: #F5F8F8;
          border-radius: 8px;
          cursor: pointer;
        }
        .wizard-chat-tag span {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.28px;
        }
        .wizard-chat-btns {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-btn {
          width: 30px;
          height: 30px;
          border: 1px solid var(--color-border);
          border-radius: 58px;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .wizard-chat-btn:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        @media (max-width: 1200px) {
          .wizard-chat-panel {
            display: none;
          }
        }
        @media (max-width: 768px) {
          .wizard-container {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
            min-width: 100%;
          }
        }
      `}</style>
    </Layout>
  );
}