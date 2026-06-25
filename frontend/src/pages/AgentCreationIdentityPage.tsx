import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_agent_icons, create_agent_draft, update_agent_identity } from '../api-client';
import type { AgentIconResponse, AgentIdentityUpdateRequest } from '../types';

const WIZARD_STEPS = [
  { name: 'Identity', key: 'identity' },
  { name: 'Instructions', key: 'instructions' },
  { name: 'Intelligence', key: 'intelligence' },
  { name: 'Knowledge', key: 'knowledge' },
  { name: 'Test & Preview', key: 'test' },
  { name: 'Publish', key: 'publish' },
];

const AgentCreationIdentityPage: React.FC = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [icons, setIcons] = useState<AgentIconResponse[]>([]);
  const [showTooltip, setShowTooltip] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);

  useEffect(() => {
    const loadIcons = async () => {
      try {
        const res = await list_agent_icons();
        setIcons(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadIcons();
  }, []);

  useEffect(() => {
    const initDraft = async () => {
      try {
        const draft = await create_agent_draft({});
        setDraftId(draft.id);
      } catch (e) {
        console.error(e);
      }
    };
    initDraft();
  }, []);

  const handleNext = async () => {
    if (!name.trim() || !draftId) return;
    setIsSubmitting(true);
    try {
      const data: AgentIdentityUpdateRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        icon_id: selectedIconId,
      };
      await update_agent_identity(draftId, data);
      navigate('/agent-creation/instructions');
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate(-1);
  };

  const defaultIcons = [
    { id: '1', url: `${BASE}/icons/frame-184.svg` },
    { id: '2', url: `${BASE}/icons/image-19.svg` },
    { id: '3', url: `${BASE}/icons/frame-184-1.svg` },
    { id: '4', url: `${BASE}/icons/frame-2147207562.svg` },
    { id: '5', url: `${BASE}/icons/image-20.svg` },
    { id: '6', url: `${BASE}/icons/rain-cloud.svg` },
  ];

  const displayIcons = icons.length > 0 ? icons : defaultIcons;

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
            <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="agent-creation-logo-icon" />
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
                <div className="agent-creation-pause-icon">
                  <div className="agent-creation-pause-bar" />
                  <div className="agent-creation-pause-bar" />
                </div>
              </div>
            </div>
            <div className="agent-creation-form-content">
              <div className="agent-creation-form-bg" />
              <div className="agent-creation-wizard-sidebar">
                <div className="agent-creation-wizard-card">
                  <div className="agent-creation-wizard-title">Create Agent</div>
                  <div className="agent-creation-progress-container">
                    <div className="agent-creation-progress-bar">
                      <div className="agent-creation-progress-fill" style={{ width: '5%' }} />
                    </div>
                    <div className="agent-creation-progress-text">5% completed</div>
                  </div>
                  <div className="agent-creation-wizard-divider" />
                  <div className="agent-creation-wizard-steps">
                    {WIZARD_STEPS.map((step, idx) => (
                      <div key={step.key} className="agent-creation-wizard-step">
                        {idx === 0 ? (
                          <img src={`${BASE}/icons/ellipse-1340.svg`} alt="" style={{ width: 14, height: 14 }} />
                        ) : (
                          <img src={`${BASE}/icons/ellipse-1341.svg`} alt="" style={{ width: 14, height: 14 }} />
                        )}
                        <span className={`agent-creation-wizard-step-text ${idx === 0 ? 'active' : ''}`}>
                          {step.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="agent-creation-form-main">
                <div className="agent-creation-form-header">
                  <h1 className="agent-creation-form-title">Create Your Agent Identity</h1>
                  <p className="agent-creation-form-subtitle">
                    Start with the basics - what to call this agent and how to identify it across your workspace
                  </p>
                </div>
                <div className="agent-creation-form-fields">
                  <div className="agent-creation-form-group">
                    <label className="agent-creation-form-label">Agent Name *</label>
                    <input
                      type="text"
                      className="agent-creation-form-input"
                      placeholder="e.g., Research Assistant, Data Analyst..."
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="agent-creation-form-group" style={{ position: 'relative' }}>
                    <label className="agent-creation-form-label">
                      Agent Description
                      <span
                        className="agent-creation-form-label-icon"
                        onMouseEnter={() => setShowTooltip(true)}
                        onMouseLeave={() => setShowTooltip(false)}
                      >
                        <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                          <circle cx="7.5" cy="7.5" r="6.5" stroke="#74777A" strokeWidth="1" />
                          <path d="M7.5 6.5V10.5M7.5 4.5V5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                        </svg>
                        {showTooltip && (
                          <div className="agent-creation-tooltip">
                            <span className="agent-creation-tooltip-text">
                              This helps users understand your agent's purpose
                            </span>
                          </div>
                        )}
                      </span>
                    </label>
                    <textarea
                      className="agent-creation-form-textarea"
                      placeholder="Describe what your agent does..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                  <div className="agent-creation-icon-selector">
                    <span className="agent-creation-icon-label">Select Agent Icon</span>
                    <div className="agent-creation-icon-options">
                      {displayIcons.slice(0, 6).map((icon) => (
                        <div
                          key={icon.id}
                          className={`agent-creation-icon-option ${selectedIconId === icon.id ? 'selected' : ''}`}
                          onClick={() => setSelectedIconId(icon.id)}
                        >
                          <img src={icon.url} alt="Icon" />
                        </div>
                      ))}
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
                disabled={isSubmitting || !name.trim()}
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
                  <img src={`${BASE}/icons/group-2814.svg`} alt="More" style={{ width: 3, height: 14 }} />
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
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M5 1V9M1 5H9" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="agent-creation-chat-input-btn">
                    <svg width="11" height="15" viewBox="0 0 11 15" fill="none">
                      <rect x="3" y="1" width="5" height="9" rx="2.5" stroke="#74777A" strokeWidth="1" />
                      <path d="M1 8C1 10.7614 3.23858 13 6 13C8.76142 13 11 10.7614 11 8" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                      <path d="M5.5 13V15" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="agent-creation-chat-input-btn send">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M6 10V2M6 2L2 6M6 2L10 6" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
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

export default AgentCreationIdentityPage;