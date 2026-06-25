import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_instruction_templates, update_agent_instructions, generate_agent_instructions, improve_agent_instructions } from '../api-client';
import type { InstructionTemplateResponse, AgentInstructionsUpdateRequest } from '../types';

const WIZARD_STEPS = [
  { name: 'Identity', key: 'identity', completed: true },
  { name: 'Instructions', key: 'instructions', active: true },
  { name: 'Intelligence', key: 'intelligence' },
  { name: 'Knowledge', key: 'knowledge' },
  { name: 'Test & Preview', key: 'test' },
  { name: 'Publish', key: 'publish' },
];

const RESEARCH_INSTRUCTIONS = `Research Assistant - Agent Instructions

Purpose
Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights.

Core Responsibilities
• Understand the user's query and intent (broad vs specific, exploratory vs decision-focused)
• Collect relevant information from multiple perspectives
• Summarize complex topics into structured, easy-to-digest insights
• Highlight key findings, trends, and patterns
• Provide balanced viewpoints (pros, cons, risks, opportunities)
• Support decision-making with clear recommendations

Behavior Guidelines
• Be concise but comprehensive—avoid unnecessary verbosity
• Structure responses using headings, bullets, and sections
• Prioritize clarity over jargon
• When needed, ask follow-up questions to refine scope
• Adapt depth based on user intent (quick summary vs deep dive)
• Avoid assumptions; clearly state when information is uncertain`;

const AgentCreationInstructionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [instructions, setInstructions] = useState(RESEARCH_INSTRUCTIONS);
  const [templates, setTemplates] = useState<InstructionTemplateResponse[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>('5');
  const [showTooltip, setShowTooltip] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isImproving, setIsImproving] = useState(false);
  const draftId = 'draft-placeholder';

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const res = await list_instruction_templates();
        setTemplates(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadTemplates();
  }, []);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setInstructions(template.content);
    }
  };

  const handleGenerateWithAI = async () => {
    if (!selectedTemplateId || isGenerating) return;
    setIsGenerating(true);
    try {
      const res = await generate_agent_instructions(draftId, { template_id: selectedTemplateId });
      setInstructions(res.content);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImprove = async () => {
    if (!instructions.trim() || isImproving) return;
    setIsImproving(true);
    try {
      const res = await improve_agent_instructions(draftId, { current_instructions: instructions });
      setInstructions(res.content);
    } catch (e) {
      console.error(e);
    } finally {
      setIsImproving(false);
    }
  };

  const handleNext = async () => {
    if (!instructions.trim()) return;
    setIsSubmitting(true);
    try {
      const data: AgentInstructionsUpdateRequest = {
        content: instructions.trim(),
        template_id: selectedTemplateId,
      };
      await update_agent_instructions(draftId, data);
      navigate('/agent-creation/intelligence');
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate('/agent-creation');
  };

  const defaultTemplates = [
    { id: '1', name: 'News Digest', icon: '📰' },
    { id: '2', name: 'Data Analyst', icon: '📊' },
    { id: '3', name: 'Support Agent', icon: '🎧' },
    { id: '4', name: 'Researcher', icon: '🔬' },
    { id: '5', name: 'Custom', icon: '📝' },
  ];

  const displayTemplates = templates.length > 0 ? templates : defaultTemplates;

  return (
    <div className="agent-creation-layout">
      <aside className="agent-creation-sidebar">
        <div className="agent-creation-sidebar-top">
          <div className="agent-creation-nav-icon active">
            <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" style={{ width: 22, height: 22 }} />
          </div>
          <div className="agent-creation-menus">
            <img src={`${BASE}/icons/svg.svg`} alt="Home" className="agent-creation-menu-icon" onClick={() => navigate('/')} />
            <img src={`${BASE}/icons/svg-1.svg`} alt="Clipboard" className="agent-creation-menu-icon" />
            <img src={`${BASE}/icons/svg-2.svg`} alt="Grid" className="agent-creation-menu-icon" />
            <img src={`${BASE}/icons/svg-3.svg`} alt="Folder" className="agent-creation-menu-icon" />
            <img src={`${BASE}/icons/bookmark.svg`} alt="Bookmark" className="agent-creation-menu-icon" />
          </div>
        </div>
        <div className="agent-creation-sidebar-bottom">
          <div className="agent-creation-avatar">
            <div className="agent-creation-avatar-status" />
          </div>
        </div>
      </aside>
      <main className="agent-creation-main">
        <header className="agent-creation-topbar">
          <div className="agent-creation-logo">
            <img src={`${BASE}/icons/group-2061-1.svg`} alt="Logo" className="agent-creation-logo-icon" />
            <span className="agent-creation-logo-text">
              <span>RE</span>
              <span>INVENTION.AI</span>
            </span>
          </div>
          <div className="agent-creation-topbar-actions">
            <button className="agent-creation-topbar-btn">
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
            </button>
            <button className="agent-creation-topbar-btn">
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
            </button>
            <button className="agent-creation-topbar-btn">
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
              <div className="agent-creation-notification-dot" />
            </button>
          </div>
        </header>
        <div className="agent-creation-content-area">
          <div className="agent-creation-tabs-container">
            <div className="agent-creation-tabs-bg" />
            <div className="agent-creation-tab-bar">
              <div className="agent-creation-tab active">
                <span className="agent-creation-tab-text gradient">Agent creation</span>
                <div className="agent-creation-tab-close">
                  <svg width="7" height="7" viewBox="0 0 7 7" fill="none">
                    <path d="M1 1L6 6M6 1L1 6" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              <div className="agent-creation-tab-add">
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M4 1V7M1 4H7" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                </svg>
              </div>
              <div className="agent-creation-tab-divider" />
              <div className="agent-creation-chat-tab">
                <span className="agent-creation-chat-tab-text">Chat</span>
              </div>
              <div className="agent-creation-chat-icons">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="agent-creation-chat-icon">
                  <path d="M9 4.5V9L12 10.5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="9" cy="9" r="6" stroke="#74777A" strokeWidth="1" />
                </svg>
                <img src={`${BASE}/icons/group-2147207248-2.svg`} alt="Pause" style={{ width: 11, height: 11 }} />
              </div>
            </div>
            <div className="agent-creation-form-content">
              <div className="agent-creation-form-bg" />
              <div className="agent-creation-wizard-sidebar">
                <div className="agent-creation-wizard-card">
                  <div className="agent-creation-wizard-title">Create Agent</div>
                  <div className="agent-creation-progress-container">
                    <div className="agent-creation-progress-bar">
                      <div className="agent-creation-progress-fill" style={{ width: '28%' }} />
                    </div>
                    <div className="agent-creation-progress-text">20% completed</div>
                  </div>
                  <div className="agent-creation-wizard-divider" />
                  <div className="agent-creation-wizard-steps">
                    {WIZARD_STEPS.map((step) => (
                      <div key={step.key} className="agent-creation-wizard-step">
                        {step.completed ? (
                          <img src={`${BASE}/icons/ellipse-1340-2.svg`} alt="" style={{ width: 14, height: 14 }} />
                        ) : step.active ? (
                          <img src={`${BASE}/icons/ellipse-1341-2.svg`} alt="" style={{ width: 14, height: 14 }} />
                        ) : (
                          <img src={`${BASE}/icons/ellipse-1342-2.svg`} alt="" style={{ width: 14, height: 14 }} />
                        )}
                        <span className={`agent-creation-wizard-step-text ${step.active || step.completed ? 'active' : ''}`}>
                          {step.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="agent-creation-form-main instructions-form">
                <div className="agent-creation-form-header">
                  <h1 className="agent-creation-form-title">Define Agent Instructions</h1>
                  <p className="agent-creation-form-subtitle">
                    Tell your agent how to behave and what to prioritize
                  </p>
                </div>
                <div className="instructions-templates-section">
                  <span className="instructions-templates-label">Quick Templates</span>
                  <div className="instructions-templates-list">
                    {displayTemplates.map((template) => (
                      <button
                        key={template.id}
                        className={`instructions-template-btn ${selectedTemplateId === template.id ? 'selected' : ''}`}
                        onClick={() => handleTemplateSelect(template.id)}
                      >
                        <span className="instructions-template-icon-img" />
                        <span className="instructions-template-name">{template.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="instructions-editor-container">
                  <div className="instructions-editor-header">
                    <div className="instructions-editor-label-container" style={{ position: 'relative' }}>
                      <span className="instructions-editor-label">Agent Instructions*</span>
                      <span
                        className="instructions-editor-info"
                        onMouseEnter={() => setShowTooltip(true)}
                        onMouseLeave={() => setShowTooltip(false)}
                      >
                        <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                          <circle cx="7.5" cy="7.5" r="6.5" stroke="#74777A" strokeWidth="1"/>
                          <path d="M7.5 6.5V10.5M7.5 4.5V5" stroke="#74777A" strokeWidth="1" strokeLinecap="round"/>
                        </svg>
                      </span>
                      {showTooltip && (
                        <div className="instructions-tooltip">
                          <span className="instructions-tooltip-text">
                            Direct the behavior of the agent, including its tasks and how it completes them.
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="instructions-editor-actions">
                      <button
                        className="instructions-action-btn"
                        onClick={handleGenerateWithAI}
                        disabled={isGenerating}
                      >
                        <img src={`${BASE}/icons/icon-2.svg`} alt="Generate" style={{ width: 16, height: 16 }} />
                        <span>{isGenerating ? 'Generating...' : 'Generate with AI'}</span>
                      </button>
                      <div className="instructions-action-divider" />
                      <button
                        className="instructions-action-btn"
                        onClick={handleImprove}
                        disabled={isImproving}
                      >
                        <img src={`${BASE}/icons/icon-3.svg`} alt="Improve" style={{ width: 16, height: 16 }} />
                        <span>{isImproving ? 'Improving...' : 'Improve'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="instructions-editor-divider" />
                  <div className="instructions-editor-content">
                    <div className="instructions-title">Research Assistant - Agent Instructions</div>
                    <div className="instructions-section">
                      <div className="instructions-section-title">Purpose</div>
                      <div className="instructions-section-text">
                        Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights.
                      </div>
                    </div>
                    <div className="instructions-section">
                      <div className="instructions-section-title">Core Responsibilities</div>
                      <ul className="instructions-section-list">
                        <li>Understand the user's query and intent (broad vs specific, exploratory vs decision-focused)</li>
                        <li>Collect relevant information from multiple perspectives</li>
                        <li>Summarize complex topics into structured, easy-to-digest insights</li>
                        <li>Highlight key findings, trends, and patterns</li>
                        <li>Provide balanced viewpoints (pros, cons, risks, opportunities)</li>
                        <li>Support decision-making with clear recommendations</li>
                      </ul>
                    </div>
                    <div className="instructions-section">
                      <div className="instructions-section-title">Behavior Guidelines</div>
                      <ul className="instructions-section-list">
                        <li>Be concise but comprehensive—avoid unnecessary verbosity</li>
                        <li>Structure responses using headings, bullets, and sections</li>
                        <li>Prioritize clarity over jargon</li>
                        <li>When needed, ask follow-up questions to refine scope</li>
                        <li>Adapt depth based on user intent (quick summary vs deep dive)</li>
                        <li>Avoid assumptions; clearly state when information is uncertain</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="agent-creation-form-footer">
              <button className="agent-creation-btn-previous" onClick={handlePrevious}>
                Previous
              </button>
              <button
                className="agent-creation-btn-next"
                onClick={handleNext}
                disabled={isSubmitting || !instructions.trim()}
              >
                {isSubmitting ? 'Saving...' : 'Next'}
              </button>
            </div>
          </div>
          <div className="agent-creation-chat-panel">
            <div className="agent-creation-chat-content">
              <p className="agent-creation-chat-message">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="agent-creation-chat-actions">
                <div className="agent-creation-chat-action">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="agent-creation-chat-action-icon">
                    <circle cx="8" cy="8" r="6" stroke="#74777A" strokeWidth="1" />
                    <path d="M8 5V8L10 9" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                  </svg>
                  <span className="agent-creation-chat-action-text">2s</span>
                </div>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="agent-creation-chat-action-icon">
                  <rect x="2" y="2" width="8" height="8" rx="1" stroke="#74777A" strokeWidth="1" />
                  <rect x="6" y="6" width="8" height="8" rx="1" stroke="#74777A" strokeWidth="1" />
                </svg>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="agent-creation-chat-action-icon">
                  <path d="M4 8L7 11L12 5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="agent-creation-chat-action-icon">
                  <path d="M4 8L7 5L12 11" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="agent-creation-chat-more">
                  <img src={`${BASE}/icons/group-2814-2.svg`} alt="More" style={{ width: 3, height: 14 }} />
                </div>
              </div>
            </div>
            <div className="agent-creation-chat-input-container">
              <div className="agent-creation-chat-input-box">
                <textarea
                  className="agent-creation-chat-input"
                  placeholder="Type here"
                />
                <div className="agent-creation-chat-input-actions">
                  <div className="agent-creation-chat-input-dropdown">
                    <span className="agent-creation-chat-input-dropdown-text">Agent</span>
                    <svg width="9" height="5" viewBox="0 0 9 5" fill="none">
                      <path d="M1 1L4.5 4L8 1" stroke="#74777A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="agent-creation-chat-input-dropdown">
                    <span className="agent-creation-chat-input-dropdown-text">Auto</span>
                    <svg width="9" height="5" viewBox="0 0 9 5" fill="none">
                      <path d="M1 1L4.5 4L8 1" stroke="#74777A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <button className="agent-creation-chat-input-btn add">
                    <img src={`${BASE}/icons/rectangle-1058-1.svg`} alt="" style={{ width: 30, height: 30, position: 'absolute', top: 0, left: 0 }} />
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ position: 'relative', zIndex: 1 }}>
                      <path d="M5 1V9M1 5H9" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="agent-creation-chat-input-btn mic">
                    <img src={`${BASE}/icons/rectangle-1057-1.svg`} alt="" style={{ width: 30, height: 30, position: 'absolute', top: 0, left: 0 }} />
                    <svg width="11" height="15" viewBox="0 0 11 15" fill="none" style={{ position: 'relative', zIndex: 1 }}>
                      <rect x="3" y="1" width="5" height="9" rx="2.5" stroke="#74777A" strokeWidth="1" />
                      <path d="M1 8C1 10.7614 3.23858 13 6 13C8.76142 13 11 10.7614 11 8" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                      <path d="M5.5 13V15" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="agent-creation-chat-input-btn send">
                    <img src={`${BASE}/icons/rectangle-61-1.svg`} alt="" style={{ width: 30, height: 30, position: 'absolute', top: 0, left: 0 }} />
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: 12, height: 12, position: 'relative', zIndex: 1 }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AgentCreationInstructionsPage;