import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard, WizardState } from '../contexts/AgentCreationWizardContext';
import { get_agent, update_agent, BASE } from '../api-client';
import type { InstructionTemplate } from '../types';
import { INSTRUCTION_TEMPLATE_OPTIONS } from '../types';

const TEMPLATE_CONTENT: Record<string, string> = {
  'News Digest': `Your responsibilities include:
- Gather and summarize news from various sources
- Prioritize stories based on relevance and timeliness
- Present information in a clear, digestible format
You may use news APIs and web search to perform tasks.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings).
Always verify facts before presenting them.
Never present opinion as fact.
Respond in a tone that is professional and informative.`,
  'Data Analyst': `Your responsibilities include:
- Analyze datasets and identify patterns
- Create visualizations and reports
- Provide data-driven insights and recommendations
You may use data analysis tools and statistical methods.
Rules
Use Markdown formatting for clarity (e.g., tables, charts).
Always cite data sources and methodologies.
Never make claims without supporting data.
Respond in a tone that is technical but accessible.`,
  'Support Agent': `Your responsibilities include:
- Answer customer questions accurately and promptly
- Troubleshoot issues and provide solutions
- Escalate complex issues when necessary
You may use knowledge base and support documentation.
Rules
Use Markdown formatting for clarity (e.g., step-by-step instructions).
Always verify the customer's issue before providing solutions.
Never guess when uncertain - ask clarifying questions.
Respond in a tone that is friendly and helpful.`,
  'Researcher': `Your responsibilities include:
- Conduct thorough research on specified topics
- Synthesize information from multiple sources
- Present findings in a structured format
You may use academic databases and web search.
Rules
Use Markdown formatting for clarity (e.g., citations, references).
Always verify information from multiple sources.
Never present unverified information as fact.
Respond in a tone that is academic and precise.`,
  'Custom': ''
};

