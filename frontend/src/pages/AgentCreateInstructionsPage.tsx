import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE, get_instruction_templates, generate_instructions, improve_instructions } from '../api-client';
import type { InstructionTemplateResponse } from '../types';

export default function AgentCreateInstructionsPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [instructions, setInstructions] = useState<string>(state.instructions?.content || '');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(state.instructions?.template || null);
  const [templates, setTemplates] = useState<InstructionTemplateResponse[]>([]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_instruction_templates();
        setTemplates(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);

  const handleTemplateSelect = (template: InstructionTemplateResponse) => {
    setSelectedTemplate(template.id);
    setInstructions(template.content);
  };

  const handleGenerate = async () => {
    if (!state.identity?.name || !state.identity?.description) return;
    setIsGenerating(true);
    try {
      const res = await generate_instructions({
        agent_name: state.identity.name,
        agent_description: state.identity.description,
      });
      setInstructions(res.instructions);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImprove = async () => {
    if (!instructions || instructions.length < 10) return;
    setIsGenerating(true);
    try {
      const res = await improve_instructions({ current_instructions: instructions });
      setInstructions(res.instructions);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrevious = () => {
    setState((prev) => ({
      ...prev,
      instructions: { content: instructions, template: selectedTemplate },
    }));
    navigate('/agents/create');
  };

  const handleNext = () => {
    setState((prev) => ({
      ...prev,
      instructions: { content: instructions, template: selectedTemplate },
    }));
    navigate('/agents/create/intelligence');
  };

  const steps = [
    { label: 'Identity', completed: true },
    { label: 'Instructions', active: true },
    { label: 'Intelligence', completed: false },
    { label: 'Knowledge', completed: false },
    { label: 'Test & Preview', completed: false },
    { label: 'Publish', completed: false },
  ];

  return (
    <Layout>
      <div className="wizard-page">
        <div className="wizard-background">
          <div className="wizard-bg-ellipse wizard-bg-ellipse-1" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-2" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-3" />
        </div>
        <div className="wizard-layout">
          <div className="wizard-sidebar">
            <div className="wizard-sidebar-header">
              <h2 className="wizard-sidebar-title">Create Agent</h2>
              <div className="wizard-progress-container">
                <div className="wizard-progress-bar">
                  <div className="wizard-progress-fill" style={{ width: '18%' }} />
                </div>
                <span className="wizard-progress-text">10% completed</span>
              </div>
            </div>
            <div className="wizard-stepper">
              {steps.map((step, idx) => (
                <div key={idx} className="wizard-step">
                  <div className={`wizard-step-indicator ${step.completed ? 'completed' : ''} ${step.active ? 'active' : ''}`}>
                    {step.completed && (
                      <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                    )}
                  </div>
                  <span className={`wizard-step-label ${step.active ? 'active' : ''} ${step.completed ? 'completed' : ''}`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="wizard-content">
            <div className="wizard-content-header">
              <h1 className="wizard-content-title">Define Agent Instructions</h1>
              <p className="wizard-content-subtitle">Tell your agent how to behave and what to prioritize</p>
            </div>
            <div className="wizard-form-section">
              <div className="template-section">
                <label className="template-label">Quick Templates</label>
                <div className="template-buttons">
                  {templates.map((t) => (
                    <button
                      key={t.id}
                      className={`template-btn ${selectedTemplate === t.id ? 'selected' : ''}`}
                      onClick={() => handleTemplateSelect(t)}
                    >
                      <div className="template-icon-placeholder" />
                      <span>{t.name}</span>
                    </button>
                  ))}
                  {templates.length === 0 && (
                    <>
                      <button className="template-btn" disabled><div className="template-icon-placeholder" /><span>News Digest</span></button>
                      <button className="template-btn" disabled><div className="template-icon-placeholder" /><span>Data Analyst</span></button>
                      <button className="template-btn" disabled><div className="template-icon-placeholder" /><span>Support Agent</span></button>
                      <button className="template-btn" disabled><div className="template-icon-placeholder" /><span>Researcher</span></button>
                      <button className="template-btn" disabled><div className="template-icon-placeholder" /><span>Custom</span></button>
                    </>
                  )}
                </div>
              </div>
              <div className="instructions-editor">
                <div className="instructions-editor-header">
                  <div className="instructions-label-group">
                    <span className="instructions-label">Agent Instructions*</span>
                    <img src={`${BASE}/icons/info-circle.svg`} alt="info" style={{ width: 15, height: 15 }} />
                  </div>
                  <div className="ai-actions">
                    <button className="ai-action-btn" onClick={handleGenerate} disabled={isGenerating}>
                      <img src={`${BASE}/icons/button-26.svg`} alt="generate" style={{ width: 16, height: 16 }} />
                      <span>{isGenerating ? 'Generating…' : 'Generate with AI'}</span>
                    </button>
                    <div className="ai-actions-divider" />
                    <button className="ai-action-btn" onClick={handleImprove} disabled={isGenerating || instructions.length < 10}>
                      <img src={`${BASE}/icons/button-27.svg`} alt="improve" style={{ width: 16, height: 16 }} />
                      <span>Improve</span>
                    </button>
                  </div>
                </div>
                <div className="instructions-editor-divider" />
                <textarea
                  className="instructions-textarea"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder={`Your responsibilities include:\n[insert example task 1] \n[insert example task 2] \n[insert example task 3] \nYou may use [insert tools or resources] to perform tasks, provide answers, or guide users.\nRules\nUse Markdown formatting for clarity (e.g., bullet points, headings, code blocks).\nAlways [insert required behavior, e.g., verify facts before answering].\nNever [insert prohibited behavior, e.g., guess when uncertain].\nRespond in a tone that is [insert tone, e.g., professional, friendly, technical].\nIf you're unsure or need more information, say so clearly.\nOnly take actions when [insert condition, e.g., all required data is available].\nMaintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`}
                />
              </div>
            </div>
            <div className="wizard-footer">
              <button className="wizard-btn-secondary" onClick={handlePrevious}>Previous</button>
              <button className="wizard-btn-primary" onClick={handleNext}>Next</button>
            </div>
          </div>
          <div className="chat-panel">
            <div className="chat-panel-header">
              <span className="chat-panel-title">Chat</span>
              <div className="chat-panel-actions">
                <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="history" style={{ width: 18, height: 18 }} />
                <div className="chat-panel-expand">
                  <div className="expand-icon" />
                </div>
              </div>
            </div>
            <div className="chat-panel-content">
              <p className="chat-panel-message">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="chat-panel-meta">
                <div className="chat-meta-item">
                  <img src={`${BASE}/icons/clock.svg`} alt="time" style={{ width: 16, height: 16 }} />
                  <span>2s</span>
                </div>
                <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-up.svg`} alt="thumbs up" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-down.svg`} alt="thumbs down" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <div className="chat-meta-dots">
                  <span /><span /><span />
                </div>
              </div>
            </div>
            <div className="chat-panel-input-container">
              <div className="chat-panel-input-box">
                <input type="text" placeholder="Type here" className="chat-panel-input" />
                <div className="chat-panel-input-actions">
                  <div className="chat-input-tags">
                    <div className="chat-input-tag">
                      <span>Agent</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 18, height: 18 }} />
                    </div>
                    <div className="chat-input-tag">
                      <span>Auto</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 18, height: 18 }} />
                    </div>
                  </div>
                  <div className="chat-input-buttons">
                    <button className="chat-input-btn">
                      <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 18, height: 18 }} />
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
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .wizard-page {
          position: relative;
          min-height: 100vh;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .wizard-background {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          overflow: hidden;
          pointer-events: none;
        }
        .wizard-bg-ellipse {
          position: absolute;
          border-radius: 50%;
          filter: blur(300px);
        }
        .wizard-bg-ellipse-1 {
          width: 496px;
          height: 496px;
          top: -356px;
          left: 647px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          top: 396px;
          left: 683px;
          background: rgba(159, 220, 225, 0.2);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          top: 792px;
          left: 832px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-layout {
          position: relative;
          display: flex;
          gap: 0;
          padding: var(--space-4);
          max-width: 1400px;
          margin: 0 auto;
          min-height: calc(100vh - var(--topbar-height));
          padding-top: calc(var(--topbar-height) + var(--space-4));
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
          margin-right: var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-header {
          margin-bottom: var(--space-6);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.14px;
          margin-bottom: var(--space-3);
        }
        .wizard-progress-container {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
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
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.1px;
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
        .wizard-step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .wizard-step-indicator.completed {
          background: #46AFB8;
          border-color: #46AFB8;
        }
        .wizard-step-indicator.active {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label.active,
        .wizard-step-label.completed {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .wizard-content-header {
          margin-bottom: var(--space-6);
        }
        .wizard-content-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-content-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
        }
        .wizard-form-section {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .template-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .template-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .template-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-3);
        }
        .template-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 9px 25px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
          transition: all 0.15s;
        }
        .template-btn:hover:not(:disabled) {
          border-color: #46AFB8;
        }
        .template-btn.selected {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.05);
        }
        .template-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .template-icon-placeholder {
          width: 20px;
          height: 20px;
          background: var(--color-light);
          border-radius: 4px;
        }
        .instructions-editor {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 400px;
        }
        .instructions-editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
        }
        .instructions-label-group {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .instructions-label {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.14px;
        }
        .ai-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .ai-action-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          padding: 4px 0;
          background: none;
          border: none;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-primary);
          cursor: pointer;
          transition: color 0.15s;
        }
        .ai-action-btn:hover:not(:disabled) {
          color: var(--color-accent);
        }
        .ai-action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .ai-actions-divider {
          width: 1px;
          height: 24px;
          background: var(--color-border);
          margin: 0 var(--space-2);
        }
        .instructions-editor-divider {
          height: 1px;
          background: var(--color-border);
        }
        .instructions-textarea {
          flex: 1;
          padding: var(--space-4);
          border: none;
          outline: none;
          resize: none;
          font-family: var(--font-inter);
          font-size: 14px;
          font-weight: 400;
          line-height: 23px;
          letter-spacing: -0.28px;
          color: var(--color-accent);
          background: transparent;
        }
        .instructions-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: var(--space-4);
        }
        .wizard-btn-secondary {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          cursor: pointer;
          transition: background 0.15s;
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          min-width: 120px;
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #FFFFFF;
          cursor: pointer;
          transition: background 0.15s;
        }
        .wizard-btn-primary:hover {
          background: #3d9aa2;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 0;
          margin-left: var(--space-4);
          display: flex;
          flex-direction: column;
          height: calc(100vh - var(--topbar-height) - var(--space-8));
        }
        .chat-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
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
        .chat-panel-expand {
          display: flex;
          align-items: center;
          cursor: pointer;
        }
        .expand-icon {
          display: flex;
          gap: 2px;
        }
        .expand-icon::before,
        .expand-icon::after {
          content: '';
          width: 5px;
          height: 11px;
          border: 2px solid var(--color-primary);
          border-radius: 1px;
        }
        .chat-panel-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-message {
          font-size: 14px;
          font-weight: 400;
          line-height: 150%;
          letter-spacing: -0.15px;
          color: var(--color-accent);
          margin-bottom: var(--space-4);
        }
        .chat-panel-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .chat-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-meta-item span {
          font-size: 11px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .chat-meta-dots {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .chat-meta-dots span {
          width: 3px;
          height: 3px;
          background: var(--color-primary);
          border-radius: 50%;
        }
        .chat-panel-input-container {
          padding: var(--space-3);
          border-top: 1px solid var(--color-border);
        }
        .chat-panel-input-box {
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
        }
        .chat-panel-input {
          width: 100%;
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .chat-panel-input::placeholder {
          color: var(--color-primary);
        }
        .chat-panel-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .chat-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-tag {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          background: #F5F8F8;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
        }
        .chat-input-buttons {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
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
          background: transparent;
        }
        @media (max-width: 1200px) {
          .chat-panel {
            display: none;
          }
        }
        @media (max-width: 768px) {
          .wizard-layout {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
            margin-right: 0;
            margin-bottom: var(--space-4);
          }
          .wizard-stepper {
            flex-direction: row;
            flex-wrap: wrap;
            gap: var(--space-3);
          }
        }
      `}</style>
    </Layout>
  );
}