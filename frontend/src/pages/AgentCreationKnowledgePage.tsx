import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, upload_knowledge_file } from '../api-client';

const WIZARD_STEPS = [
  { name: 'Identity', key: 'identity', completed: true },
  { name: 'Instructions', key: 'instructions', completed: true },
  { name: 'Intelligence', key: 'intelligence', completed: true },
  { name: 'Knowledge', key: 'knowledge', active: true },
  { name: 'Test & Preview', key: 'test' },
  { name: 'Publish', key: 'publish' },
];

const AgentCreationKnowledgePage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; size: number }[]>([]);
  const draftId = 'draft-placeholder';

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    await uploadFiles(files);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    await uploadFiles(files);
  };

  const uploadFiles = async (files: File[]) => {
    setIsUploading(true);
    for (const file of files) {
      try {
        await upload_knowledge_file(draftId, file);
        setUploadedFiles(prev => [...prev, { name: file.name, size: file.size }]);
      } catch (err) {
        console.error('Upload failed:', err);
      }
    }
    setIsUploading(false);
  };

  const handleDropZoneClick = () => {
    fileInputRef.current?.click();
  };

  const handlePrevious = () => {
    navigate('/agent-creation/instructions');
  };

  const handleNext = () => {
    navigate('/agent-creation/test');
  };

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
            <img src={`${BASE}/icons/group-2061-4.svg`} alt="Logo" className="agent-creation-logo-icon" />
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
              <img src={`${BASE}/icons/ellipse-1154-1.svg`} alt="" className="agent-creation-notification-dot" style={{ width: 7, height: 7, position: 'absolute', top: 3, right: 3 }} />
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
                      <div className="agent-creation-progress-fill" style={{ width: '70%' }} />
                    </div>
                    <div className="agent-creation-progress-text">68% completed</div>
                  </div>
                  <div className="agent-creation-wizard-divider" />
                  <div className="agent-creation-wizard-steps">
                    {WIZARD_STEPS.map((step) => (
                      <div key={step.key} className="agent-creation-wizard-step">
                        {step.completed ? (
                          <img src={`${BASE}/icons/ellipse-1340-2.svg`} alt="" style={{ width: 14, height: 14 }} />
                        ) : step.active ? (
                          <img src={`${BASE}/icons/group-2147207817.svg`} alt="" style={{ width: 14, height: 14 }} />
                        ) : (
                          <img src={`${BASE}/icons/ellipse-1344-2.svg`} alt="" style={{ width: 14, height: 14 }} />
                        )}
                        <span className={`agent-creation-wizard-step-text ${step.active || step.completed ? 'active' : ''}`}>
                          {step.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="agent-creation-form-main knowledge-form">
                <div className="agent-creation-form-header">
                  <h1 className="agent-creation-form-title">Connect knowledge</h1>
                  <p className="agent-creation-form-subtitle">
                    Upload files to make your agent smarter.
                  </p>
                </div>
                <div className="knowledge-upload-section">
                  <span className="knowledge-upload-label">Upload Agent Knowledge Base</span>
                  <div
                    className={`knowledge-upload-dropzone ${isDragOver ? 'drag-over' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={handleDropZoneClick}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.docx,.csv,.txt"
                      style={{ display: 'none' }}
                      onChange={handleFileSelect}
                    />
                    <img src={`${BASE}/icons/icon-4.svg`} alt="Upload" style={{ width: 30, height: 30 }} />
                    <span className="knowledge-upload-text">Drop files here or click to upload</span>
                    <span className="knowledge-upload-hint">Supports: PDF, DOCX, CSV, TXT</span>
                  </div>
                  {uploadedFiles.length > 0 && (
                    <div className="knowledge-uploaded-files">
                      {uploadedFiles.map((file, idx) => (
                        <div key={idx} className="knowledge-uploaded-file">
                          <span>{file.name}</span>
                          <span>{(file.size / 1024).toFixed(1)} KB</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {isUploading && <div className="knowledge-uploading">Uploading...</div>}
                </div>
              </div>
            </div>
            <div className="agent-creation-form-footer">
              <button className="agent-creation-btn-previous" onClick={handlePrevious}>
                Previous
              </button>
              <button className="agent-creation-btn-next" onClick={handleNext}>
                Next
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

export default AgentCreationKnowledgePage;