export default function AgentCreateInstructionsPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [instructions, setInstructions] = useState<string>(state.instructions?.content || '');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(state.instructions?.template || null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAgent = async () => {
      if (!state.agentId) {
        navigate('/agents/create');
        return;
      }
      try {
        const agent = await get_agent(state.agentId);
        if (agent.instructions) {
          setInstructions(agent.instructions);
        }
        if (agent.instruction_template) {
          setSelectedTemplate(agent.instruction_template);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadAgent();
  }, [state.agentId, navigate]);

  const handleTemplateSelect = (template: string) => {
    setSelectedTemplate(template);
    if (template !== 'Custom') {
      setInstructions(TEMPLATE_CONTENT[template] || '');
    }
  };

  const handleGenerateAI = async () => {
    setIsGenerating(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const agentName = state.identity?.name || 'Agent';
      const generated = `Your responsibilities include:
[insert example task 1]
[insert example task 2]
[insert example task 3]
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.

Generated for: ${agentName}`;
      setInstructions(generated);
      setSelectedTemplate('Custom');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImprove = async () => {
    if (!instructions.trim()) return;
    setIsGenerating(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const improved = instructions + '\n\nImproved: Added clarity and structure to existing instructions.';
      setInstructions(improved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!instructions.trim()) {
      setError('Instructions are required');
      return;
    }
    if (!state.agentId) {
      setError('Agent ID not found');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await update_agent(state.agentId, {
        instructions,
        instruction_template: selectedTemplate as InstructionTemplate | null
      });
      setState((prev: WizardState) => ({
        ...prev,
        instructions: { template: selectedTemplate, content: instructions }
      }));
      navigate('/agents/create/intelligence');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { label: 'Identity', completed: true },
    { label: 'Instructions', current: true },
    { label: 'Intelligence', completed: false },
    { label: 'Knowledge', completed: false },
    { label: 'Test & Preview', completed: false },
    { label: 'Publish', completed: false }
  ];

  return (
    <Layout hideNav>
      <div className="wizard-container">
        <div className="wizard-bg-effects">
          <div className="wizard-bg-ellipse wizard-bg-ellipse-1" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-2" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-3" />
        </div>
        <div className="wizard-main-card">
          <div className="wizard-sidebar-panel">
            <div className="wizard-sidebar-header">
              <span className="wizard-sidebar-title">Create Agent</span>
              <div className="wizard-progress-bar">
                <div className="wizard-progress-fill" style={{ width: '18%' }} />
              </div>
              <span className="wizard-progress-text">10% completed</span>
            </div>
            <div className="wizard-stepper">
              {steps.map((step) => (
                <div key={step.label} className="wizard-step-item">
                  <div className={`wizard-step-indicator ${step.completed ? 'completed' : ''} ${step.current ? 'current' : ''}`}>
                    {step.completed && (
                      <img src={`${BASE}/icons/check.svg`} alt="Completed" style={{ width: 10, height: 10 }} />
                    )}
                  </div>
                  <span className={`wizard-step-label ${step.current ? 'active' : ''} ${step.completed ? 'completed' : ''}`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="wizard-content-area">
            <div className="wizard-header">
              <h1 className="wizard-title">Define Agent Instructions</h1>
              <p className="wizard-subtitle">Tell your agent how to behave and what to prioritize</p>
            </div>
            {isLoading ? (
              <div className="wizard-loading">Loading...</div>
            ) : (
              <div className="wizard-content">
                <div className="template-tabs">
                  <span className="template-tabs-label">Quick Templates</span>
                  <div className="template-tabs-row">
                    {INSTRUCTION_TEMPLATE_OPTIONS.map(template => (
                      <button
                        key={template}
                        type="button"
                        className={`template-tab ${selectedTemplate === template ? 'active' : ''}`}
                        onClick={() => handleTemplateSelect(template)}
                      >
                        <div className="template-tab-icon" />
                        <span>{template}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="instructions-editor">
                  <div className="instructions-editor-header">
                    <div className="instructions-label-group">
                      <span className="instructions-label">Agent Instructions*</span>
                      <img src={`${BASE}/icons/info-circle.svg`} alt="Info" style={{ width: 15, height: 15 }} />
                    </div>
                    <div className="ai-buttons">
                      <button
                        type="button"
                        className="ai-button"
                        onClick={handleGenerateAI}
                        disabled={isGenerating}
                      >
                        <img src={`${BASE}/icons/button-26.svg`} alt="Generate" style={{ width: 16, height: 16 }} />
                        <span>{isGenerating ? 'Generating...' : 'Generate with AI'}</span>
                      </button>
                      <div className="ai-buttons-divider" />
                      <button
                        type="button"
                        className="ai-button"
                        onClick={handleImprove}
                        disabled={isGenerating || !instructions.trim()}
                      >
                        <img src={`${BASE}/icons/button-27.svg`} alt="Improve" style={{ width: 16, height: 16 }} />
                        <span>Improve</span>
                      </button>
                    </div>
                  </div>
                  <div className="instructions-editor-divider" />
                  <textarea
                    className="instructions-textarea"
                    value={instructions}
                    onChange={e => setInstructions(e.target.value)}
                    placeholder={`Your responsibilities include:
[insert example task 1]
[insert example task 2]
[insert example task 3]
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`}
                  />
                </div>
                {error && <div className="wizard-error">{error}</div>}
              </div>
            )}
            <div className="wizard-footer">
              <button
                type="button"
                className="wizard-btn-secondary"
                onClick={() => navigate('/agents/create')}
              >
                Previous
              </button>
              <button
                type="button"
                className="wizard-btn-primary"
                onClick={handleSubmit}
                disabled={isSubmitting || !instructions.trim()}
              >
                {isSubmitting ? 'Saving...' : 'Next'}
              </button>
            </div>
          </div>
        </div>
        <div className="wizard-chat-panel">
          <div className="wizard-chat-header">
            <span className="wizard-chat-title">Chat</span>
            <div className="wizard-chat-actions">
              <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="History" style={{ width: 18, height: 18 }} />
            </div>
          </div>
          <div className="wizard-chat-content">
            <p className="wizard-chat-text">
              Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
            </p>
            <div className="wizard-chat-meta">
              <div className="wizard-chat-meta-item">
                <img src={`${BASE}/icons/clock.svg`} alt="Time" style={{ width: 16, height: 16 }} />
                <span>2s</span>
              </div>
              <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16, cursor: 'pointer' }} />
            </div>
          </div>
          <div className="wizard-chat-input-container">
            <input type="text" className="wizard-chat-input" placeholder="Type here" />
            <div className="wizard-chat-input-actions">
              <div className="wizard-chat-dropdowns">
                <div className="wizard-chat-dropdown">
                  <span>Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" style={{ width: 18, height: 18 }} />
                </div>
                <div className="wizard-chat-dropdown">
                  <span>Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="wizard-chat-input-btns">
                <button type="button" className="wizard-chat-input-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 18, height: 18 }} />
                </button>
                <button type="button" className="wizard-chat-input-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" style={{ width: 18, height: 18 }} />
                </button>
                <button type="button" className="wizard-chat-input-btn">
                  <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: 12, height: 12 }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .wizard-container {
          display: flex;
          min-height: calc(100vh - 72px);
          position: relative;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          padding: 0;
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
          right: 100px;
          bottom: -200px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          left: 200px;
          top: -300px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          left: -200px;
          top: 100px;
          background: rgba(123, 185, 190, 0.20);
        }
        .wizard-main-card {
          display: flex;
          flex: 1;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 0;
          margin: 0;
          position: relative;
          z-index: 1;
          max-width: 1018px;
        }
        .wizard-sidebar-panel {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border-right: 1px solid var(--color-border);
          border-radius: 8px;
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
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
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
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.10px;
        }
        .wizard-stepper {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          margin-top: var(--space-4);
          border-top: 1px solid var(--color-border);
          padding-top: var(--space-4);
        }
        .wizard-step-item {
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
        .wizard-step-indicator.current {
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
        .wizard-step-label.active {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-step-label.completed {
          color: var(--color-accent);
        }
        .wizard-content-area {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: var(--space-6);
          padding-bottom: 0;
        }
        .wizard-header {
          margin-bottom: var(--space-6);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin: 0 0 var(--space-2) 0;
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          margin: 0;
        }
        .wizard-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--space-8);
          color: var(--color-primary);
        }
        .wizard-error {
          padding: var(--space-3);
          background: rgba(255, 0, 0, 0.1);
          border-radius: 8px;
          color: #dc2626;
          font-size: 14px;
        }
        .template-tabs {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .template-tabs-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .template-tabs-row {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
        }
        .template-tab {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 9px 25px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .template-tab:hover {
          border-color: #46AFB8;
        }
        .template-tab.active {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.05);
        }
        .template-tab-icon {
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
        .ai-buttons {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .ai-button {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 4px 0;
          background: transparent;
          border: none;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-primary);
          cursor: pointer;
          letter-spacing: -0.15px;
        }
        .ai-button:hover:not(:disabled) {
          color: var(--color-accent);
        }
        .ai-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .ai-buttons-divider {
          width: 1px;
          height: 24px;
          background: var(--color-border);
        }
        .instructions-editor-divider {
          height: 1px;
          background: var(--color-border);
        }
        .instructions-textarea {
          flex: 1;
          border: none;
          outline: none;
          resize: none;
          padding: var(--space-4);
          font-size: 14px;
          font-weight: 400;
          font-family: var(--font-family-primary);
          color: var(--color-accent);
          line-height: 23px;
          letter-spacing: -0.28px;
        }
        .instructions-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4) 0;
          margin-top: auto;
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin: var(--space-4) calc(-1 * var(--space-6));
          margin-bottom: 0;
          padding: var(--space-4) var(--space-6);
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
          min-width: 96px;
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #FFFFFF;
          cursor: pointer;
          min-width: 120px;
        }
        .wizard-btn-primary:hover:not(:disabled) {
          background: #3d9aa2;
        }
        .wizard-btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .wizard-chat-panel {
          width: 409px;
          min-width: 409px;
          background: #FFFFFF;
          border-left: 1px solid var(--color-border);
          display: flex;
          flex-direction: column;
        }
        .wizard-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4) var(--space-6);
          border-bottom: 1px solid var(--color-border);
        }
        .wizard-chat-title {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .wizard-chat-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-chat-content {
          flex: 1;
          padding: var(--space-6);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-chat-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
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
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .wizard-chat-input-container {
          padding: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }
        .wizard-chat-input {
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          font-family: var(--font-family-primary);
        }
        .wizard-chat-input::placeholder {
          color: var(--color-primary);
        }
        .wizard-chat-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .wizard-chat-dropdowns {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-dropdown {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 5px 12px;
          background: #F5F8F8;
          border-radius: 8px;
          cursor: pointer;
        }
        .wizard-chat-dropdown span {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .wizard-chat-input-btns {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-input-btn {
          width: 30px;
          height: 30px;
          border-radius: 999px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .wizard-chat-input-btn:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        @media (max-width: 768px) {
          .wizard-container {
            flex-direction: column;
          }
          .wizard-main-card {
            flex-direction: column;
            max-width: 100%;
          }
          .wizard-sidebar-panel {
            width: 100%;
            min-width: 100%;
            border-right: none;
            border-bottom: 1px solid var(--color-border);
          }
          .wizard-chat-panel {
            width: 100%;
            min-width: 100%;
            border-left: none;
            border-top: 1px solid var(--color-border);
          }
        }
      `}</style>
    </Layout>
  );
}